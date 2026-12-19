import CompanyForm from "@/components/company/CompanyForm";

export default function CreateCompanyPage() {
  return (
    <div className="w-full min-w-0 space-y-4 sm:space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white sm:text-3xl">
          Create Company
        </h1>

        <p className="mt-2 text-sm text-slate-400 sm:text-base">
          Register a new company.
        </p>
      </div>

      <div className="w-full min-w-0">
        <CompanyForm />
      </div>
    </div>
  );
}