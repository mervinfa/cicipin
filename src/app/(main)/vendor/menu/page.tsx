import { redirect } from "next/navigation";
import { getSessionUser } from "@/shared/lib/session";
import { MenuManager } from "@/features/menu";

export default async function VendorMenuPage() {
  const user = await getSessionUser();
  if (!user) {
    redirect("/login");
  }
  if (user.role !== "VENDOR") {
    redirect("/");
  }
  return <MenuManager />;
}
