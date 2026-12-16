export type StockStatus = 'tersedia' | 'menipis' | 'habis'
export type Category = 'Jajanan Ringan' | 'Minuman' | 'Makanan Berat'
export type PinKind = 'mobile' | 'stationary' | 'community'

export type MenuItem = {
  name: string
  price: string
  stock: StockStatus
}

export type Review = {
  id: string
  author: string
  rating: number
  date: string
  text: string
}

export type Vendor = {
  id: string
  name: string
  label: string
  kind: PinKind
  category: Category
  isOpen: boolean
  distance: string
  radarRemaining?: string
  note: string
  position: { top: string; left: string }
  photo: string
  rating: number
  reviewCount: number
  reviews: Review[]
  menu: MenuItem[]
}

export const kindLabel: Record<PinKind, string> = {
  mobile: 'Pedagang Keliling',
  stationary: 'Pedagang Mangkal',
  community: 'Laporan Warga',
}

export function priceToNumber(price: string) {
  return Number(price.replace(/\D/g, ''))
}

export function formatRupiah(value: number) {
  return `Rp ${value.toLocaleString('id-ID')}`
}

export const vendors: Vendor[] = [
  {
    id: 'darto',
    name: 'Cilok Keliling Pak Darto',
    label: 'Cilok Keliling Pak Darto (Buka)',
    kind: 'mobile',
    category: 'Jajanan Ringan',
    isOpen: true,
    distance: '250 m',
    radarRemaining: 'Sisa 1 jam 45 mnt',
    note: 'Sedang bergerak ke arah Jl. Melati',
    position: { top: '50%', left: '40%' },
    photo: '/vendors/darto.png',
    rating: 4.8,
    reviewCount: 12,
    reviews: [
      {
        id: 'r1',
        author: 'Rina A.',
        rating: 5,
        date: '2 hari lalu',
        text: 'Kuah pedasnya nendang, ciloknya kenyal. Titip pesan lewat cicipin langsung disiapin pas lewat depan rumah.',
      },
      {
        id: 'r2',
        author: 'Bayu P.',
        rating: 5,
        date: '5 hari lalu',
        text: 'Pak Darto ramah banget. Cilok bakarnya cepat habis, mending pre-order dulu.',
      },
      {
        id: 'r3',
        author: 'Sinta W.',
        rating: 4,
        date: '1 minggu lalu',
        text: 'Enak dan murah. Cuma kadang lewatnya agak sore dari jadwal.',
      },
    ],
    menu: [
      { name: 'Cilok Kuah Pedas', price: 'Rp10.000', stock: 'tersedia' },
      { name: 'Cilok Bakar', price: 'Rp12.000', stock: 'menipis' },
      { name: 'Cilok Isi Telur', price: 'Rp15.000', stock: 'habis' },
      { name: 'Es Teh Manis', price: 'Rp3.000', stock: 'tersedia' },
    ],
  },
  {
    id: 'sari',
    name: 'Batagor Bu Sari',
    label: 'Batagor Bu Sari',
    kind: 'stationary',
    category: 'Jajanan Ringan',
    isOpen: true,
    distance: '600 m',
    note: 'Mangkal di depan SD Negeri 3',
    position: { top: '28%', left: '72%' },
    photo: '/vendors/sari.png',
    rating: 4.7,
    reviewCount: 28,
    reviews: [
      {
        id: 'r1',
        author: 'Dimas R.',
        rating: 5,
        date: 'Kemarin',
        text: 'Bumbu kacangnya kental, porsinya pas buat jajan pulang sekolah.',
      },
      {
        id: 'r2',
        author: 'Lia M.',
        rating: 4,
        date: '3 hari lalu',
        text: 'Siomay campurnya lengkap. Antre kalau jam pulang sekolah.',
      },
    ],
    menu: [
      { name: 'Batagor Kuah', price: 'Rp15.000', stock: 'tersedia' },
      { name: 'Siomay Campur', price: 'Rp15.000', stock: 'tersedia' },
      { name: 'Batagor Kering', price: 'Rp13.000', stock: 'menipis' },
    ],
  },
  {
    id: 'tahu',
    name: 'Tahu Bulat (Laporan Warga)',
    label: 'Laporan Warga: Tahu Bulat',
    kind: 'community',
    category: 'Jajanan Ringan',
    isOpen: true,
    distance: '450 m',
    note: 'Dilaporkan 12 menit lalu oleh 3 warga',
    position: { top: '76%', left: '60%' },
    photo: '/vendors/tahu.png',
    rating: 4.5,
    reviewCount: 6,
    reviews: [
      {
        id: 'r1',
        author: 'Agus T.',
        rating: 5,
        date: '12 menit lalu',
        text: 'Masih anget, digoreng dadakan. Mobilnya parkir dekat masjid.',
      },
    ],
    menu: [{ name: 'Tahu Bulat Dadakan', price: 'Rp5.000', stock: 'tersedia' }],
  },
  {
    id: 'ujang',
    name: 'Es Teh Mang Ujang',
    label: 'Es Teh Mang Ujang',
    kind: 'stationary',
    category: 'Minuman',
    isOpen: true,
    distance: '800 m',
    note: 'Gerobak di pojok taman kota',
    position: { top: '38%', left: '16%' },
    photo: '/vendors/ujang.png',
    rating: 4.9,
    reviewCount: 41,
    reviews: [
      {
        id: 'r1',
        author: 'Nadia K.',
        rating: 5,
        date: '4 hari lalu',
        text: 'Jumbo beneran, manisnya pas. Paling seger habis jogging di taman.',
      },
      {
        id: 'r2',
        author: 'Fajar H.',
        rating: 5,
        date: '1 minggu lalu',
        text: 'Es jeruknya pakai jeruk asli, bukan sirup.',
      },
    ],
    menu: [
      { name: 'Es Teh Manis Jumbo', price: 'Rp5.000', stock: 'tersedia' },
      { name: 'Es Jeruk', price: 'Rp7.000', stock: 'menipis' },
    ],
  },
  {
    id: 'cakman',
    name: 'Nasi Goreng Cak Man',
    label: 'Nasi Goreng Cak Man',
    kind: 'stationary',
    category: 'Makanan Berat',
    isOpen: false,
    distance: '1,1 km',
    note: 'Buka lagi pukul 17.00',
    position: { top: '86%', left: '27%' },
    photo: '/vendors/cakman.png',
    rating: 4.6,
    reviewCount: 19,
    reviews: [
      {
        id: 'r1',
        author: 'Yoga S.',
        rating: 5,
        date: '2 hari lalu',
        text: 'Nasi goreng spesialnya wangi arang, telurnya dobel.',
      },
    ],
    menu: [
      { name: 'Nasi Goreng Spesial', price: 'Rp20.000', stock: 'habis' },
      { name: 'Mie Goreng', price: 'Rp18.000', stock: 'habis' },
    ],
  },
]

export const filters = ['Semua', 'Buka Sekarang', 'Jajanan Ringan', 'Minuman', 'Makanan Berat'] as const
export type Filter = (typeof filters)[number]
