# PRD – ASC (ATI Sport Club) Event Attendance Web App
## 1) Ringkasan & Tujuan
**Tujuan:** Membangun aplikasi web untuk pendataan kehadiran (attendance) peserta dan panitia pada event ASC (ATI Sport Club), mencakup pra‑event, saat event, dan pasca‑event. Fokus awal adalah **registrasi, tiket/QR, check‑in/out cepat & akurat, anti‑fraud, laporan real‑time**, dan **dukungan offline** untuk petugas gate.
**Value utama:**
* Check‑in < 2 detik/scan (offline cache), antrian minim.
* Data kehadiran real‑time per cabang olahraga/sesi.
* Anti‑duplikasi (screenshot/forward QR) & audit log.
* Ekspor laporan instan (CSV/Sheets) untuk dokumentasi & HR.
## 2) Ruang Lingkup
**In-scope Fase 1 (MVP):**
* Manajemen event tunggal (ASC) + siap multi-event di masa depan.
* Registrasi peserta (manual impor CSV & formulir web).
* Tiket digital ber-QR (static untuk badge, dynamic untuk mobile app/web).
* Check‑in/out di gate &/atau per sesi (cabang olahraga).
* Mode Kiosk/Scanner (camera web/HP) + offline-first (PWA).
* Anti-fraud dasar (rate limit, one‑scan‑per‑gate‑window, device binding petugas).
* Dashboard kehadiran & laporan (total hadir, per divisi/tim/cabang).
* Role based access control (Admin, Petugas Gate, Viewer).
**Out-of-scope Fase 1 (bisa Fase 2):**
* Pembayaran tiket.
* Integrasi HRIS penuh; hanya ekspor CSV/Google Sheets.
* Face recognition, NFC / eKTP.
* Multi‑tenancy (diarahkan, namun nonaktif di MVP).
## 3) Stakeholders & Peran
* **Event Owner (ASC Committee):** definisi jadwal, cabang olahraga, venue.
* **Admin:** kelola data event, peserta, sesi, petugas, perangkat, laporan.
* **Petugas Gate/Marshal:** operasi check‑in/out via perangkat (HP/Tablet/Laptop).
* **Peserta:** menerima tiket, hadir & dipindai, cek status.
* **Pimpinan/HR:** konsumsi laporan kehadiran.
## 4) Persona Utama
* **Rina (Admin):** ingin setup cepat, import peserta massal, pantau hadir real‑time.
* **Dodi (Petugas):** butuh scanning cepat stabil walau internet tidak bagus.
* **Andi (Peserta):** ingin tiket mudah diakses (email/WA), antri singkat.
* **Sari (Manajer HR):** butuh rekap kehadiran rapi untuk dokumentasi internal.
## 5) Use Cases Kunci
1. **Admin buat event & sesi:** tambah venue, tanggal, cabang olahraga, time‑slot.
2. **Import peserta massal:** CSV (nama, divisi, tim, email/nomor, kategori, cabang).
3. **Distribusi tiket:** kirim link tiket (email/WA), cetak badge QR opsional.
4. **Petugas check‑in gate:** scan QR, validasi status, tampilkan nama/foto.
5. **Check‑in per sesi:** sesi cabang olahraga (mis. futsal 09:00–11:00).
6. **Re-entry:** atur kebijakan (boleh/tidak), window waktu, dan log audit.
7. **Manual override:** tandai hadir tanpa QR (nama/ID), dengan alasan & jejak audit.
8. **Laporan real‑time:** total hadir, per sesi, per divisi/tim, hadir vs terdaftar.
9. **Ekspor data:** CSV/Google Sheets.
## 6) Alur Operasional
**Pra‑event:**
1. Admin membuat event → menambahkan venue & gate → membuat cabang/sesi → mengimpor peserta → assign peserta ke cabang/sesi → generate tiket & distribusi.
**Saat event:**
2\) Petugas login → pilih event & gate/sesi → aktifkan mode scanner → scan QR → sistem validasi (online/offline) → tampilkan hasil (OK, sudah scan, expired, tidak terdaftar) → tulis log.
**Pasca‑event:**
3\) Admin buka dashboard → lihat statistik & anomali → ekspor laporan.
## 7) Kebijakan Attendance & Anti‑Fraud
* **Jenis QR:**
* **Static QR (badge cetak)** berisi `ticket_id` (mudah dipindai tanpa ponsel).
* **Dynamic QR (mobile web/PWA)**: token **rotasi tiap ±30–60 detik** (TOTP-like), mencegah screenshot reuse. Payload: `ticket_id + nonce + exp + signature`.
* **Window validasi scan:** ntar event/sesi window (mis. ±30 menit sebelum sampai selesai).
* **Satu pemindaian per sesi/gate:** duplicate scan ditolak kecuali re-entry diizinkan.
* **Device binding:** perangkat petugas terdaftar (ID + nama) untuk audit.
* **Rate limiting & cooldown:** mencegah brute force.
* **Geofencing (opsional F2):** radius venue untuk validasi lokasi perangkat.
## 8) Fitur Fungsional Detail
### 8.1 Manajemen Event & Jadwal
* Buat/edit event: nama, deskripsi, tanggal, lokasi, logo.
* Venue & Gate: area masuk/keluar, kapasitas.
* Cabang/Sesi: nama, tanggal/waktu, lokasi, kapasitas per sesi.
### 8.2 Peserta & Tiket
* Import CSV + validasi (duplicate email/phone, kolom wajib).
* Form pendaftaran web (opsional, F1 jika diperlukan).
* Kategori: Peserta, Official, Panitia, Tamu.
* Tiket: status (issued, revoked), kanal pengiriman (email/WA), QR static/dynamic.
* Badge template (nama, divisi/tim, QR static) untuk cetak massal (PDF).
### 8.3 Check‑in/Out
* Mode **Gate** (masuk venue) & **Session** (per cabang/waktu).
* Kamera web atau input manual (search by nama/ID) + scan dari galeri (fallback).
* Indikator visual & audio (OK/Warning/Error) + warna status.
* Offline-first PWA: cache daftar tiket & sesi terbaru, queue sinkronisasi.
* Manual override dengan alasan & PIN supervisor.
### 8.4 Dashboard & Laporan
* Ringkasan: total terdaftar, hadir, no‑show; grafik per waktu.
* Tabel per divisi/tim/cabang; filter & pencarian cepat.
* Deteksi anomali (multi-scan, scan di luar window, override manual).
* Ekspor CSV & Google Sheets (opsional Drive API) + share link read-only.
### 8.5 Notifikasi (Opsional F1)
* Email: distribusi tiket, reminder H‑1 & H‑0.
* WhatsApp Business API (atau provider lokal): kirim link tiket (opsional).
* Push/PWA (opsional F2): pengumuman jadwal & gate.
## 9) Non‑Functional Requirements (NFR)
* **Kinerja:** scan → respon < 500 ms offline, < 1.2 s online; dashboard < 2 s.
* **Reliabilitas:** offline persistence; retry & idempoten saat sinkronisasi.
* **Keamanan:** JWT/OAuth2, HTTPS, signed QR, RBAC, enkripsi at-rest.
* **Audit:** semua scan/override dilog dengan (waktu, device, petugas, lokasi).
* **Skalabilitas:** 5–10 scanner simultan; >3.000 peserta/hari.
* **Ketersediaan:** target uptime 99.9% saat hari-H.
## 10) Peran & Izin (RBAC)
* **Admin:** CRUD event, peserta, sesi, petugas, perangkat; lihat semua laporan; ekspor; override aturan.
* **Petugas:** scan check‑in/out untuk gate/sesi yang ditugaskan; lihat daftar lokal.
* **Viewer (Manajemen/HR):** baca dashboard & unduh laporan.
## 11) Arsitektur & Tech Stack (Saran)
* **Frontend:** Next.js (App Router), React, Tailwind, PWA, Kamera via `MediaDevices.getUserMedia` + `@zxing/library` / `jsQR`.
* **Backend:** Next.js API Routes/tRPC.
* **DB:** PostgreSQL + Prisma ORM.
* **Auth:** NextAuth (Email OTP/Google SSO) + RBAC.
* **Cache/Queue:** IndexedDB (offline), optional Redis (rate limit, session).
* **File/Export:** PDF (badge) via server (e.g., `@react-pdf/renderer`/Puppeteer), CSV.
* **Infra:** Vercel untuk FE/BE, Postgres (Neon/Supabase/RDS), CDN.
## 12) Model Data (Skema Ringkas – Prisma)
> Catatan: minimal untuk MVP; bisa dikembangkan.
```prisma
model User {
id String @id @default(cuid())
email String @unique
name String?
role Role @default(VIEWER)
createdAt DateTime @default(now())
// relasi
staff Staff?
}
enum Role { ADMIN STAFF VIEWER }
model Event {
id String @id @default(cuid())
code String @unique // e.g. "ASC2025"
name String
startsAt DateTime
endsAt DateTime
venue String?
createdAt DateTime @default(now())
sessions Session[]
tickets Ticket[]
}
model Session { // cabang/waktu
id String @id @default(cuid())
eventId String
name String // Futsal, Badminton, dll.
startsAt DateTime
endsAt DateTime
location String?
capacity Int?
event Event @relation(fields: [eventId], references: [id])
scans Scan[]
}
model Participant {
id String @id @default(cuid())
fullName String
email String?
phone String?
division String? // departemen/divisi
team String? // tim olahraga
category String? // Peserta/Official/Panitia/Tamu
photoUrl String?
tickets Ticket[]
}
model Ticket {
id String @id @default(cuid())
eventId String
participantId String
code String @unique // untuk QR static
status TicketStatus @default(ISSUED)
dynamicKey String? // untuk QR dynamic (rotating secret)
event Event @relation(fields: [eventId], references: [id])
participant Participant @relation(fields: [participantId], references: [id])
scans Scan[]
}
enum TicketStatus { ISSUED REVOKED }
model Device { // perangkat petugas
id String @id @default(cuid())
name String
assignedTo String? // userId petugas
active Boolean @default(true)
createdAt DateTime @default(now())
}
model Staff { // petugas event
id String @id @default(cuid())
userId String @unique
events Event[] @relation("StaffEvents")
user User @relation(fields: [userId], references: [id])
}
model Scan { // log scan gate/sesi
id String @id @default(cuid())
ticketId String
sessionId String? // null = gate-level scan (venue)
type ScanType @default(CHECKIN)
source ScanSource @default(QR)
deviceId String?
staffUserId String?
ts DateTime @default(now())
valid Boolean @default(true)
reason String? // duplicate/out-of-window/manual-override
ticket Ticket @relation(fields: [ticketId], references: [id])
session Session? @relation(fields: [sessionId], references: [id])
}
enum ScanType { CHECKIN CHECKOUT }
enum ScanSource { QR MANUAL }
```
## 13) API (Contoh Kontrak – REST)
* `POST /api/events` – buat event.
* `POST /api/events/{id}/sessions` – tambah sesi.
* `POST /api/events/{id}/participants/import` – impor CSV.
* `POST /api/events/{id}/tickets/issue` – generate tiket.
* `GET /api/tickets/{code}` – detail tiket (untuk render QR dynamic).
* `POST /api/scan` – kirim hasil scan `{ticket, sessionId?, type, deviceId}`.
* `GET /api/reports/attendance?eventId=...` – ringkasan & detail.
**Validasi Scan (server):**
1. Periksa tiket & status → 404/410 jika tidak valid.
2. Cek window waktu gate/sesi → tolak jika di luar window.
3. Cek duplikasi (sudah check‑in) → jika re‑entry tidak diizinkan, tolak.
4. Tulis log (idempoten berdasarkan `(ticketId, sessionId, type, tsBucket)`).
## 14) UX Garis Besar
* **Login** (Admin, Petugas, Viewer).
* **Dashboard Event**: KPI hadir/terdaftar, heatmap waktu, tabel filterable.
* **Manajemen Peserta**: tabel, impor CSV, status tiket, cetak badge.
* **Scanner**: fullscreen, preview kamera, tombol manual, indikator hasil besar.
* **Laporan**: filter (divisi, tim, sesi), unduh CSV/Sheets.
## 15) Acceptance Criteria (Contoh)
* **Scan sukses (online):**
* Given tiket valid dalam window, when dipindai, then respon ≤ 1.2s, status **Hadir** tersimpan & tampil hijau.
* **Duplikasi scan:**
* Given tiket sudah check‑in sesi X, when discan lagi untuk sesi X, then ditolak dengan pesan **Sudah check‑in** & log dicatat.
* **Offline mode:**
* Given perangkat kehilangan internet, when scan tiket yang ada di cache, then validasi lokal berjalan, antrian sinkron dibuat.
* **Ekspor:**
* When admin klik ekspor CSV, then file berisi semua kolom kunci & timestamp UTC.
## 16) Rencana Uji
* Uji beban scan (500–1000 scan/10 menit) pada 5 perangkat simultan.
* Uji offline (mode pesawat) → 30 scan → reconnect → verifikasi sinkron.
* Uji anomali (QR expired, duplikat, re‑entry off/on).
* Uji impor CSV (kolom hilang/duplikat).
## 17) Rencana Implementasi Fase
**Fase 1 (2–3 minggu efektif):**
1. Skema DB & Auth + RBAC.
2. Event, Session, Participant, Ticket CRUD + impor CSV.
3. Generator tiket + QR (static + dynamic token endpoint).
4. Scanner UI (PWA), validasi scan, offline queue.
5. Dashboard ringkas & ekspor CSV.
**Fase 2:**
* Google Sheets sync, WA Business API, geofencing, re-entry rules per gate, grafik lanjutan.
## 18) Risiko & Mitigasi
* **Jaringan buruk:** PWA offline + cache tiket + sinkron antrian.
* **Kamera bermasalah:** input manual + upload gambar QR (fallback) + cetak badge.
* **Kecurangan (QR dibagikan):** dynamic QR + signature + window pendek + audit.
* **Human error saat impor:** validasi CSV & preview sebelum commit.
## 19) Privasi & Keamanan
* Data minimal (nama, divisi, kontak opsional), retensi ≤ 12 bulan (kebijakan ASC).
* Hak akses granular; audit untuk semua tindakan kritis.
* Enkripsi at-rest (DB) & in-transit (TLS), rotasi secret kunci QR.