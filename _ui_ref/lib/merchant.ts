export type PreOrder = {
  id: string
  name: string
  items: string
  total: number
  note: string
  distance: string
  placedAgo: string
}

export const initialPreOrders: PreOrder[] = [
  { id: 'po1', name: 'Rina A.', items: '2x Cilok Kuah Pedas', total: 20000, note: 'Tunggu di depan gang Melati 4', distance: '180 m', placedAgo: '2 mnt lalu' },
  { id: 'po2', name: 'Budi S.', items: '1x Cilok Bakar, 1x Es Teh', total: 15000, note: 'Sambal dipisah ya, Pak', distance: '320 m', placedAgo: '6 mnt lalu' },
  { id: 'po3', name: 'Maya K.', items: '3x Cilok Kuah Pedas', total: 30000, note: 'Depan warung Bu Tini', distance: '450 m', placedAgo: '9 mnt lalu' },
]

export type DemandCluster = {
  id: string
  food: string
  requests: number
  distance: string
  area: string
  x: number
  y: number
}

export const demandClusters: DemandCluster[] = [
  { id: 'd1', food: 'Batagor', requests: 7, distance: '250 m', area: 'Jl. Melati', x: 78, y: 40 },
  { id: 'd2', food: 'Es Teh', requests: 5, distance: '400 m', area: 'Jl. Kenanga', x: 24, y: 74 },
  { id: 'd3', food: 'Seblak', requests: 4, distance: '600 m', area: 'Taman Kota', x: 60, y: 62 },
  { id: 'd4', food: 'Cilok', requests: 3, distance: '850 m', area: 'Gg. Mawar', x: 22, y: 22 },
]

export const formatRupiah = (n: number) => `Rp ${n.toLocaleString('id-ID')}`
