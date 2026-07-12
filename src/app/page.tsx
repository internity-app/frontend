import LoadingScreen from "@/components/common/LoadingScreen";

export default function Home() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-zinc-50">
      <LoadingScreen />
      <main className="text-center p-6 border border-zinc-200 bg-white rounded-2xl shadow-sm max-w-sm w-full">
        <h1 className="text-2xl font-bold text-zinc-900">
          Internity
        </h1>
        <p className="text-zinc-500 text-sm mt-1">
          Sistem Informasi & Jurnal PKL Digital
        </p>
        <div className="mt-6">
          <a
            href="/login"
            className="inline-block w-full rounded-lg bg-zinc-900 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-zinc-800 focus:outline-none"
          >
            Buka Halaman Login
          </a>
        </div>
      </main>
    </div>
  );
}
