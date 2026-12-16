import CreateAdminForm from "@/components/admin/CreateAdminForm";

interface PageProps {
  params: Promise<{
    companyId: string;
  }>;
}

export default async function CreateAdminPage({
  params,
}: PageProps) {
  const { companyId } = await params;

  return (
    <CreateAdminForm
      companyId={companyId}
    />
  );
}