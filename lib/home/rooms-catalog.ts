import type { ExploreRoom } from '@/lib/home/content'
import { API_BASE_URL } from '@/lib/hotel/api'
import type { Room } from '@/lib/hotel/types'

export const DEFAULT_HERO_IMAGE_URL =
  'https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=1800&q=85'

export function resolveMediaUrl(url?: string | null): string {
  const cleaned = (url || '').trim()
  if (!cleaned) return ''
  if (cleaned.startsWith('/api/uploads/')) {
    return `${API_BASE_URL}${cleaned}`
  }
  return cleaned
}

export const TYPE_TO_CATEGORY: Record<string, ExploreRoom['category']> = {
  standard: 'Standard',
  superior: 'Superior',
  deluxe: 'Deluxe',
  family: 'Family',
  suite: 'Suite',
}

export const GALLERY_BY_ROOM_NUMBER: Record<string, string[]> = {
  '101': [
    'https://images.unsplash.com/photo-1631049307264-da0ec9d70304?auto=format&fit=crop&w=1100&q=85',
    'https://images.unsplash.com/photo-1595576508898-0ad5c879a061?auto=format&fit=crop&w=1100&q=85',
    'https://images.unsplash.com/photo-1584622650111-993a426fbf0a?auto=format&fit=crop&w=1100&q=85',
  ],
  '102': [
    'https://images.unsplash.com/photo-1618773928121-c32242e63f39?auto=format&fit=crop&w=1100&q=85',
    'https://images.unsplash.com/photo-1560448204-e02f11c3d0e2?auto=format&fit=crop&w=1100&q=85',
    'https://images.unsplash.com/photo-1552321554-5fefe8c9ef14?auto=format&fit=crop&w=1100&q=85',
  ],
  '103': [
    'https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?auto=format&fit=crop&w=1100&q=85',
    'https://images.unsplash.com/photo-1522771739844-6a9f6d5f14af?auto=format&fit=crop&w=1100&q=85',
    'https://images.unsplash.com/photo-1620626011761-996317b8d101?auto=format&fit=crop&w=1100&q=85',
  ],
  '201': [
    'https://images.unsplash.com/photo-1590490360182-c33d57733427?auto=format&fit=crop&w=1100&q=85',
    'https://images.unsplash.com/photo-1591088398332-8a7791972843?auto=format&fit=crop&w=1100&q=85',
    'https://images.unsplash.com/photo-1507652313519-d4e9174996dd?auto=format&fit=crop&w=1100&q=85',
  ],
  '202': [
    'https://images.unsplash.com/photo-1578683010236-d716f9a3f461?auto=format&fit=crop&w=1100&q=85',
    'https://images.unsplash.com/photo-1616594039964-ae9021a400a0?auto=format&fit=crop&w=1100&q=85',
    'https://images.unsplash.com/photo-1600566753376-12c8ab7fb75b?auto=format&fit=crop&w=1100&q=85',
  ],
  '203': [
    'https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?auto=format&fit=crop&w=1100&q=85',
    'https://images.unsplash.com/photo-1611892440504-42a792e24d32?auto=format&fit=crop&w=1100&q=85',
    'https://images.unsplash.com/photo-1584622781564-1d987f7333c1?auto=format&fit=crop&w=1100&q=85',
  ],
  '301': [
    'https://images.unsplash.com/photo-1566665797739-1674de7a421a?auto=format&fit=crop&w=1100&q=85',
    'https://images.unsplash.com/photo-1598928506311-c55ded91a20c?auto=format&fit=crop&w=1100&q=85',
    'https://images.unsplash.com/photo-1584622650111-993a426fbf0a?auto=format&fit=crop&w=1100&q=85',
  ],
  '302': [
    'https://images.unsplash.com/photo-1596394516093-501ba68a0ba6?auto=format&fit=crop&w=1100&q=85',
    'https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?auto=format&fit=crop&w=1100&q=85',
    'https://images.unsplash.com/photo-1507652313519-d4e9174996dd?auto=format&fit=crop&w=1100&q=85',
  ],
}

const FALLBACK_GALLERY = [
  'https://images.unsplash.com/photo-1631049307264-da0ec9d70304?auto=format&fit=crop&w=1100&q=85',
  'https://images.unsplash.com/photo-1590490360182-c33d57733427?auto=format&fit=crop&w=1100&q=85',
  'https://images.unsplash.com/photo-1584622650111-993a426fbf0a?auto=format&fit=crop&w=1100&q=85',
]

export interface ShowcaseRoom extends ExploreRoom {
  capacity: number
  floor: number
  status: Room['status']
  amenities: string[]
  images: string[]
}

export function mapApiRoomToShowcaseRoom(room: Room): ShowcaseRoom {
  const category = TYPE_TO_CATEGORY[room.type] ?? 'Standard'
  const baseGallery = GALLERY_BY_ROOM_NUMBER[room.number] ?? FALLBACK_GALLERY

  const customUrls: string[] = []
  const primary = resolveMediaUrl(room.imageUrl)
  if (primary) customUrls.push(primary)
  for (const u of room.galleryUrls ?? []) {
    const resolved = resolveMediaUrl(u)
    if (resolved && !customUrls.includes(resolved)) {
      customUrls.push(resolved)
    }
  }

  let images: string[]
  if (customUrls.length >= 3) {
    images = customUrls.slice(0, 5)
  } else if (customUrls.length > 0) {
    const extras = baseGallery.filter((u) => !customUrls.includes(u))
    images = [...customUrls, ...extras].slice(0, 3)
  } else {
    images = baseGallery
  }

  return {
    id: room.id,
    number: room.number,
    category,
    capacity: room.capacity,
    floor: room.floor,
    status: room.status,
    amenities:
      room.amenities && room.amenities.length > 0
        ? room.amenities
        : ['Wi-Fi tốc độ cao', 'Điều hòa'],
    images,
    name: `Phòng ${room.number} — ${category}`,
    summary: `Tối đa ${room.capacity} khách · Tầng ${room.floor}`,
    description:
      room.description ||
      'Không gian nghỉ dưỡng gọn gàng, ngập tràn ánh sáng tự nhiên tại Khách sạn Sông Hàn.',
    pricePerNight: room.pricePerNight,
    image: images[0],
    imageAlt: `Phòng ${room.number} hạng ${category} tại Khách sạn Sông Hàn`,
  }
}
