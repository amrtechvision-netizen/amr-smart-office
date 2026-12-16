export default function Unauthorized() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-950 text-white">

      <div className="text-center">

        <h1 className="text-5xl font-bold text-red-500">
          403
        </h1>

        <p className="mt-4 text-xl">
          Unauthorized Access
        </p>

      </div>

    </main>
  );
}