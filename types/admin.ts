export interface CompanyAdmin {
  id?: string;

  uid?: string;

  employeeId: string;

  companyId: string;

  companyCode: string;

  name: string;

  email: string;

  phone: string;

  role: "admin";

  status: "Active" | "Inactive";

  photo?: string;

  createdAt: any;
}