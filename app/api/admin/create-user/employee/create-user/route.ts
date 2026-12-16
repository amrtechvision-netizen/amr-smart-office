import { NextResponse } from "next/server";
import { adminAuth } from "@/lib/firebaseAdmin";

export async function POST(request: Request) {
  try {
    const body = await request.json();

    const {
      email,
      password,
      name,
    } = body;

    if (!email || !password) {
      return NextResponse.json(
        {
          success: false,
          message: "Email and password are required",
        },
        { status: 400 }
      );
    }

    const user = await adminAuth.createUser({
      email,
      password,
      displayName: name || "",
    });

    return NextResponse.json({
      success: true,
      uid: user.uid,
    });

  } catch (error: any) {
    console.error(
      "Employee Firebase user creation error:",
      error
    );

    return NextResponse.json(
      {
        success: false,
        message:
          error?.message ||
          "Failed to create employee account",
      },
      { status: 500 }
    );
  }
}