import {
  signInWithEmailAndPassword,
  signOut,
} from "firebase/auth";

import { auth } from "@/lib/firebase";

/**
 * Login User
 */
export async function login(
  email: string,
  password: string
) {
  const credential =
    await signInWithEmailAndPassword(
      auth,
      email,
      password
    );

  return credential.user;
}

/**
 * Logout User
 */
export async function logout() {
  await signOut(auth);
}

/**
 * Current Logged-in User
 */
export function getCurrentUser() {
  return auth.currentUser;
}