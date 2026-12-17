import { notFound } from "next/navigation";
import { AppError } from "@/shared/lib/http";
import { getVendorDetail } from "@/features/vendor-detail/server";
import { VendorDetailView } from "@/features/vendor-detail";

type PageProps = {
  params: Promise<{ id: string }>;
};

export default async function VendorDetailPage({ params }: PageProps) {
  const { id } = await params;
  try {
    const detail = await getVendorDetail(id);
    return <VendorDetailView detail={detail} />;
  } catch (err) {
    if (err instanceof AppError && err.status === 404) {
      notFound();
    }
    throw err;
  }
}
