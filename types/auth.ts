import { User } from "firebase/auth";

export type UserRole =
  | "superadmin"
  | "admin"
  | "employee";

export interface EmployeeUser {
  companyCode: any;
  company: any;
  dob: string;
  gender: string;
  address: string;
  fullName: string;
  lastName: string;
  firstName: string;
  id: string;
  uid: string;

  companyId: string;

  employeeId: string;

  name: string;

  email: string;

  phone: string;

  photo: string;

  role: UserRole;

  status: "Active" | "Inactive";

  department: string;

  designation: string;

  shift: string;

  joiningDate: string;

  employmentType: string;

  salary: number;

  createdAt?: any;
  permissions?: Record<string, boolean>;
}

export type DeviceStatus =
  | "checking"
  | "not_required"
  | "registered"
  | "authorized"
  | "pending"
  | "error";

export interface AuthContextType {
  user: User | null;
  employee: EmployeeUser | null;
  loading: boolean;
  deviceStatus: DeviceStatus;
}