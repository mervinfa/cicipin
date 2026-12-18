import Link from "next/link";
import { ForgotPasswordForm } from "@/features/auth/components/ForgotPasswordForm";
import { Logo, ThemeToggle } from "@/shared/ui";

export default function ForgotPasswordPage() {
  return (
    <main className="mx-auto flex min-h-[100dvh] max-w-md flex-col justify-center p-6">
      <div className="flex items-center justify-between">
        <Link href="/">
          <Logo variant="full" className="h-24" />
        </Link>
        <ThemeToggle />
      </div>
      <h1 className="mt-4 text-2xl font-extrabold text-fg">Lupa Kata Sandi</h1>
      <ForgotPasswordForm />
    </main>
  );
}
