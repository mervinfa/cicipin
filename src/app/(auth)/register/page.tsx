import Link from "next/link";
import { RegisterForm } from "@/features/auth";
import { Logo, ThemeToggle } from "@/shared/ui";

export default function RegisterPage() {
  return (
    <main className="mx-auto flex min-h-[100dvh] max-w-md flex-col justify-center p-6">
      <div className="flex items-center justify-between">
        <Link href="/">
          <Logo variant="full" className="h-24" />
        </Link>
        <ThemeToggle />
      </div>
      <h1 className="mt-4 text-2xl font-extrabold text-fg">Daftar Akun</h1>
      <p className="mt-1 text-sm font-medium text-muted">
        Buat akun pembeli atau daftarkan lapak kuliner Anda.
      </p>
      <RegisterForm />
    </main>
  );
}
