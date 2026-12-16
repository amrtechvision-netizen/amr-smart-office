import { NextResponse } from "next/server";

import { adminAuth } from "@/lib/firebaseAdmin";

export async function POST(request: Request) {
  try {
    const body = await request.json();

    const { name, email, password } = body;

    if (!name || !email || !password) {
      return NextResponse.json(
        {
          success: false,
          message:
            "Name, email and password are required.",
        },
        { status: 400 }
      );
    }

    if (password.length < 6) {
      return NextResponse.json(
        {
          success: false,
          message:
            "Password must be at least 6 characters.",
        },
        { status: 400 }
      );
    }

    const user =
      await adminAuth.createUser({
        displayName: name,
        email,
        password,
      });

    return NextResponse.json({
      success: true,
      uid: user.uid,
    });
  } catch (error: any) {
    console.error(
      "Create Firebase user error:",
      error
    );

    return NextResponse.json(
      {
        success: false,
        message:
          error?.message ||
          "Failed to create user.",
      },
      { status: 500 }
    );
  }
}