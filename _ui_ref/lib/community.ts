export type CommunityPost = {
  id: string
  author: string
  postedAgo: string
  distance: string
  vendorId: string
  vendorName: string
  body: string
  image?: string
  likes: number
  replies: number
}

export const communityPosts: CommunityPost[] = [
  {
    id: 'p1',
    author: 'Dewi R.',
    postedAgo: '5 mnt lalu',
    distance: '420 m',
    vendorId: 'tahu',
    vendorName: 'Tahu Bulat Keliling',
    body: 'Mobil tahu bulat baru lewat depan masjid Al-Ikhlas, arah ke Jl. Kenanga. Masih anget banget!',
    image: '/vendors/tahu.png',
    likes: 14,
    replies: 3,
  },
  {
    id: 'p2',
    author: 'Agus P.',
    postedAgo: '18 mnt lalu',
    distance: '250 m',
    vendorId: 'darto',
    vendorName: 'Cilok Keliling Pak Darto',
    body: 'Pak Darto hari ini bawa cilok isi telur lagi, tapi tinggal dikit. Buruan titip pesan.',
    likes: 22,
    replies: 6,
  },
  {
    id: 'p3',
    author: 'Nadia S.',
    postedAgo: '42 mnt lalu',
    distance: '600 m',
    vendorId: 'sari',
    vendorName: 'Batagor Bu Sari',
    body: 'Batagor Bu Sari buka lebih awal hari ini, antrian masih sepi. Bumbu kacangnya juara.',
    image: '/vendors/sari.png',
    likes: 9,
    replies: 2,
  },
  {
    id: 'p4',
    author: 'Rizky H.',
    postedAgo: '1 jam lalu',
    distance: '900 m',
    vendorId: 'cakman',
    vendorName: 'Nasi Goreng Cak Man',
    body: 'Info: Cak Man libur malam ini, gerobaknya lagi diservis. Besok buka seperti biasa.',
    likes: 5,
    replies: 1,
  },
]
