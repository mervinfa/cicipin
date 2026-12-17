import type { ReactNode } from "react";
import { BottomNav, PageTransition, SideNav } from "@/shared/shell";

export default function MainLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-[100dvh] flex-col md:flex-row">
      <SideNav />
      <div className="min-w-0 flex-1 pb-20 md:pb-0">
        <PageTransition>{children}</PageTransition>
      </div>
      <BottomNav />
    </div>
  );
}
