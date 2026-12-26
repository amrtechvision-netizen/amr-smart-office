import { initializeApp, getApps } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";
import { getStorage } from "firebase/storage";
import {
  getMessaging,
  isSupported,
  type Messaging,
} from "firebase/messaging";

const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY!,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN!,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID!,
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET!,
  messagingSenderId:
    process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID!,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID!,
};


const app =
  getApps().length > 0
    ? getApps()[0]
    : initializeApp(firebaseConfig);

export const auth = getAuth(app);
export const db = getFirestore(app);
export const storage = getStorage(app);
export async function getFirebaseMessaging(): Promise<Messaging | null> {
  if (typeof window === "undefined") {
    return null;
  }

  try {
    const supported = await isSupported();

    if (!supported) {
      return null;
    }

    return getMessaging(app);
  } catch (error) {
    console.error("Firebase Messaging is not supported:", error);
    return null;
  }
}

/*
 * Secondary Firebase App
 *
 * Used only for creating employee
 * Firebase Authentication accounts.
 *
 * This prevents the currently logged-in
 * Company Admin from being logged out.
 */

const employeeAuthApp =
  getApps().find(
    (firebaseApp) =>
      firebaseApp.name === "employeeAuthApp"
  ) ||
  initializeApp(
    firebaseConfig,
    "employeeAuthApp"
  );

export const employeeAuth =
  getAuth(employeeAuthApp);