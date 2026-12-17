import { NextRequest, NextResponse } from "next/server";
import { randomBytes } from "crypto";
import { Timestamp } from "firebase-admin/firestore";

import { adminAuth, adminDb } from "@/lib/firebaseAdmin";

export async function POST(request: NextRequest) {
  try {
    // Firebase ID Token
    const authorization = request.headers.get("authorization");

    if (!authorization?.startsWith("Bearer ")) {
      return NextResponse.json(
        { error: "Authentication required" },
        { status: 401 }
      );
    }

    const idToken = authorization.substring(7);

    const decodedToken = await adminAuth.verifyIdToken(idToken);

    // Employee record verify
    const employeeSnapshot = await adminDb
      .collection("employees")
      .where("uid", "==", decodedToken.uid)
      .limit(1)
      .get();

    if (employeeSnapshot.empty) {
      return NextResponse.json(
        { error: "Employee record not found" },
        { status: 404 }
      );
    }

    const employee = employeeSnapshot.docs[0].data();

    // Device restriction only for employees
    if (employee.role !== "employee") {
      return NextResponse.json(
        { error: "Device verification is only for employees" },
        { status: 403 }
      );
    }

    if (employee.status !== "Active") {
      return NextResponse.json(
        { error: "Employee account is inactive" },
        { status: 403 }
      );
    }

    // Generate one-time challenge
    const challenge = randomBytes(32).toString("hex");

    const challengeRef = adminDb
      .collection("deviceChallenges")
      .doc();

    await challengeRef.set({
      uid: decodedToken.uid,
      challenge,
      used: false,
      createdAt: Timestamp.now(),
      expiresAt: Timestamp.fromMillis(
        Date.now() + 5 * 60 * 1000
      ),
    });

    return NextResponse.json({
      success: true,
      challengeId: challengeRef.id,
      challenge,
    });

  } catch (error) {
    console.error("Device Challenge Error:", error);

    return NextResponse.json(
      { error: "Unable to create device challenge" },
      { status: 401 }
    );
  }
}