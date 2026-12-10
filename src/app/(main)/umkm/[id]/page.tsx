import { FavoriteButton } from "@/features/favorites";

export default async function VendorDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  return (
    <main className="mx-auto max-w-2xl p-4">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold text-navy">Detail UMKM</h1>
        <FavoriteButton vendorId={id} />
      </div>
      <p className="mt-2 text-sm text-slate-600">ID lapak: {id} (Irsyad).</p>
    </main>
  );
}

