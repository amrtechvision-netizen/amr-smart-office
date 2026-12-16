interface Props {
  params: Promise<{
    id: string;
  }>;
}

export default async function EmployeeDetails({
  params,
}: Props) {
  const { id } = await params;

  return (
    <div className="min-h-screen bg-slate-950 text-white flex items-center justify-center">

      <h1 className="text-4xl font-bold">
        Employee : {id}
      </h1>

    </div>
  );
}