/**
 * EduSpace — Sistem Reservasi Ruangan Berbasis Cloud
 * Kelompok Mio | Kelas IF-48-07 | Dosen: ISB | Telkom University
 *
 * Arsitektur Komunikasi Data:
 * 1. Mencoba berkomunikasi dengan Backend REST API (http://localhost:3000/api) via HTTP fetch().
 * 2. Jika server backend lokal tidak aktif (atau saat di-deploy statis ke Vercel),
 *    aplikasi otomatis beralih ke mode mandiri berbasis browser localStorage.
 */

const APP_CONFIG = window.EDUSPACE_CONFIG || {
  APP_ENV: 'development',
  APP_NAME: 'EduSpace Cloud Room Reservation',
  API_BASE_URL: 'http://localhost:3000/api',
  API_TIMEOUT_MS: 2200,
  STORAGE_KEY: 'eduspace_kelompok_mio_data_v1'
};

const API_BASE_URL = APP_CONFIG.API_BASE_URL;
const STORAGE_KEY = APP_CONFIG.STORAGE_KEY;

// Data seed awal (identik dengan backend/server.js)
function getInitialSeedData() {
  return {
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
  };
}

// State aplikasi di sisi klien
const state = {
  isBackendOnline: false,
  users: [],
  rooms: [],
  bookings: [],
  roomSearchQuery: '',
  roomStatusFilter: 'ALL'
};

// ============================================================================
// UTILITAS UMUM & LOCALSTORAGE HELPERS
// ============================================================================

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function getInitials(name) {
  const parts = String(name || '')
    .replace(/\(.*?\)/g, '')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return 'ES';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[1][0]).toUpperCase();
}

function formatDateDisplay(isoDate) {
  if (!isoDate) return '-';
  const parts = String(isoDate).split('-');
  if (parts.length !== 3) return isoDate;
  const year = Number(parts[0]);
  const month = Number(parts[1]) - 1;
  const day = Number(parts[2]);
  const dateObj = new Date(year, month, day);
  if (Number.isNaN(dateObj.getTime())) return isoDate;

  return dateObj.toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric'
  });
}

function getTodayIsoDate() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function generateNextId(list, key, prefix, startNumber) {
  let maxNum = startNumber;
  list.forEach((item) => {
    const raw = String(item[key] || '');
    const match = raw.match(/(\d+)$/);
    if (match) {
      const num = parseInt(match[1], 10);
      if (num >= maxNum) {
        maxNum = num + 1;
      }
    }
  });
  const padded = prefix === 'USR' ? String(maxNum).padStart(3, '0') : String(maxNum);
  return `${prefix}-${padded}`;
}

function saveToLocalStorage() {
  try {
    const payload = {
      users: state.users,
      rooms: state.rooms,
      bookings: state.bookings
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
  } catch (err) {
    console.warn('Gagal menyimpan ke localStorage:', err);
  }
}

function loadFromLocalStorage() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (
        Array.isArray(parsed.users) &&
        Array.isArray(parsed.rooms) &&
        Array.isArray(parsed.bookings)
      ) {
        state.users = parsed.users;
        state.rooms = parsed.rooms;
        state.bookings = parsed.bookings;
        return;
      }
    }
  } catch (err) {
    console.warn('Data localStorage tidak valid, memuat data seed awal:', err);
  }

  const seed = getInitialSeedData();
  state.users = seed.users;
  state.rooms = seed.rooms;
  state.bookings = seed.bookings;
  saveToLocalStorage();
}

function showToast(message, type = 'info') {
  const container = document.getElementById('toastContainer');
  if (!container) return;

  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  toast.textContent = message;
  container.appendChild(toast);

  setTimeout(() => {
    toast.style.opacity = '0';
    toast.style.transform = 'translateY(8px)';
    toast.style.transition = 'all 0.2s ease';
    setTimeout(() => toast.remove(), 220);
  }, 3200);
}

// ============================================================================
// HTTP FETCH WRAPPER DENGAN TIMEOUT & FALLBACK OTOMATIS
// ============================================================================

async function fetchApi(endpoint, options = {}, timeoutMs = APP_CONFIG.API_TIMEOUT_MS) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetch(`${API_BASE_URL}${endpoint}`, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...(options.headers || {})
      },
      signal: controller.signal
    });

    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      const apiError = new Error(data.error || `HTTP Error ${response.status}`);
      apiError.isApiValidation = true;
      throw apiError;
    }

    return data;
  } finally {
    clearTimeout(timer);
  }
}

function updateConnectionIndicator() {
  const badge = document.getElementById('connectionBadge');
  const text = document.getElementById('connectionText');
  if (!badge || !text) return;

  if (state.isBackendOnline) {
    badge.classList.remove('fallback');
    text.textContent = `Terhubung: Backend API [${APP_CONFIG.APP_ENV}]`;
  } else {
    badge.classList.add('fallback');
    text.textContent = `Mode Mandiri: LocalStorage [${APP_CONFIG.APP_ENV}]`;
  }
}

async function syncAllFromBackend(notifyOnResult = false) {
  const probeTimeout = APP_CONFIG.API_TIMEOUT_MS;

  try {
    await fetchApi('/health', { method: 'GET' }, probeTimeout);
    const [users, rooms, bookings] = await Promise.all([
      fetchApi('/users', { method: 'GET' }),
      fetchApi('/rooms', { method: 'GET' }),
      fetchApi('/bookings', { method: 'GET' })
    ]);

    state.isBackendOnline = true;
    state.users = users;
    state.rooms = rooms;
    state.bookings = bookings;
    saveToLocalStorage();
    updateConnectionIndicator();
    renderAll();

    if (notifyOnResult) {
      showToast('Berhasil terhubung & sinkron dengan Backend REST API (Port 3000).', 'success');
    }
  } catch (err) {
    state.isBackendOnline = false;
    loadFromLocalStorage();
    updateConnectionIndicator();
    renderAll();

    if (notifyOnResult) {
      showToast('Backend lokal tidak aktif. Aplikasi berjalan mandiri dengan LocalStorage.', 'info');
    }
  }
}

function switchToFallbackMode() {
  if (state.isBackendOnline) {
    state.isBackendOnline = false;
    updateConnectionIndicator();
    showToast('Koneksi ke Backend terputus. Beralih otomatis ke LocalStorage Fallback.', 'info');
  }
}

// ============================================================================
// OPERASI DATA CRUD (DENGAN DUAL-MODE: BACKEND API + LOCALSTORAGE FALLBACK)
// ============================================================================

// --- 1. USERS CRUD ---

async function createUser(payload) {
  if (state.isBackendOnline) {
    try {
      await fetchApi('/users', {
        method: 'POST',
        body: JSON.stringify(payload)
      });
      await syncAllFromBackend(false);
      showToast(`User "${payload.name}" berhasil ditambahkan.`, 'success');
      return;
    } catch (err) {
      if (err.isApiValidation) {
        showToast(err.message, 'error');
        return;
      }
      switchToFallbackMode();
    }
  }

  // Fallback LocalStorage
  const newUser = {
    user_id: generateNextId(state.users, 'user_id', 'USR', 1),
    name: payload.name.trim(),
    role: payload.role
  };
  state.users.push(newUser);
  saveToLocalStorage();
  renderAll();
  showToast(`User "${newUser.name}" ditambahkan (LocalStorage).`, 'success');
}

async function updateUser(userId, payload) {
  if (state.isBackendOnline) {
    try {
      await fetchApi(`/users/${encodeURIComponent(userId)}`, {
        method: 'PUT',
        body: JSON.stringify(payload)
      });
      await syncAllFromBackend(false);
      showToast(`Data user "${payload.name}" berhasil diperbarui.`, 'success');
      return;
    } catch (err) {
      if (err.isApiValidation) {
        showToast(err.message, 'error');
        return;
      }
      switchToFallbackMode();
    }
  }

  // Fallback LocalStorage
  const index = state.users.findIndex((u) => u.user_id === userId);
  if (index !== -1) {
    state.users[index] = {
      ...state.users[index],
      name: payload.name.trim(),
      role: payload.role
    };
    saveToLocalStorage();
    renderAll();
    showToast(`Data user "${payload.name}" diperbarui (LocalStorage).`, 'success');
  }
}

async function deleteUser(userId) {
  const user = state.users.find((u) => u.user_id === userId);
  if (!user) return;

  const activeBookings = state.bookings.filter((b) => b.user_id === userId);
  const confirmMsg =
    activeBookings.length > 0
      ? `Hapus user "${user.name}"? (${activeBookings.length} reservasi aktif milik user ini juga akan dibatalkan otomatis)`
      : `Apakah Anda yakin ingin menghapus user "${user.name}" (${user.user_id})?`;

  if (!window.confirm(confirmMsg)) return;

  if (state.isBackendOnline) {
    try {
      await fetchApi(`/users/${encodeURIComponent(userId)}`, {
        method: 'DELETE'
      });
      await syncAllFromBackend(false);
      showToast(`User "${user.name}" berhasil dihapus.`, 'success');
      return;
    } catch (err) {
      if (err.isApiValidation) {
        showToast(err.message, 'error');
        return;
      }
      switchToFallbackMode();
    }
  }

  // Fallback LocalStorage: kembalikan ruangan yang dibooking user menjadi Available
  activeBookings.forEach((booking) => {
    const room = state.rooms.find((r) => r.room_id === booking.room_id);
    if (room) room.status = 'Available';
  });
  state.bookings = state.bookings.filter((b) => b.user_id !== userId);
  state.users = state.users.filter((u) => u.user_id !== userId);
  saveToLocalStorage();
  renderAll();
  showToast(`User "${user.name}" dihapus (LocalStorage).`, 'success');
}

// --- 2. ROOMS CRUD ---

async function createRoom(payload) {
  if (state.isBackendOnline) {
    try {
      await fetchApi('/rooms', {
        method: 'POST',
        body: JSON.stringify(payload)
      });
      await syncAllFromBackend(false);
      showToast(`Ruangan "${payload.room_name}" berhasil ditambahkan.`, 'success');
      return;
    } catch (err) {
      if (err.isApiValidation) {
        showToast(err.message, 'error');
        return;
      }
      switchToFallbackMode();
    }
  }

  // Fallback LocalStorage
  const newRoom = {
    room_id: generateNextId(state.rooms, 'room_id', 'RM', 101),
    room_name: payload.room_name.trim(),
    capacity: Number(payload.capacity),
    status: payload.status
  };
  state.rooms.push(newRoom);
  saveToLocalStorage();
  renderAll();
  showToast(`Ruangan "${newRoom.room_name}" ditambahkan (LocalStorage).`, 'success');
}

async function updateRoom(roomId, payload) {
  if (state.isBackendOnline) {
    try {
      await fetchApi(`/rooms/${encodeURIComponent(roomId)}`, {
        method: 'PUT',
        body: JSON.stringify(payload)
      });
      await syncAllFromBackend(false);
      showToast(`Ruangan "${payload.room_name}" berhasil diperbarui.`, 'success');
      return;
    } catch (err) {
      if (err.isApiValidation) {
        showToast(err.message, 'error');
        return;
      }
      switchToFallbackMode();
    }
  }

  // Fallback LocalStorage
  const index = state.rooms.findIndex((r) => r.room_id === roomId);
  if (index !== -1) {
    if (state.rooms[index].status === 'Booked' && payload.status === 'Available') {
      state.bookings = state.bookings.filter((b) => b.room_id !== roomId);
    }
    state.rooms[index] = {
      ...state.rooms[index],
      room_name: payload.room_name.trim(),
      capacity: Number(payload.capacity),
      status: payload.status
    };
    saveToLocalStorage();
    renderAll();
    showToast(`Ruangan "${payload.room_name}" diperbarui (LocalStorage).`, 'success');
  }
}

async function deleteRoom(roomId) {
  const room = state.rooms.find((r) => r.room_id === roomId);
  if (!room) return;

  const hasBooking = state.bookings.some((b) => b.room_id === roomId);
  const confirmMsg = hasBooking
    ? `Hapus ruangan "${room.room_name}"? Reservasi aktif pada ruangan ini juga akan dihapus.`
    : `Apakah Anda yakin ingin menghapus ruangan "${room.room_name}" (${room.room_id})?`;

  if (!window.confirm(confirmMsg)) return;

  if (state.isBackendOnline) {
    try {
      await fetchApi(`/rooms/${encodeURIComponent(roomId)}`, {
        method: 'DELETE'
      });
      await syncAllFromBackend(false);
      showToast(`Ruangan "${room.room_name}" berhasil dihapus.`, 'success');
      return;
    } catch (err) {
      if (err.isApiValidation) {
        showToast(err.message, 'error');
        return;
      }
      switchToFallbackMode();
    }
  }

  // Fallback LocalStorage
  state.bookings = state.bookings.filter((b) => b.room_id !== roomId);
  state.rooms = state.rooms.filter((r) => r.room_id !== roomId);
  saveToLocalStorage();
  renderAll();
  showToast(`Ruangan "${room.room_name}" dihapus (LocalStorage).`, 'success');
}

// --- 3. BOOKINGS CRUD (CREATE & CANCEL) ---

async function createBooking(payload) {
  if (state.isBackendOnline) {
    try {
      await fetchApi('/bookings', {
        method: 'POST',
        body: JSON.stringify(payload)
      });
      await syncAllFromBackend(false);
      showToast('Reservasi ruangan berhasil dibuat! Status ruangan kini Booked.', 'success');
      return true;
    } catch (err) {
      if (err.isApiValidation) {
        showToast(err.message, 'error');
        return false;
      }
      switchToFallbackMode();
    }
  }

  // Fallback LocalStorage
  const room = state.rooms.find((r) => r.room_id === payload.room_id);
  const user = state.users.find((u) => u.user_id === payload.user_id);

  if (!user) {
    showToast('User pemesan tidak ditemukan.', 'error');
    return false;
  }
  if (!room) {
    showToast('Ruangan tidak ditemukan.', 'error');
    return false;
  }
  if (room.status !== 'Available') {
    showToast(`Ruangan "${room.room_name}" sedang berstatus Booked.`, 'error');
    return false;
  }

  const newBooking = {
    booking_id: generateNextId(state.bookings, 'booking_id', 'BKG', 201),
    user_id: payload.user_id,
    room_id: payload.room_id,
    date: payload.date
  };

  room.status = 'Booked';
  state.bookings.push(newBooking);
  saveToLocalStorage();
  renderAll();
  showToast('Reservasi dibuat (LocalStorage)! Status ruangan kini Booked.', 'success');
  return true;
}

async function cancelBooking(bookingId) {
  const booking = state.bookings.find((b) => b.booking_id === bookingId);
  if (!booking) return;

  const room = state.rooms.find((r) => r.room_id === booking.room_id);
  const roomLabel = room ? room.room_name : booking.room_id;

  if (
    !window.confirm(
      `Batalkan reservasi ${booking.booking_id} untuk ruangan "${roomLabel}"? Status ruangan akan kembali menjadi Available.`
    )
  ) {
    return;
  }

  if (state.isBackendOnline) {
    try {
      await fetchApi(`/bookings/${encodeURIComponent(bookingId)}`, {
        method: 'DELETE'
      });
      await syncAllFromBackend(false);
      showToast(`Booking ${bookingId} dibatalkan. Ruangan kembali Available.`, 'success');
      return;
    } catch (err) {
      if (err.isApiValidation) {
        showToast(err.message, 'error');
        return;
      }
      switchToFallbackMode();
    }
  }

  // Fallback LocalStorage
  if (room) {
    room.status = 'Available';
  }
  state.bookings = state.bookings.filter((b) => b.booking_id !== bookingId);
  saveToLocalStorage();
  renderAll();
  showToast(`Booking ${bookingId} dibatalkan (LocalStorage). Ruangan kembali Available.`, 'success');
}

async function resetAllSeedData() {
  if (
    !window.confirm(
      'Reset seluruh data Users, Rooms, dan Bookings kembali ke data seed awal Kelompok Mio?'
    )
  ) {
    return;
  }

  if (state.isBackendOnline) {
    try {
      await fetchApi('/reset', { method: 'POST' });
      await syncAllFromBackend(false);
      showToast('Data berhasil direset ke seed awal pada Backend & LocalStorage.', 'success');
      return;
    } catch (err) {
      switchToFallbackMode();
    }
  }

  const seed = getInitialSeedData();
  state.users = seed.users;
  state.rooms = seed.rooms;
  state.bookings = seed.bookings;
  saveToLocalStorage();
  renderAll();
  showToast('Data LocalStorage berhasil direset ke seed awal.', 'success');
}

// ============================================================================
// RENDERING UI
// ============================================================================

function renderStats() {
  const totalRooms = state.rooms.length;
  const availableRooms = state.rooms.filter((r) => r.status === 'Available').length;
  const bookedRooms = state.rooms.filter((r) => r.status === 'Booked').length;
  const totalUsers = state.users.length;

  document.getElementById('statTotalRooms').textContent = totalRooms;
  document.getElementById('statAvailableRooms').textContent = availableRooms;
  document.getElementById('statBookedRooms').textContent = bookedRooms;
  document.getElementById('statTotalUsers').textContent = totalUsers;
}

function renderQuickBookingSelects() {
  const userSelect = document.getElementById('bookingUserSelect');
  const roomSelect = document.getElementById('bookingRoomSelect');
  const submitBtn = document.getElementById('btnSubmitBooking');

  const prevUser = userSelect.value;
  const prevRoom = roomSelect.value;

  // Populate Users dropdown
  if (state.users.length === 0) {
    userSelect.innerHTML = '<option value="">-- Belum ada user terdaftar --</option>';
  } else {
    const optionsHtml = [
      '<option value="">-- Pilih User Pemesan --</option>',
      ...state.users.map(
        (u) =>
          `<option value="${escapeHtml(u.user_id)}">${escapeHtml(u.name)} (${escapeHtml(u.role)})</option>`
      )
    ];
    userSelect.innerHTML = optionsHtml.join('');
    if (state.users.some((u) => u.user_id === prevUser)) {
      userSelect.value = prevUser;
    }
  }

  // Populate Available Rooms dropdown
  const availableRooms = state.rooms.filter((r) => r.status === 'Available');
  if (availableRooms.length === 0) {
    roomSelect.innerHTML = '<option value="">-- Tidak ada ruangan Available --</option>';
  } else {
    const roomOptions = [
      '<option value="">-- Pilih Ruangan Available --</option>',
      ...availableRooms.map(
        (r) =>
          `<option value="${escapeHtml(r.room_id)}">${escapeHtml(r.room_name)} — Kapasitas ${escapeHtml(r.capacity)} org</option>`
      )
    ];
    roomSelect.innerHTML = roomOptions.join('');
    if (availableRooms.some((r) => r.room_id === prevRoom)) {
      roomSelect.value = prevRoom;
    }
  }

  submitBtn.disabled = state.users.length === 0 || availableRooms.length === 0;
}

function renderRoomsGrid() {
  const grid = document.getElementById('roomsGrid');
  const countChip = document.getElementById('roomsCountChip');

  const keyword = state.roomSearchQuery.trim().toLowerCase();
  const filteredRooms = state.rooms.filter((room) => {
    const matchStatus =
      state.roomStatusFilter === 'ALL' || room.status === state.roomStatusFilter;
    const matchKeyword =
      !keyword ||
      room.room_name.toLowerCase().includes(keyword) ||
      room.room_id.toLowerCase().includes(keyword);
    return matchStatus && matchKeyword;
  });

  countChip.textContent = `${filteredRooms.length} Ruangan`;

  if (filteredRooms.length === 0) {
    grid.innerHTML = `
      <div class="empty-state" style="grid-column: 1 / -1;">
        <p class="empty-state-title">Tidak ada ruangan yang cocok</p>
        <p>Coba ubah kata kunci pencarian atau filter status ruangan.</p>
      </div>
    `;
    return;
  }

  grid.innerHTML = filteredRooms
    .map((room) => {
      const isAvailable = room.status === 'Available';
      const statusBadgeClass = isAvailable ? 'status-available' : 'status-booked';

      // Cari info booking aktif jika ruangan sedang Booked
      const activeBooking = !isAvailable
        ? state.bookings.find((b) => b.room_id === room.room_id)
        : null;
      const bookedUser = activeBooking
        ? state.users.find((u) => u.user_id === activeBooking.user_id)
        : null;

      const bookingNoteHtml = activeBooking
        ? `<div class="room-booking-note">
             Dipesan oleh <strong>${escapeHtml(bookedUser ? bookedUser.name : activeBooking.user_id)}</strong>
             pada ${escapeHtml(formatDateDisplay(activeBooking.date))}
           </div>`
        : '';

      const quickPickBtn = isAvailable
        ? `<button type="button" class="btn btn-soft-primary btn-sm" data-action="pick-room" data-id="${escapeHtml(room.room_id)}">
             Pilih Booking
           </button>`
        : `<span style="font-size: 0.78rem; color: var(--text-muted); font-weight: 500;">Sedang Dipakai</span>`;

      return `
        <article class="room-card">
          <div>
            <div class="room-card-top">
              <span class="id-badge">${escapeHtml(room.room_id)}</span>
              <span class="status-badge ${statusBadgeClass}">${escapeHtml(room.status)}</span>
            </div>
            <h3 class="room-name">${escapeHtml(room.room_name)}</h3>
            <div class="room-meta">
              <span class="room-meta-item">
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                  <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path>
                  <circle cx="9" cy="7" r="4"></circle>
                </svg>
                Kapasitas: <strong>${escapeHtml(room.capacity)} Orang</strong>
              </span>
            </div>
            ${bookingNoteHtml}
          </div>

          <div class="room-card-actions">
            ${quickPickBtn}
            <div class="room-admin-btns">
              <button type="button" class="btn btn-outline btn-sm" data-action="edit-room" data-id="${escapeHtml(room.room_id)}">
                Edit
              </button>
              <button type="button" class="btn btn-danger-soft btn-sm" data-action="delete-room" data-id="${escapeHtml(room.room_id)}">
                Hapus
              </button>
            </div>
          </div>
        </article>
      `;
    })
    .join('');
}

function renderBookingsTable() {
  const tbody = document.getElementById('bookingsTableBody');
  const countChip = document.getElementById('bookingsCountChip');

  countChip.textContent = `${state.bookings.length} Reservasi`;

  if (state.bookings.length === 0) {
    tbody.innerHTML = `
      <tr>
        <td colspan="6">
          <div class="empty-state">
            <p class="empty-state-title">Belum ada reservasi aktif</p>
            <p>Gunakan form Quick Booking di atas untuk memesan ruangan yang Available.</p>
          </div>
        </td>
      </tr>
    `;
    return;
  }

  tbody.innerHTML = state.bookings
    .map((booking) => {
      const user = state.users.find((u) => u.user_id === booking.user_id);
      const room = state.rooms.find((r) => r.room_id === booking.room_id);

      const userName = user ? user.name : booking.user_id;
      const userRole = user ? user.role : '-';
      const roomName = room ? room.room_name : booking.room_id;
      const roomStatus = room ? room.status : 'Booked';
      const statusClass = roomStatus === 'Available' ? 'status-available' : 'status-booked';

      return `
        <tr>
          <td><span class="id-badge">${escapeHtml(booking.booking_id)}</span></td>
          <td>
            <div class="user-cell">
              <span class="avatar-sm">${escapeHtml(getInitials(userName))}</span>
              <div>
                <div style="font-weight: 600; color: var(--text-heading);">${escapeHtml(userName)}</div>
                <div style="font-size: 0.76rem; color: var(--text-muted);">${escapeHtml(booking.user_id)} • ${escapeHtml(userRole)}</div>
              </div>
            </div>
          </td>
          <td>
            <div style="font-weight: 600; color: var(--text-heading);">${escapeHtml(roomName)}</div>
            <div style="font-size: 0.76rem; color: var(--text-muted);">${escapeHtml(booking.room_id)}</div>
          </td>
          <td>
            <div style="font-weight: 600; color: var(--text-heading);">${escapeHtml(formatDateDisplay(booking.date))}</div>
            <div style="font-size: 0.76rem; color: var(--text-muted);">${escapeHtml(booking.date)}</div>
          </td>
          <td>
            <span class="status-badge ${statusClass}">${escapeHtml(roomStatus)}</span>
          </td>
          <td>
            <button
              type="button"
              class="btn btn-danger-soft btn-sm"
              data-action="cancel-booking"
              data-id="${escapeHtml(booking.booking_id)}"
            >
              Cancel Booking
            </button>
          </td>
        </tr>
      `;
    })
    .join('');
}

function renderUsersTable() {
  const tbody = document.getElementById('usersTableBody');
  const countChip = document.getElementById('usersCountChip');

  countChip.textContent = `${state.users.length} User`;

  if (state.users.length === 0) {
    tbody.innerHTML = `
      <tr>
        <td colspan="4">
          <div class="empty-state">
            <p class="empty-state-title">Belum ada data pengguna</p>
            <p>Klik tombol "+ Tambah User" untuk mendaftarkan pengguna baru.</p>
          </div>
        </td>
      </tr>
    `;
    return;
  }

  tbody.innerHTML = state.users
    .map((user) => {
      const roleClass = `role-${String(user.role).toLowerCase()}`;
      return `
        <tr>
          <td><span class="id-badge">${escapeHtml(user.user_id)}</span></td>
          <td>
            <div class="user-cell">
              <span class="avatar-sm">${escapeHtml(getInitials(user.name))}</span>
              <span style="font-weight: 600; color: var(--text-heading);">${escapeHtml(user.name)}</span>
            </div>
          </td>
          <td>
            <span class="role-badge ${escapeHtml(roleClass)}">${escapeHtml(user.role)}</span>
          </td>
          <td>
            <div class="action-group">
              <button
                type="button"
                class="btn btn-outline btn-sm"
                data-action="edit-user"
                data-id="${escapeHtml(user.user_id)}"
              >
                Edit
              </button>
              <button
                type="button"
                class="btn btn-danger-soft btn-sm"
                data-action="delete-user"
                data-id="${escapeHtml(user.user_id)}"
              >
                Hapus
              </button>
            </div>
          </td>
        </tr>
      `;
    })
    .join('');
}

function renderAll() {
  renderStats();
  renderQuickBookingSelects();
  renderRoomsGrid();
  renderBookingsTable();
  renderUsersTable();
}

// ============================================================================
// MODAL HANDLERS & EVENT LISTENERS
// ============================================================================

function openRoomModal(room = null) {
  const modal = document.getElementById('roomModal');
  const title = document.getElementById('roomModalTitle');
  const idInput = document.getElementById('roomIdHidden');
  const nameInput = document.getElementById('roomNameInput');
  const capInput = document.getElementById('roomCapacityInput');
  const statusSelect = document.getElementById('roomStatusSelect');

  if (room) {
    title.textContent = `Edit Ruangan (${room.room_id})`;
    idInput.value = room.room_id;
    nameInput.value = room.room_name;
    capInput.value = room.capacity;
    statusSelect.value = room.status;
  } else {
    title.textContent = 'Tambah Ruangan Baru';
    idInput.value = '';
    nameInput.value = '';
    capInput.value = '';
    statusSelect.value = 'Available';
  }

  modal.classList.add('open');
  setTimeout(() => nameInput.focus(), 50);
}

function closeRoomModal() {
  document.getElementById('roomModal').classList.remove('open');
}

function openUserModal(user = null) {
  const modal = document.getElementById('userModal');
  const title = document.getElementById('userModalTitle');
  const idInput = document.getElementById('userIdHidden');
  const nameInput = document.getElementById('userNameInput');
  const roleSelect = document.getElementById('userRoleSelect');

  if (user) {
    title.textContent = `Edit User (${user.user_id})`;
    idInput.value = user.user_id;
    nameInput.value = user.name;
    roleSelect.value = user.role;
  } else {
    title.textContent = 'Tambah User Baru';
    idInput.value = '';
    nameInput.value = '';
    roleSelect.value = 'Mahasiswa';
  }

  modal.classList.add('open');
  setTimeout(() => nameInput.focus(), 50);
}

function closeUserModal() {
  document.getElementById('userModal').classList.remove('open');
}

function bindEvents() {
  // Default tanggal hari ini pada Quick Booking
  const dateInput = document.getElementById('bookingDateInput');
  if (dateInput && !dateInput.value) {
    dateInput.value = getTodayIsoDate();
  }

  // Hero Buttons
  document.getElementById('btnRecheckApi').addEventListener('click', () => {
    syncAllFromBackend(true);
  });

  document.getElementById('btnResetSeed').addEventListener('click', () => {
    resetAllSeedData();
  });

  // Quick Booking Form Submit
  document.getElementById('quickBookingForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const userId = document.getElementById('bookingUserSelect').value;
    const roomId = document.getElementById('bookingRoomSelect').value;
    const date = document.getElementById('bookingDateInput').value;

    if (!userId || !roomId || !date) {
      showToast('Mohon lengkapi User, Ruangan, dan Tanggal Reservasi.', 'error');
      return;
    }

    const ok = await createBooking({ user_id: userId, room_id: roomId, date });
    if (ok) {
      document.getElementById('bookingRoomSelect').value = '';
    }
  });

  // Search & Filter Ruangan
  document.getElementById('roomSearchInput').addEventListener('input', (e) => {
    state.roomSearchQuery = e.target.value;
    renderRoomsGrid();
  });

  document.querySelectorAll('.filter-tab').forEach((tab) => {
    tab.addEventListener('click', () => {
      document.querySelectorAll('.filter-tab').forEach((t) => t.classList.remove('active'));
      tab.classList.add('active');
      state.roomStatusFilter = tab.dataset.status || 'ALL';
      renderRoomsGrid();
    });
  });

  // Delegasi Aksi pada Rooms Grid
  document.getElementById('roomsGrid').addEventListener('click', (e) => {
    const btn = e.target.closest('button[data-action]');
    if (!btn) return;

    const action = btn.dataset.action;
    const roomId = btn.dataset.id;
    const room = state.rooms.find((r) => r.room_id === roomId);

    if (action === 'pick-room' && room) {
      const roomSelect = document.getElementById('bookingRoomSelect');
      roomSelect.value = room.room_id;
      document.getElementById('quickBookingSection').scrollIntoView({ behavior: 'smooth', block: 'center' });
      const userSelect = document.getElementById('bookingUserSelect');
      if (!userSelect.value) {
        userSelect.focus();
      }
      showToast(`Ruangan "${room.room_name}" dipilih pada form Quick Booking.`, 'info');
    } else if (action === 'edit-room' && room) {
      openRoomModal(room);
    } else if (action === 'delete-room') {
      deleteRoom(roomId);
    }
  });

  // Delegasi Aksi pada Tabel Bookings
  document.getElementById('bookingsTableBody').addEventListener('click', (e) => {
    const btn = e.target.closest('button[data-action="cancel-booking"]');
    if (!btn) return;
    cancelBooking(btn.dataset.id);
  });

  // Delegasi Aksi pada Tabel Users
  document.getElementById('usersTableBody').addEventListener('click', (e) => {
    const btn = e.target.closest('button[data-action]');
    if (!btn) return;

    const action = btn.dataset.action;
    const userId = btn.dataset.id;
    const user = state.users.find((u) => u.user_id === userId);

    if (action === 'edit-user' && user) {
      openUserModal(user);
    } else if (action === 'delete-user') {
      deleteUser(userId);
    }
  });

  // Modal Room Controls
  document.getElementById('btnOpenAddRoom').addEventListener('click', () => openRoomModal(null));
  document.getElementById('btnCloseRoomModal').addEventListener('click', closeRoomModal);
  document.getElementById('btnCancelRoomModal').addEventListener('click', closeRoomModal);

  document.getElementById('roomForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const roomId = document.getElementById('roomIdHidden').value;
    const roomName = document.getElementById('roomNameInput').value.trim();
    const capacity = Number(document.getElementById('roomCapacityInput').value);
    const status = document.getElementById('roomStatusSelect').value;

    if (!roomName || !Number.isInteger(capacity) || capacity < 1) {
      showToast('Masukkan nama ruangan dan kapasitas yang valid.', 'error');
      return;
    }

    closeRoomModal();
    if (roomId) {
      await updateRoom(roomId, { room_name: roomName, capacity, status });
    } else {
      await createRoom({ room_name: roomName, capacity, status });
    }
  });

  // Modal User Controls
  document.getElementById('btnOpenAddUser').addEventListener('click', () => openUserModal(null));
  document.getElementById('btnCloseUserModal').addEventListener('click', closeUserModal);
  document.getElementById('btnCancelUserModal').addEventListener('click', closeUserModal);

  document.getElementById('userForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const userId = document.getElementById('userIdHidden').value;
    const name = document.getElementById('userNameInput').value.trim();
    const role = document.getElementById('userRoleSelect').value;

    if (!name) {
      showToast('Nama user tidak boleh kosong.', 'error');
      return;
    }

    closeUserModal();
    if (userId) {
      await updateUser(userId, { name, role });
    } else {
      await createUser({ name, role });
    }
  });

  // Tutup modal ketika klik backdrop atau tekan Escape
  document.getElementById('roomModal').addEventListener('click', (e) => {
    if (e.target.id === 'roomModal') closeRoomModal();
  });
  document.getElementById('userModal').addEventListener('click', (e) => {
    if (e.target.id === 'userModal') closeUserModal();
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      closeRoomModal();
      closeUserModal();
    }
  });
}

// Inisialisasi aplikasi saat DOM siap
document.addEventListener('DOMContentLoaded', () => {
  bindEvents();
  syncAllFromBackend(false);
});

