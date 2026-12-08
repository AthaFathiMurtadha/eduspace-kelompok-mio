const express = require('express');
const cors = require('cors');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());

// ============================================================================
// IN-MEMORY DATA STORE (TANPA DATABASE EKSTERNAL)
// ============================================================================

const getInitialSeed = () => ({
  users: [
    { user_id: 'USR-001', name: 'ISB (Dosen Pengampu)', role: 'Dosen' },
    { user_id: 'USR-002', name: 'Atha Fathi Murtadha', role: 'Mahasiswa' },
    { user_id: 'USR-003', name: 'Abimola Prima Poetra', role: 'Mahasiswa' },
    { user_id: 'USR-004', name: 'M. Gavin Al-Faiz', role: 'Mahasiswa' },
    { user_id: 'USR-005', name: 'M. Radith Nurmansyah', role: 'Mahasiswa' },
    { user_id: 'USR-006', name: 'Admin Logistik FIF', role: 'Admin' }
  ],
  rooms: [
    { room_id: 'RM-101', room_name: 'TULT-0901 Cloud Computing Lab', capacity: 45, status: 'Booked' },
    { room_id: 'RM-102', room_name: 'TULT-0902 Distributed Systems Studio', capacity: 40, status: 'Available' },
    { room_id: 'RM-103', room_name: 'KU3-0408 Smart Classroom FIF', capacity: 50, status: 'Available' },
    { room_id: 'RM-104', room_name: 'TULT-1504 Mini Auditorium', capacity: 120, status: 'Booked' },
    { room_id: 'RM-105', room_name: 'GKU-0302 Discussion Pod Mio', capacity: 16, status: 'Available' },
    { room_id: 'RM-106', room_name: 'KU1-0205 Networking & Server Lab', capacity: 35, status: 'Available' }
  ],
  bookings: [
    { booking_id: 'BKG-201', user_id: 'USR-001', room_id: 'RM-101', date: '2026-12-09' },
    { booking_id: 'BKG-202', user_id: 'USR-002', room_id: 'RM-104', date: '2026-12-10' }
  ]
});

let db = getInitialSeed();

// Helper generator ID berurutan dan unik
function generateNextId(list, key, prefix, startNumber) {
  let maxNum = startNumber;
  list.forEach((item) => {
    const raw = String(item[key] || '');
    const match = raw.match(/(\d+)$/);
    if (match) {
      const parsed = parseInt(match[1], 10);
      if (parsed >= maxNum) {
        maxNum = parsed + 1;
      }
    }
  });
  const padded = prefix === 'USR' ? String(maxNum).padStart(3, '0') : String(maxNum);
  return `${prefix}-${padded}`;
}

const VALID_ROLES = ['Mahasiswa', 'Dosen', 'Admin'];
const VALID_ROOM_STATUSES = ['Available', 'Booked'];

// ============================================================================
// ROOT & HEALTH CHECK ENDPOINTS
// ============================================================================

app.get('/', (req, res) => {
  res.json({
    service: 'EduSpace Cloud REST API',
    course: 'CAK3EAB3 Komputasi Awan dan Terdistribusi',
    group: 'Kelompok Mio (Kelas IF-48-07)',
    lecturer: 'ISB',
    storage: 'In-Memory JSON Store',
    endpoints: {
      health: '/api/health',
      users: '/api/users',
      rooms: '/api/rooms',
      bookings: '/api/bookings',
      reset: '/api/reset'
    }
  });
});

app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    mode: 'backend-in-memory',
    timestamp: new Date().toISOString(),
    counts: {
      users: db.users.length,
      rooms: db.rooms.length,
      bookings: db.bookings.length
    }
  });
});

// Reset data kembali ke seed awal
app.post('/api/reset', (req, res) => {
  db = getInitialSeed();
  res.json({
    message: 'Data in-memory berhasil direset ke data seed awal.',
    data: db
  });
});

// ============================================================================
// 1. USERS CRUD ENDPOINTS (/api/users)
// ============================================================================

app.get('/api/users', (req, res) => {
  res.json(db.users);
});

app.get('/api/users/:id', (req, res) => {
  const user = db.users.find((u) => u.user_id === req.params.id);
  if (!user) {
    return res.status(404).json({ error: 'User tidak ditemukan.' });
  }
  res.json(user);
});

app.post('/api/users', (req, res) => {
  const { user_id, name, role } = req.body;

  if (!name || !String(name).trim()) {
    return res.status(400).json({ error: 'Nama user wajib diisi.' });
  }
  if (!role || !VALID_ROLES.includes(role)) {
    return res.status(400).json({ error: 'Role harus salah satu dari: Mahasiswa, Dosen, atau Admin.' });
  }

  const finalId = user_id && String(user_id).trim()
    ? String(user_id).trim()
    : generateNextId(db.users, 'user_id', 'USR', 1);

  if (db.users.some((u) => u.user_id === finalId)) {
    return res.status(409).json({ error: `User dengan ID ${finalId} sudah terdaftar.` });
  }

  const newUser = {
    user_id: finalId,
    name: String(name).trim(),
    role
  };

  db.users.push(newUser);
  res.status(201).json(newUser);
});

app.put('/api/users/:id', (req, res) => {
  const { id } = req.params;
  const { name, role } = req.body;

  const index = db.users.findIndex((u) => u.user_id === id);
  if (index === -1) {
    return res.status(404).json({ error: 'User tidak ditemukan.' });
  }

  if (!name || !String(name).trim()) {
    return res.status(400).json({ error: 'Nama user wajib diisi.' });
  }
  if (!role || !VALID_ROLES.includes(role)) {
    return res.status(400).json({ error: 'Role harus salah satu dari: Mahasiswa, Dosen, atau Admin.' });
  }

  db.users[index] = {
    ...db.users[index],
    name: String(name).trim(),
    role
  };

  res.json(db.users[index]);
});

app.delete('/api/users/:id', (req, res) => {
  const { id } = req.params;
  const index = db.users.findIndex((u) => u.user_id === id);

  if (index === -1) {
    return res.status(404).json({ error: 'User tidak ditemukan.' });
  }

  // Batalkan booking aktif milik user ini dan kembalikan status ruangan ke Available
  const userBookings = db.bookings.filter((b) => b.user_id === id);
  userBookings.forEach((booking) => {
    const room = db.rooms.find((r) => r.room_id === booking.room_id);
    if (room) {
      room.status = 'Available';
    }
  });
  db.bookings = db.bookings.filter((b) => b.user_id !== id);

  const deleted = db.users.splice(index, 1)[0];
  res.json({
    message: 'User berhasil dihapus.',
    user: deleted,
    cancelled_bookings: userBookings.length
  });
});

// ============================================================================
// 2. ROOMS CRUD ENDPOINTS (/api/rooms)
// ============================================================================

app.get('/api/rooms', (req, res) => {
  const { search, status } = req.query;
  let result = [...db.rooms];

  if (status && status !== 'ALL' && VALID_ROOM_STATUSES.includes(status)) {
    result = result.filter((r) => r.status === status);
  }

  if (search && String(search).trim()) {
    const keyword = String(search).trim().toLowerCase();
    result = result.filter(
      (r) =>
        r.room_name.toLowerCase().includes(keyword) ||
        r.room_id.toLowerCase().includes(keyword)
    );
  }

  res.json(result);
});

app.get('/api/rooms/:id', (req, res) => {
  const room = db.rooms.find((r) => r.room_id === req.params.id);
  if (!room) {
    return res.status(404).json({ error: 'Ruangan tidak ditemukan.' });
  }
  res.json(room);
});

app.post('/api/rooms', (req, res) => {
  const { room_id, room_name, capacity, status } = req.body;

  if (!room_name || !String(room_name).trim()) {
    return res.status(400).json({ error: 'Nama ruangan wajib diisi.' });
  }

  const parsedCapacity = Number(capacity);
  if (!Number.isInteger(parsedCapacity) || parsedCapacity < 1) {
    return res.status(400).json({ error: 'Kapasitas ruangan harus berupa angka bulat minimal 1.' });
  }

  const finalStatus = status && VALID_ROOM_STATUSES.includes(status) ? status : 'Available';
  const finalId = room_id && String(room_id).trim()
    ? String(room_id).trim()
    : generateNextId(db.rooms, 'room_id', 'RM', 101);

  if (db.rooms.some((r) => r.room_id === finalId)) {
    return res.status(409).json({ error: `Ruangan dengan ID ${finalId} sudah ada.` });
  }

  const newRoom = {
    room_id: finalId,
    room_name: String(room_name).trim(),
    capacity: parsedCapacity,
    status: finalStatus
  };

  db.rooms.push(newRoom);
  res.status(201).json(newRoom);
});

app.put('/api/rooms/:id', (req, res) => {
  const { id } = req.params;
  const { room_name, capacity, status } = req.body;

  const index = db.rooms.findIndex((r) => r.room_id === id);
  if (index === -1) {
    return res.status(404).json({ error: 'Ruangan tidak ditemukan.' });
  }

  if (!room_name || !String(room_name).trim()) {
    return res.status(400).json({ error: 'Nama ruangan wajib diisi.' });
  }

  const parsedCapacity = Number(capacity);
  if (!Number.isInteger(parsedCapacity) || parsedCapacity < 1) {
    return res.status(400).json({ error: 'Kapasitas ruangan harus berupa angka bulat minimal 1.' });
  }

  const finalStatus = status && VALID_ROOM_STATUSES.includes(status)
    ? status
    : db.rooms[index].status;

  // Jika ruangan diubah manual menjadi Available, hapus booking aktif pada ruangan tersebut agar sinkron
  if (db.rooms[index].status === 'Booked' && finalStatus === 'Available') {
    db.bookings = db.bookings.filter((b) => b.room_id !== id);
  }

  db.rooms[index] = {
    ...db.rooms[index],
    room_name: String(room_name).trim(),
    capacity: parsedCapacity,
    status: finalStatus
  };

  res.json(db.rooms[index]);
});

app.delete('/api/rooms/:id', (req, res) => {
  const { id } = req.params;
  const index = db.rooms.findIndex((r) => r.room_id === id);

  if (index === -1) {
    return res.status(404).json({ error: 'Ruangan tidak ditemukan.' });
  }

  // Bersihkan booking yang terkait dengan ruangan ini
  const removedBookingsCount = db.bookings.filter((b) => b.room_id === id).length;
  db.bookings = db.bookings.filter((b) => b.room_id !== id);

  const deleted = db.rooms.splice(index, 1)[0];
  res.json({
    message: 'Ruangan berhasil dihapus.',
    room: deleted,
    removed_bookings: removedBookingsCount
  });
});

// ============================================================================
// 3. BOOKINGS CRUD ENDPOINTS (/api/bookings)
// ============================================================================

app.get('/api/bookings', (req, res) => {
  res.json(db.bookings);
});

app.post('/api/bookings', (req, res) => {
  const { booking_id, user_id, room_id, date } = req.body;

  if (!user_id || !room_id || !date) {
    return res.status(400).json({ error: 'User, Ruangan, dan Tanggal reservasi wajib dipilih.' });
  }

  const user = db.users.find((u) => u.user_id === user_id);
  if (!user) {
    return res.status(404).json({ error: 'User pemesan tidak ditemukan.' });
  }

  const room = db.rooms.find((r) => r.room_id === room_id);
  if (!room) {
    return res.status(404).json({ error: 'Ruangan tidak ditemukan.' });
  }

  if (room.status !== 'Available') {
    return res.status(400).json({ error: `Ruangan "${room.room_name}" sedang berstatus Booked.` });
  }

  const finalId = booking_id && String(booking_id).trim()
    ? String(booking_id).trim()
    : generateNextId(db.bookings, 'booking_id', 'BKG', 201);

  const newBooking = {
    booking_id: finalId,
    user_id,
    room_id,
    date: String(date).trim()
  };

  // Otomatis ubah status ruangan menjadi Booked
  room.status = 'Booked';
  db.bookings.push(newBooking);

  res.status(201).json(newBooking);
});

app.delete('/api/bookings/:id', (req, res) => {
  const { id } = req.params;
  const index = db.bookings.findIndex((b) => b.booking_id === id);

  if (index === -1) {
    return res.status(404).json({ error: 'Data booking tidak ditemukan.' });
  }

  const cancelledBooking = db.bookings.splice(index, 1)[0];

  // Kembalikan status ruangan menjadi Available
  const room = db.rooms.find((r) => r.room_id === cancelledBooking.room_id);
  if (room) {
    room.status = 'Available';
  }

  res.json({
    message: 'Booking berhasil dibatalkan dan status ruangan kembali Available.',
    booking: cancelledBooking
  });
});

// Start Server
app.listen(PORT, () => {
  console.log(`============================================================`);
  console.log(`EduSpace Cloud REST API (Kelompok Mio - IF-48-07)`);
  console.log(`Server berjalan di http://localhost:${PORT}`);
  console.log(`Mode Penyimpanan: In-Memory Array/JSON (Tanpa Database)`);
  console.log(`============================================================`);
});

