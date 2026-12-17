"use client";

import {
  createContext,
  useContext,
  useEffect,
  useState,
  ReactNode,
} from "react";

import {
  onAuthStateChanged,
  signOut,
  User,
} from "firebase/auth";

import { auth } from "@/lib/firebase";

import {
  AuthContextType,
  DeviceStatus,
} from "@/types/auth";

import { getEmployeeByUid } from "@/services/employeeService";
import { getCompanyByCompanyId } from "@/services/companyService";
import { getOrCreateDeviceIdentity } from "@/lib/deviceIdentity";

const AuthContext = createContext<AuthContextType>({
  user: null,
  employee: null,
  loading: true,
  deviceStatus: "checking",
});

export function AuthProvider({
  children,
}: {
  children: ReactNode;
}) {
  const [user, setUser] = useState<User | null>(null);

  const [employee, setEmployee] = useState<any>(null);

  const [loading, setLoading] = useState(true);

  const [deviceStatus, setDeviceStatus] =
    useState<DeviceStatus>("checking");

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(
      auth,
      async (firebaseUser) => {
        let employeeData: any = null;

        try {
          setLoading(true);
          setDeviceStatus("checking");

          if (!firebaseUser) {
            setUser(null);
            setEmployee(null);
            setDeviceStatus("checking");
            return;
          }

          setUser(firebaseUser);

          // 1. Load employee record.
          employeeData = await getEmployeeByUid(
            firebaseUser.uid
          );

          if (!employeeData) {
            await signOut(auth);

            setUser(null);
            setEmployee(null);
            setDeviceStatus("checking");

            return;
          }

          // 2. Check employee status.
          if (employeeData.status !== "Active") {
            await signOut(auth);

            setUser(null);
            setEmployee(null);
            setDeviceStatus("checking");

            return;
          }

          // Keep employee data available even if device verification fails.
          setEmployee(employeeData);

          // 3. Load company information.
          if (employeeData.companyId) {
            const company = await getCompanyByCompanyId(
              employeeData.companyId
            );

            if (!company) {
              await signOut(auth);

              setUser(null);
              setEmployee(null);
              setDeviceStatus("checking");

              return;
            }

            employeeData.company = company;

            setEmployee({ ...employeeData });
          }

          // 4. Device verification applies only to Employees.
          if (employeeData.role === "employee") {
            const identity = await getOrCreateDeviceIdentity();

            const token = await firebaseUser.getIdToken();

            // Step 1: Request verification challenge.
            const challengeResponse = await fetch(
              "/api/device/challenge",
              {
                method: "POST",
                headers: {
                  Authorization: `Bearer ${token}`,
                  "Content-Type": "application/json",
                },
              }
            );

            const challengeData =
              await challengeResponse.json();

            if (
              !challengeResponse.ok ||
              !challengeData.challengeId ||
              !challengeData.challenge
            ) {
              throw new Error(
                challengeData.error ||
                  "Unable to create device challenge"
              );
            }

            // Step 2: Sign challenge using device private key.
            const signature = await identity.sign(
              challengeData.challenge
            );

            // Step 3: Verify device signature.
            const verifyResponse = await fetch(
              "/api/device/verify",
              {
                method: "POST",
                headers: {
                  Authorization: `Bearer ${token}`,
                  "Content-Type": "application/json",
                },
                body: JSON.stringify({
                  challengeId: challengeData.challengeId,
                  publicKey: identity.publicKey,
                  signature,
                }),
              }
            );

            const verifyData =
              await verifyResponse.json();

            if (
              !verifyResponse.ok ||
              !verifyData.success
            ) {
              throw new Error(
                verifyData.error ||
                  "Device verification failed"
              );
            }

            if (
              ![
                "registered",
                "authorized",
                "pending",
              ].includes(verifyData.status)
            ) {
              throw new Error(
                "Invalid device verification status"
              );
            }

            setDeviceStatus(verifyData.status);
          } else {
            // Admin and Super Admin are exempt.
            setDeviceStatus("not_required");
          }

          setEmployee({ ...employeeData });

        } catch (error) {
          console.error(
            "Authentication / Device Verification Error:",
            error
          );

          // Keep employee information available for Unauthorized page.
          if (employeeData) {
            setEmployee({ ...employeeData });
          }

          // Do not sign out on device verification failure.
          setDeviceStatus("error");

        } finally {
          setLoading(false);
        }
      }
    );

    return () => unsubscribe();
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        employee,
        loading,
        deviceStatus,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}