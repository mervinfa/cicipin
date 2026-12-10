import type { ReactNode } from "react";
import { BottomNav } from "@/shared/shell";

export default function MainLayout({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-[100dvh] pb-20 md:pb-0">
      {children}
      <BottomNav />
    </div>
  );
}

