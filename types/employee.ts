export interface Employee {
  role: string;

  id?: string;

  uid: string;

  employeeId: string;

  companyId: string;

  companyCode: string;

  firstName: string;

  lastName: string;

  fullName: string;

  email: string;

  phone: string;

  gender: "Male" | "Female" | "Other";

  dob: string;

  department: string;

  designation: string;

  joiningDate: string;

  employmentType:
    | "Full Time"
    | "Part Time"
    | "Contract"
    | "Intern";

  status:
    | "Active"
    | "Inactive";

  address: string;

  photo: string;
  permissions?: Record<string, boolean>;

  /**
   * Employee Universal Account Number
   */
  uan: string;

  createdAt: any;
}