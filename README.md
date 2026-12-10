# EduSpace — Sistem Reservasi Ruangan Berbasis Cloud

**CAK3EAB3 Komputasi Awan dan Terdistribusi — Kelas IF-48-07**  
**Kelompok Mio | Dosen: ISB | Fakultas Informatika, Telkom University**

---

## Anggota Kelompok Mio

| Nama Lengkap | NIM | Peran |
| :--- | :--- | :--- |
| **Atha Fathi Murtadha** | `103012400397` | Cloud Architecture & Frontend |
| **Abimola Prima Poetra** | `103012400391` | System Design & PaaS Deployment |
| **M. Gavin Al-Faiz** | `103012400149` | UI/UX Wireframe & Infrastructure |
| **M. Radith Nurmansyah** | `103012400226` | Backend REST API & Testing |

---

## Penerapan Twelve-Factor App Methodology (Tugas 13 — SaaS)

Proyek **EduSpace** menerapkan tiga prinsip fondasi dari **The Twelve-Factor App** baik pada sisi **Backend** maupun **Frontend**:

### 1. Codebase (*One codebase tracked in revision control, many deploys*)
- Seluruh kode sumber aplikasi dikelola dalam satu repositori Git terpusat (`https://github.com/AthaFathiMurtadha/eduspace-kelompok-mio`) dengan pemisahan modular antara layanan `backend/` dan `frontend/`.
- Satu *codebase* yang sama mendukung berbagai lingkungan *deployment* (*Local Development* maupun *Cloud Production* di Vercel) tanpa duplikasi repositori.

### 2. Dependencies (*Explicitly declare and isolate dependencies*)
- **Backend (`backend/package.json`):** Mendeklarasikan seluruh dependensi secara eksplisit (`express`, `cors`, `dotenv`) dan mengisolasinya di dalam `backend/node_modules/` (tidak dilacak di Git melalui `.gitignore`).
- **Frontend (`frontend/package.json`):** Mendeklarasikan dependensi manajemen konfigurasi dan server pengembangan lokal secara eksplisit (`dotenv`, `serve`) beserta skrip otomatisasi `npm run config` dan `npm run dev`.

### 3. Config / Development Configuration (*Store config in the environment*)
- Konfigurasi yang bervariasi antar-lingkungan (*port*, *API base URL*, *CORS origin*, *timeout*, *storage key*, serta mode `development`/`production`) dipisahkan sepenuhnya dari logika bisnis aplikasi:
  - **Backend:** Membaca variabel lingkungan dari `backend/.env` (template tersedia pada `backend/.env.example`) melalui modul terpusat `backend/config.js` menggunakan `dotenv`.
  - **Frontend:** Membaca variabel lingkungan dari `frontend/.env` (template tersedia pada `frontend/.env.example`) melalui `frontend/scripts/generate-env.js` dan modul `frontend/config.js` sebelum dikonsumsi oleh `frontend/app.js`.
  - File `.env` lokal dikecualikan pada `.gitignore` agar konfigurasi sensitif/spesifik mesin pengembang tidak bocor ke repositori publik.

---

## Cara Menjalankan di Lingkungan Development

### A. Menjalankan Backend REST API
```bash
cd backend
cp .env.example .env
npm install
npm run dev
```

### B. Menjalankan Frontend Web App
```bash
cd frontend
cp .env.example .env
npm install
npm run dev
```
