import { NextRequest, NextResponse } from "next/server";
import { webcrypto } from "crypto";
import { adminAuth, adminDb } from "@/lib/firebaseAdmin";
import { Timestamp } from "firebase-admin/firestore";

export async function POST(request: NextRequest) {
  try {
    const authorization = request.headers.get("authorization");

    if (!authorization?.startsWith("Bearer ")) {
      return NextResponse.json(
        { error: "Authentication required" },
        { status: 401 }
      );
    }

    const token = authorization.substring(7);
    const decoded = await adminAuth.verifyIdToken(token);

    const body = await request.json();

    const { challengeId, publicKey, signature } = body;

    if (
      !challengeId ||
      !publicKey?.x ||
      !publicKey?.y ||
      !signature
    ) {
      return NextResponse.json(
        { error: "Invalid verification data" },
        { status: 400 }
      );
    }

    const employeeSnapshot = await adminDb
      .collection("employees")
      .where("uid", "==", decoded.uid)
      .limit(1)
      .get();

    if (employeeSnapshot.empty) {
      return NextResponse.json(
        { error: "Employee not found" },
        { status: 404 }
      );
    }

    const employee = employeeSnapshot.docs[0].data();

    if (
      employee.role !== "employee" ||
      employee.status !== "Active"
    ) {
      return NextResponse.json(
        { error: "Employee account not authorized" },
        { status: 403 }
      );
    }

    const challengeRef = adminDb
      .collection("deviceChallenges")
      .doc(challengeId);

    const challengeSnapshot = await challengeRef.get();

    if (!challengeSnapshot.exists) {
      return NextResponse.json(
        { error: "Challenge not found" },
        { status: 400 }
      );
    }

    const challengeData = challengeSnapshot.data()!;

    if (
      challengeData.uid !== decoded.uid ||
      challengeData.used ||
      challengeData.expiresAt.toMillis() < Date.now()
    ) {
      return NextResponse.json(
        { error: "Challenge expired or already used" },
        { status: 400 }
      );
    }

    // Verify cryptographic device signature
    const importedKey = await webcrypto.subtle.importKey(
      "jwk",
      {
        kty: "EC",
        crv: "P-256",
        x: publicKey.x,
        y: publicKey.y,
        ext: true,
      },
      {
        name: "ECDSA",
        namedCurve: "P-256",
      },
      false,
      ["verify"]
    );

    const signatureBytes = new Uint8Array(
      signature.match(/.{1,2}/g).map((byte: string) =>
        parseInt(byte, 16)
      )
    );

    const validSignature = await webcrypto.subtle.verify(
      {
        name: "ECDSA",
        hash: "SHA-256",
      },
      importedKey,
      signatureBytes,
      new TextEncoder().encode(challengeData.challenge)
    );

    if (!validSignature) {
      return NextResponse.json(
        { error: "Device signature verification failed" },
        { status: 403 }
      );
    }

    const deviceRef = adminDb
      .collection("deviceRegistrations")
      .doc(decoded.uid);

    const requestRef = adminDb
      .collection("deviceChangeRequests")
      .doc();

    const result = await adminDb.runTransaction(async (transaction) => {
      const [freshChallenge, deviceSnapshot] = await Promise.all([
        transaction.get(challengeRef),
        transaction.get(deviceRef),
      ]);

      if (!freshChallenge.exists) {
        throw new Error("Challenge not found");
      }

      const freshData = freshChallenge.data()!;

      if (
        freshData.used ||
        freshData.uid !== decoded.uid ||
        freshData.expiresAt.toMillis() < Date.now()
      ) {
        throw new Error("Challenge already used or expired");
      }

      transaction.update(challengeRef, {
        used: true,
        usedAt: Timestamp.now(),
      });

      const keyId = `${publicKey.x}.${publicKey.y}`;

      if (!deviceSnapshot.exists) {
        transaction.set(deviceRef, {
          uid: decoded.uid,
          companyId: employee.companyId,
          employeeId: employee.employeeId,
          publicKey: {
            kty: "EC",
            crv: "P-256",
            x: publicKey.x,
            y: publicKey.y,
          },
          keyId,
          status: "Active",
          registeredAt: Timestamp.now(),
          lastVerifiedAt: Timestamp.now(),
        });

        return "registered";
      }

      const existingDevice = deviceSnapshot.data()!;

      if (
        existingDevice.status === "Active" &&
        existingDevice.keyId === keyId
      ) {
        transaction.update(deviceRef, {
          lastVerifiedAt: Timestamp.now(),
        });

        return "authorized";
      }

      transaction.create(requestRef, {
        uid: decoded.uid,
        companyId: employee.companyId,
        employeeId: employee.employeeId,
        requestedPublicKey: {
          kty: "EC",
          crv: "P-256",
          x: publicKey.x,
          y: publicKey.y,
        },
        requestedKeyId: keyId,
        status: "Pending",
        requestedAt: Timestamp.now(),
      });

      return "pending";
    });

    if (result === "registered" || result === "authorized") {
      return NextResponse.json({
        success: true,
        status: result,
      });
    }

    return NextResponse.json({
      success: true,
      status: "pending",
      message: "Admin approval required for this device.",
    });

  } catch (error) {
    console.error("Device Verification Error:", error);

    return NextResponse.json(
      { error: "Device verification failed" },
      { status: 403 }
    );
  }
}