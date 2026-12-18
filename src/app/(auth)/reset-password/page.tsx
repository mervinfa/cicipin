import Link from "next/link";
import { ResetPasswordForm } from "@/features/auth/components/ResetPasswordForm";
import { CraftCard, Logo, ThemeToggle } from "@/shared/ui";

export default async function ResetPasswordPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string }>;
}) {
  const { token } = await searchParams;

  return (
    <main className="mx-auto flex min-h-[100dvh] max-w-md flex-col justify-center p-6">
      <div className="flex items-center justify-between">
        <Link href="/">
          <Logo variant="full" className="h-24" />
        </Link>
        <ThemeToggle />
      </div>
      <h1 className="mt-4 text-2xl font-extrabold text-fg">Atur Ulang Kata Sandi</h1>
      {token ? (
        <ResetPasswordForm token={token} />
      ) : (
        <CraftCard className="mt-6 space-y-3 text-center">
          <p className="text-sm font-bold text-danger">Token reset tidak ditemukan.</p>
          <Link
            href="/forgot-password"
            className="inline-flex min-h-11 w-full items-center justify-center rounded-xl border border-line bg-tangerine px-4 text-sm font-extrabold text-ink shadow-[var(--shadow-craft-sm)]"
          >
            Minta Tautan Baru
          </Link>
        </CraftCard>
      )}
    </main>
  );
}
