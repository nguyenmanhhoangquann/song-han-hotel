import { ROOM_TYPE_CAPACITY } from '@/lib/hotel/constants'
import { addDays } from '@/lib/hotel/format'
import type { Booking, BookingStatus, Customer, Room, RoomStatus, RoomType, StaffUser } from '@/lib/hotel/types'

type RoomRow = [number: string, type: RoomType, pricePerNight: number, status: RoomStatus]

const ROOM_ROWS: RoomRow[] = [
  ['101', 'standard', 650000, 'occupied'],
  ['102', 'standard', 650000, 'available'],
  ['103', 'superior', 850000, 'occupied'],
  ['104', 'superior', 850000, 'available'],
  ['105', 'family', 1400000, 'occupied'],
  ['106', 'deluxe', 1100000, 'maintenance'],
  ['201', 'standard', 650000, 'occupied'],
  ['202', 'standard', 650000, 'available'],
  ['203', 'superior', 850000, 'available'],
  ['204', 'superior', 900000, 'occupied'],
  ['205', 'deluxe', 1100000, 'available'],
  ['206', 'deluxe', 1150000, 'occupied'],
  ['301', 'suite', 1800000, 'occupied'],
  ['302', 'suite', 1800000, 'available'],
  ['303', 'deluxe', 1100000, 'available'],
  ['304', 'family', 1400000, 'available'],
  ['305', 'superior', 850000, 'maintenance'],
  ['306', 'standard', 700000, 'available'],
  ['401', 'suite', 2200000, 'available'],
  ['402', 'suite', 2200000, 'available'],
  ['403', 'deluxe', 1200000, 'occupied'],
  ['404', 'family', 1450000, 'available'],
  ['405', 'standard', 650000, 'available'],
  ['406', 'superior', 880000, 'available'],
]

export const seedRooms: Room[] = ROOM_ROWS.map(([number, type, pricePerNight, status]) => ({
  id: `room-${number}`,
  number,
  floor: Number(number[0]),
  type,
  capacity: ROOM_TYPE_CAPACITY[type],
  pricePerNight,
  status,
}))

export const seedCustomers: Customer[] = [
  { id: 'cus-01', name: 'Nguyễn Minh Anh', phone: '0912345678', idNumber: '079190001234', email: 'minhanh.nguyen@gmail.com' },
  { id: 'cus-02', name: 'Trần Quốc Bảo', phone: '0903221144', idNumber: '001088004567', email: 'bao.tran@outlook.com' },
  { id: 'cus-03', name: 'Lê Thị Hương', phone: '0988110225', idNumber: '036195007812', email: 'huong.le@gmail.com' },
  { id: 'cus-04', name: 'Phạm Đức Long', phone: '0935678901', idNumber: '025085003344', email: 'long.pham@gmail.com' },
  { id: 'cus-05', name: 'Hoàng Thu Trang', phone: '0977456123', idNumber: '040192006677', email: 'trang.hoang@gmail.com' },
  { id: 'cus-06', name: 'Park Ji-hoon', phone: '0819339908', idNumber: 'M48215730', email: 'jihoon.park@naver.com' },
  { id: 'cus-07', name: 'Đặng Thanh Tùng', phone: '0908765432', idNumber: '031089001122', email: 'tung.dang@gmail.com' },
  { id: 'cus-08', name: 'Bùi Ngọc Ánh', phone: '0356789012', idNumber: '052093003355', email: 'anh.bui@gmail.com' },
  { id: 'cus-09', name: 'Nguyễn Văn Khoa', phone: '0944556677', idNumber: '064080004488', email: 'khoa.nguyen@company.vn' },
  { id: 'cus-10', name: 'Emily Smith', phone: '0822334455', idNumber: 'P54812938', email: 'emily.smith@gmail.com' },
  { id: 'cus-11', name: 'Lý Gia Hân', phone: '0898123456', idNumber: '087194007766', email: 'han.ly@gmail.com' },
  { id: 'cus-12', name: 'Đinh Công Phúc', phone: '0921888999', idNumber: '033086001122', email: 'phuc.dinh@gmail.com' },
  { id: 'cus-13', name: 'Ngô Thị Mai', phone: '0865432100', idNumber: '015190002233', email: 'mai.ngo@gmail.com' },
  { id: 'cus-14', name: 'Phan Hữu Đạt', phone: '0372654321', idNumber: '049091005566', email: 'dat.phan@gmail.com' },
]

// [code, customerId, roomNumber, checkIn, nights, status, createdAt]
type BookingRow = [string, string, string, string, number, BookingStatus, string]

const BOOKING_ROWS: BookingRow[] = [
  ['BK-2026-0101', 'cus-01', '101', '2026-12-01', 5, 'checked_in', '2026-11-25'],
  ['BK-2026-0102', 'cus-02', '103', '2026-12-02', 3, 'checked_in', '2026-11-28'],
  ['BK-2026-0103', 'cus-10', '105', '2026-12-03', 5, 'checked_in', '2026-11-20'],
  ['BK-2026-0104', 'cus-03', '201', '2026-11-30', 4, 'checked_in', '2026-11-22'],
  ['BK-2026-0105', 'cus-05', '204', '2026-12-04', 3, 'checked_in', '2026-12-04'],
  ['BK-2026-0106', 'cus-11', '206', '2026-12-02', 8, 'checked_in', '2026-11-10'],
  ['BK-2026-0107', 'cus-09', '301', '2026-12-01', 4, 'checked_in', '2026-11-18'],
  ['BK-2026-0108', 'cus-07', '403', '2026-12-03', 3, 'checked_in', '2026-11-29'],
  ['BK-2026-0109', 'cus-04', '102', '2026-12-10', 2, 'confirmed', '2026-11-30'],
  ['BK-2026-0110', 'cus-06', '401', '2026-12-15', 5, 'confirmed', '2026-12-01'],
  ['BK-2026-0111', 'cus-08', '304', '2026-12-08', 3, 'confirmed', '2026-12-02'],
  ['BK-2026-0112', 'cus-12', '205', '2026-12-06', 3, 'confirmed', '2026-12-03'],
  ['BK-2026-0113', 'cus-13', '302', '2026-12-24', 9, 'confirmed', '2026-12-03'],
  ['BK-2026-0114', 'cus-14', '303', '2026-12-12', 2, 'pending', '2026-12-04'],
  ['BK-2026-0115', 'cus-02', '406', '2026-12-18', 3, 'pending', '2026-12-03'],
  ['BK-2026-0116', 'cus-10', '202', '2026-12-05', 2, 'pending', '2026-12-04'],
  ['BK-2026-0117', 'cus-01', '404', '2027-01-05', 3, 'pending', '2026-12-02'],
  ['BK-2026-0095', 'cus-04', '102', '2026-11-20', 3, 'checked_out', '2026-11-05'],
  ['BK-2026-0096', 'cus-03', '302', '2026-11-25', 3, 'checked_out', '2026-11-10'],
  ['BK-2026-0097', 'cus-07', '205', '2026-11-28', 3, 'checked_out', '2026-11-15'],
  ['BK-2026-0098', 'cus-13', '404', '2026-11-14', 4, 'checked_out', '2026-11-01'],
  ['BK-2026-0099', 'cus-08', '406', '2026-12-01', 1, 'checked_out', '2026-11-26'],
  ['BK-2026-0100', 'cus-11', '401', '2026-11-30', 2, 'checked_out', '2026-11-20'],
  ['BK-2026-0093', 'cus-10', '202', '2026-12-09', 2, 'cancelled', '2026-11-28'],
  ['BK-2026-0094', 'cus-06', '303', '2026-11-22', 2, 'cancelled', '2026-11-12'],
]

const roomByNumber = new Map(seedRooms.map((room) => [room.number, room]))

export const seedBookings: Booking[] = BOOKING_ROWS.map(([code, customerId, roomNumber, checkIn, nights, status, createdAt]) => {
  const room = roomByNumber.get(roomNumber)
  if (!room) {
    throw new Error(`Seed booking ${code} references unknown room ${roomNumber}`)
  }
  return {
    id: `booking-${code.slice(-4)}`,
    code,
    customerId,
    roomId: room.id,
    checkIn,
    checkOut: addDays(checkIn, nights),
    pricePerNight: room.pricePerNight,
    totalPrice: room.pricePerNight * nights,
    status,
    createdAt,
  }
})

export const seedUsers: StaffUser[] = [
  { id: 'usr-01', name: 'Nguyễn Thu Hà', username: 'thuha', role: 'admin', active: true },
  { id: 'usr-02', name: 'Trần Minh Khang', username: 'khang.tran', role: 'staff', active: true },
  { id: 'usr-03', name: 'Lê Phương Thảo', username: 'thao.le', role: 'staff', active: true },
  { id: 'usr-04', name: 'Vũ Đình Hải', username: 'hai.vu', role: 'staff', active: false },
  { id: 'usr-05', name: 'Đỗ Ngọc Linh', username: 'linh.do', role: 'admin', active: true },
]
