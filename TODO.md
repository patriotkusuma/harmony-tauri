# Harmony Tauri - TODO List

Berikut adalah daftar fitur atau modul yang dikerjakan / telah diselesaikan pada aplikasi desktop:

## Fitur Selesai (Completed Features)
- [x] **Pengaturan Notifikasi (Notification Settings)**
  - Status: Sudah diimplementasikan di `src/views/pages/NotificationSetting.jsx` dan di-route secara inline di `src/layouts/Admin.jsx` (`/notification-setting` dengan prop `selectedOutlet`). Catatan: `src/routes.jsx` tetap menggunakan `component: null` sebagai metadata sidebar karena rendering ditangani inline oleh `Admin.jsx`.
  - Deskripsi: Fitur untuk mengatur preferensi notifikasi sistem (umum, pengingat, template pesan, dan pengumuman global).

*(Daftar ini akan terus diperbarui seiring dengan berjalannya proses pengembangan proyek).*
