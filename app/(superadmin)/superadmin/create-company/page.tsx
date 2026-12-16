import CompanyForm from "@/components/company/CompanyForm";

export default function CreateCompanyPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-white">
          Create Company
        </h1>

        <p className="mt-2 text-slate-400">
          Register a new company.
        </p>
      </div>

      <CompanyForm />
    </div>
  );
}