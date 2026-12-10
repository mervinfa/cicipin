import type { Metadata } from "next";
import type { ReactNode } from "react";
import "./globals.css";
import { Providers } from "./providers";

export const metadata: Metadata = {
  title: "Cicipin",
  description: "Temukan UMKM kuliner dan pedagang keliling terdekat secara real-time.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="id">
      <body className="min-h-[100dvh] bg-surface text-ink antialiased">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}

