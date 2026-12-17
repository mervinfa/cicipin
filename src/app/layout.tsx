import type { Metadata } from "next";
import type { ReactNode } from "react";
import { jakarta } from "@/shared/fonts";
import "./globals.css";
import { Providers } from "./providers";

export const metadata: Metadata = {
  title: "Cicipin",
  description: "Temukan UMKM kuliner dan pedagang keliling terdekat secara real-time.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="id" className={jakarta.variable} suppressHydrationWarning>
      <body className="min-h-[100dvh] bg-base text-fg antialiased">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
