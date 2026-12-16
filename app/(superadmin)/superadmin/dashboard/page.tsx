import StatsCards from "@/components/dashboard/StatsCards";
import QuickActions from "@/components/dashboard/QuickActions";
import RecentCompanies from "@/components/dashboard/RecentCompanies";
import CompanyChart from "@/components/dashboard/CompanyChart";

export default function DashboardPage() {
  return (
    <div className="space-y-8">

      {/* Welcome */}

      <div className="rounded-3xl bg-gradient-to-r from-cyan-600 via-blue-600 to-indigo-700 p-8 shadow-xl">

        <h1 className="text-4xl font-bold text-white">
          Welcome Back 👋
        </h1>

        <p className="mt-3 text-white/80">
          Manage companies, admins, employees and reports from one dashboard.
        </p>

      </div>

      <StatsCards />

      <div className="grid gap-6 xl:grid-cols-3">

        <div className="xl:col-span-2">
          <CompanyChart />
        </div>

        <QuickActions />

      </div>

      <RecentCompanies />

    </div>
  );
}