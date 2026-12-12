export const homeImages = {
  riverRoom: '/images/home-river-room.png',
  pool: '/images/home-pool.png',
  spa: '/images/home-spa.png',
  culture: '/images/home-culture.png',
  romantic: '/images/home-romantic.png',
} as const

export const homeNavItems = [
  { label: 'Trang chủ', href: '#top' },
  { label: 'Khám phá phòng', href: '#explore-rooms' },
  { label: 'Liên hệ', href: '#lien-he' },
] as const

export type ExploreRoom = {
  id: string
  number: string
  category: 'Standard' | 'Superior' | 'Deluxe' | 'Family' | 'Suite'
  name: string
  summary: string
  description: string
  pricePerNight: number
  originalPrice?: number
  image: string
  imageAlt: string
}

export const exploreRooms: readonly ExploreRoom[] = [
  {
    id: 'room-101',
    number: '101',
    category: 'Standard',
    name: 'Phòng Standard Sông Hàn',
    summary: 'Tối đa 2 khách · 1 giường đôi · 24 m²',
    description:
      'Không gian gọn gàng, ánh sáng tự nhiên và đầy đủ tiện nghi cơ bản cho chuyến đi ngắn ngày tại Đà Nẵng.',
    pricePerNight: 650000,
    originalPrice: 780000,
    image:
      'https://images.unsplash.com/photo-1631049307264-da0ec9d70304?auto=format&fit=crop&w=900&q=80',
    imageAlt: 'Phòng Standard Sông Hàn với giường đôi ấm cúng và cửa sổ sáng',
  },
  {
    id: 'room-203',
    number: '203',
    category: 'Superior',
    name: 'Phòng Superior Hướng Phố',
    summary: 'Tối đa 2 khách · 1 giường Queen · 28 m²',
    description:
      'Thiết kế hiện đại với tông gỗ ấm, bàn làm việc riêng và cửa kính nhìn ra phố trung tâm.',
    pricePerNight: 850000,
    originalPrice: 980000,
    image:
      'https://images.unsplash.com/photo-1618773928121-c32242e63f39?auto=format&fit=crop&w=900&q=80',
    imageAlt: 'Phòng Superior Hướng Phố với giường Queen và nội thất gỗ hiện đại',
  },
  {
    id: 'room-303',
    number: '303',
    category: 'Deluxe',
    name: 'Phòng Deluxe Hướng Sông',
    summary: 'Tối đa 2 khách · Ban công riêng · 34 m²',
    description:
      'Cửa kính lớn mở ra ban công đón gió sông Hàn, phù hợp cho cặp đôi hoặc khách nghỉ dưỡng.',
    pricePerNight: 1100000,
    originalPrice: 1300000,
    image:
      'https://images.unsplash.com/photo-1590490360182-c33d57733427?auto=format&fit=crop&w=900&q=80',
    imageAlt: 'Phòng Deluxe Hướng Sông rộng rãi với ban công thoáng mát',
  },
  {
    id: 'room-304',
    number: '304',
    category: 'Family',
    name: 'Phòng Family Sông Hàn',
    summary: 'Tối đa 4 khách · 2 giường lớn · 45 m²',
    description:
      'Phòng rộng rãi cho gia đình hoặc nhóm bạn với 2 giường cỡ lớn và khu sinh hoạt chung tiện nghi.',
    pricePerNight: 1400000,
    originalPrice: 1650000,
    image:
      'https://images.unsplash.com/photo-1566665797739-1674de7a421a?auto=format&fit=crop&w=900&q=80',
    imageAlt: 'Phòng Family Sông Hàn với hai giường lớn dành cho gia đình',
  },
  {
    id: 'room-401',
    number: '401',
    category: 'Suite',
    name: 'Suite Toàn Cảnh Sông Hàn',
    summary: 'Tối đa 3 khách · Phòng khách riêng · 58 m²',
    description:
      'Hạng phòng cao cấp nhất với phòng khách tách biệt, bồn tắm thư giãn và tầm nhìn toàn cảnh cầu Rồng.',
    pricePerNight: 2200000,
    originalPrice: 2550000,
    image:
      'https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?auto=format&fit=crop&w=900&q=80',
    imageAlt: 'Suite Toàn Cảnh Sông Hàn sang trọng với phòng khách riêng',
  },
]

export type RoomType = {
  id: string
  name: string
  description: string
  pricePerNight: number
}

export const roomTypes: readonly RoomType[] = [
  {
    id: 'deluxe-river-view',
    name: 'Phòng Deluxe hướng sông',
    description:
      'Cửa kính suốt trần nhìn thẳng ra sông Hàn và những cây cầu lên đèn, phù hợp cho cặp đôi hoặc khách công tác.',
    pricePerNight: 1450000,
  },
  {
    id: 'suite-river-corner',
    name: 'Suite góc sông',
    description:
      'Phòng góc hai mặt kính với khu tiếp khách riêng, đón trọn hoàng hôn trên mặt nước.',
    pricePerNight: 3200000,
  },
  {
    id: 'signature-suite',
    name: 'Signature Suite',
    description:
      'Không gian rộng nhất của khách sạn, có phòng khách tách biệt và bồn tắm nhìn ra thành phố.',
    pricePerNight: 5800000,
  },
]

export type Experience = {
  id: string
  title: string
  tagline: string
  image: string
  imageAlt: string
}

export const experiences: readonly Experience[] = [
  {
    id: 'pool',
    title: 'Hồ bơi & tiện ích',
    tagline: 'Ngày dài bên làn nước xanh',
    image: homeImages.pool,
    imageAlt: 'Hồ bơi uốn lượn giữa hàng dừa, ghế nằm và lều nghỉ, nhìn ra biển',
  },
  {
    id: 'wellness',
    title: 'Chăm sóc sức khỏe',
    tagline: 'Gác lại nhịp sống vội',
    image: homeImages.spa,
    imageAlt: 'Hồ spa trong nhà ốp đá, ghế nằm phủ nệm trắng, cửa kính nhìn ra vườn nhiệt đới',
  },
  {
    id: 'culture',
    title: 'Văn hóa địa phương',
    tagline: 'Gặp gỡ, lắng nghe, cùng làm',
    image: homeImages.culture,
    imageAlt:
      'Buổi sinh hoạt văn hóa trên bãi cỏ: vũ công trang phục truyền thống, nhạc công và du khách kết hoa',
  },
]

export type Offer = {
  id: string
  tab: string
  title: string
  description: string
  inclusions: readonly string[]
  image: string
  imageAlt: string
}

export const offers: readonly Offer[] = [
  {
    id: 'stay',
    tab: 'Lưu trú',
    title: 'Gói lãng mạn bên sông',
    description:
      'Một buổi tối dành riêng cho hai người: phòng được trang trí nến, hoa hồng và rượu vang chào mừng.',
    inclusions: ['Trang trí phòng với nến và hoa tươi', 'Rượu vang và bánh ngọt chào mừng', 'Bữa sáng cho hai khách'],
    image: homeImages.romantic,
    imageAlt:
      'Phòng ngủ trang trí lãng mạn với nến, cánh hoa hồng xếp hình trái tim trên giường và rượu vang ướp lạnh',
  },
  {
    id: 'spa',
    tab: 'Spa',
    title: 'Một ngày thư thái',
    description:
      'Kết hợp liệu trình thư giãn với thời gian riêng bên hồ spa, dành cho khách cần nghỉ ngơi thật sự.',
    inclusions: ['Liệu trình thư giãn 60 phút', 'Sử dụng hồ spa trong ngày', 'Trà thảo mộc sau liệu trình'],
    image: homeImages.spa,
    imageAlt: 'Hồ spa trong nhà yên tĩnh với ghế nằm và nến, nhìn ra vườn cây',
  },
  {
    id: 'experience',
    tab: 'Trải nghiệm',
    title: 'Chiều văn hóa địa phương',
    description:
      'Tham gia buổi sinh hoạt ngoài trời với âm nhạc, điệu múa truyền thống và các gian hàng thủ công.',
    inclusions: ['Buổi biểu diễn nghệ thuật truyền thống', 'Lớp kết hoa cùng nghệ nhân', 'Ẩm thực đường phố tại chỗ'],
    image: homeImages.culture,
    imageAlt: 'Du khách và người dân cùng kết hoa bên bàn gỗ trong buổi sinh hoạt văn hóa ngoài trời',
  },
]

export type GuestReview = {
  id: string
  quote: string
  guestLabel: string
}

export const guestReviews: readonly GuestReview[] = [
  {
    id: 'review-quiet',
    quote: 'Không gian yên tĩnh và ánh đèn chiều bên sông rất dễ chịu.',
    guestLabel: 'Khách lưu trú mẫu A',
  },
  {
    id: 'review-staff',
    quote: 'Nhân viên hỗ trợ nhanh, phòng gọn gàng và sạch sẽ.',
    guestLabel: 'Khách lưu trú mẫu B',
  },
  {
    id: 'review-garden',
    quote: 'Hồ bơi và khu spa là nơi tôi thích nghỉ nhất vào buổi chiều.',
    guestLabel: 'Khách lưu trú mẫu C',
  },
]

export function formatVnd(amount: number) {
  return `${new Intl.NumberFormat('vi-VN').format(amount)} ₫`
}
