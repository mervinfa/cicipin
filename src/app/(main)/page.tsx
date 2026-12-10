import { MapView } from "@/features/live-map";

export default function HomePage() {
  return (
    <main className="flex h-[calc(100dvh-5rem)] flex-col p-4 md:h-[100dvh]">
      <header className="mb-3 flex items-center justify-between">
        <h1 className="text-xl font-bold text-navy">Cicipin</h1>
        <span className="text-xs font-medium text-brand">Peta UMKM Terdekat</span>
      </header>
      <div className="flex-1 overflow-hidden rounded-2xl">
        <MapView />
      </div>
    </main>
  );
}

