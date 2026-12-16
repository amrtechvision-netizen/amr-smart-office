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

import { AuthContextType } from "@/types/auth";

import { getEmployeeByUid } from "@/services/employeeService";
import { getCompanyByCompanyId } from "@/services/companyService";

const AuthContext = createContext<AuthContextType>({
  user: null,
  employee: null,
  loading: true,
});

export function AuthProvider({
  children,
}: {
  children: ReactNode;
}) {
  const [user, setUser] = useState<User | null>(null);

  const [employee, setEmployee] =
    useState<any>(null);

  const [loading, setLoading] =
    useState(true);

  useEffect(() => {
    const unsubscribe =
      onAuthStateChanged(
        auth,
        async (firebaseUser) => {
          try {
            setLoading(true);

            if (!firebaseUser) {
              setUser(null);
              setEmployee(null);
              setLoading(false);
              return;
            }

            setUser(firebaseUser);

            const employeeData =
              (await getEmployeeByUid(
                firebaseUser.uid
              )) as any;

            if (!employeeData) {
              await signOut(auth);
              setUser(null);
              setEmployee(null);
              setLoading(false);
              return;
            }

            if (
              employeeData.status !== "Active"
            ) {
              await signOut(auth);
              setUser(null);
              setEmployee(null);
              setLoading(false);
              return;
            }

            if (employeeData.companyId) {
              const company =
  await getCompanyByCompanyId(
    employeeData.companyId
  );

              if (!company) {
                await signOut(auth);
                setUser(null);
                setEmployee(null);
                setLoading(false);
                return;
              }

              employeeData.company = company;
            }

            setEmployee(employeeData);
          } catch (error) {
            console.error(error);

            await signOut(auth);

            setUser(null);
            setEmployee(null);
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
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}