import { NextRequest, NextResponse } from "next/server";
import { Timestamp } from "firebase-admin/firestore";

import { adminAuth, adminDb } from "@/lib/firebaseAdmin";

async function verifyAdmin(request: NextRequest) {
  const authorization = request.headers.get("authorization");

  if (!authorization?.startsWith("Bearer ")) {
    throw new Error("AUTH_REQUIRED");
  }

  const token = authorization.substring(7);
  const decoded = await adminAuth.verifyIdToken(token);

  const adminSnapshot = await adminDb
    .collection("employees")
    .where("uid", "==", decoded.uid)
    .limit(1)
    .get();

  if (adminSnapshot.empty) {
    throw new Error("ADMIN_NOT_FOUND");
  }

  const admin = adminSnapshot.docs[0].data();

  if (
    admin.role !== "admin" ||
    admin.status !== "Active" ||
    !admin.companyId
  ) {
    throw new Error("ADMIN_ACCESS_DENIED");
  }

  return {
    uid: decoded.uid,
    companyId: admin.companyId,
  };
}

// GET: Fetch only this Admin's company requests
export async function GET(request: NextRequest) {
  try {
    const admin = await verifyAdmin(request);

    const snapshot = await adminDb
      .collection("deviceChangeRequests")
      .where("companyId", "==", admin.companyId)
      .get();

    const requests = snapshot.docs
      .map((doc) => ({
        id: doc.id,
        ...doc.data(),
        requestedAt: doc.data().requestedAt?.toDate?.()?.toISOString() || null,
      }))
      .sort((a: any, b: any) => {
        return (
          new Date(b.requestedAt || 0).getTime() -
          new Date(a.requestedAt || 0).getTime()
        );
      });

    return NextResponse.json({
      success: true,
      requests,
    });
  } catch (error: any) {
    console.error("Device Requests Fetch Error:", error);

    const status =
      error.message === "AUTH_REQUIRED" ? 401 :
      error.message === "ADMIN_NOT_FOUND" ? 403 :
      error.message === "ADMIN_ACCESS_DENIED" ? 403 :
      500;

    return NextResponse.json(
      { error: error.message || "Unable to fetch device requests" },
      { status }
    );
  }
}

// POST: Approve or Reject a device request
export async function POST(request: NextRequest) {
  try {
    const admin = await verifyAdmin(request);

    const body = await request.json();
    const { requestId, action } = body;

    if (
      typeof requestId !== "string" ||
      !["approve", "reject"].includes(action)
    ) {
      return NextResponse.json(
        { error: "Invalid request data" },
        { status: 400 }
      );
    }

    const requestRef = adminDb
      .collection("deviceChangeRequests")
      .doc(requestId);

    const result = await adminDb.runTransaction(async (transaction) => {
      const requestSnapshot = await transaction.get(requestRef);

      if (!requestSnapshot.exists) {
        throw new Error("REQUEST_NOT_FOUND");
      }

      const deviceRequest = requestSnapshot.data()!;

      if (deviceRequest.companyId !== admin.companyId) {
        throw new Error("COMPANY_ACCESS_DENIED");
      }

      if (deviceRequest.status !== "Pending") {
        throw new Error("REQUEST_ALREADY_PROCESSED");
      }

      const employeeSnapshot = await adminDb
        .collection("employees")
        .where("uid", "==", deviceRequest.uid)
        .limit(1)
        .get();

      if (employeeSnapshot.empty) {
        throw new Error("EMPLOYEE_NOT_FOUND");
      }

      const employee = employeeSnapshot.docs[0].data();

      if (
        employee.role !== "employee" ||
        employee.status !== "Active" ||
        employee.companyId !== admin.companyId
      ) {
        throw new Error("EMPLOYEE_NOT_AUTHORIZED");
      }

      if (action === "reject") {
        transaction.update(requestRef, {
          status: "Rejected",
          rejectedAt: Timestamp.now(),
          rejectedBy: admin.uid,
        });

        return "rejected";
      }

      const deviceRef = adminDb
        .collection("deviceRegistrations")
        .doc(deviceRequest.uid);

      const deviceSnapshot = await transaction.get(deviceRef);

      const requestedKey = deviceRequest.requestedPublicKey;

      if (
        !requestedKey?.x ||
        !requestedKey?.y ||
        deviceRequest.requestedKeyId !==
          `${requestedKey.x}.${requestedKey.y}`
      ) {
        throw new Error("INVALID_DEVICE_KEY");
      }

      const now = Timestamp.now();

      transaction.set(deviceRef, {
        uid: deviceRequest.uid,
        companyId: employee.companyId,
        employeeId: employee.employeeId,
        publicKey: requestedKey,
        keyId: deviceRequest.requestedKeyId,
        status: "Active",
        registeredAt: now,
        lastVerifiedAt: now,
        previousKeyId: deviceSnapshot.exists
          ? deviceSnapshot.data()?.keyId || null
          : null,
        approvedBy: admin.uid,
        approvedAt: now,
      });

      transaction.update(requestRef, {
        status: "Approved",
        approvedAt: now,
        approvedBy: admin.uid,
        consumed: true,
      });

      return "approved";
    });

    return NextResponse.json({
      success: true,
      status: result,
    });
  } catch (error: any) {
    console.error("Device Approval Error:", error);

    const messages: Record<string, number> = {
      AUTH_REQUIRED: 401,
      ADMIN_NOT_FOUND: 403,
      ADMIN_ACCESS_DENIED: 403,
      REQUEST_NOT_FOUND: 404,
      COMPANY_ACCESS_DENIED: 403,
      REQUEST_ALREADY_PROCESSED: 409,
      EMPLOYEE_NOT_FOUND: 404,
      EMPLOYEE_NOT_AUTHORIZED: 403,
      INVALID_DEVICE_KEY: 400,
    };

    return NextResponse.json(
      {
        error: error.message || "Device approval failed",
      },
      {
        status: messages[error.message] || 500,
      }
    );
  }
}