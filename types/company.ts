export interface Company {
  id?: string;

  companyId: string;

  companyName: string;

  ownerName: string;

  email: string;

  phone: string;

  address: string;

  website: string;

  gstNumber: string;

  logo: string;

  plan: "Free" | "Basic" | "Premium";

  maxEmployees: number;

  employeeCount: number;

  status: "Active" | "Inactive";

  createdAt: any;
}