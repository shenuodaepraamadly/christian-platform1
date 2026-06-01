import { HomeNavbar } from "@/components/ui/HomeNavbar";
import { LoadingState } from "@/components/ui/DataState";

export default function BookDetailLoading() {
  return (
    <div
      dir="rtl"
      className="min-h-screen bg-gradient-to-b from-slate-50 via-white to-slate-50"
    >
      <HomeNavbar />
      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <LoadingState />
      </main>
    </div>
  );
}
