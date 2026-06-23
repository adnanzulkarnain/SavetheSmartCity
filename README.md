# Save the Smart City (Malang Cybersecurity HUD Edition)

**Save the Smart City** adalah game simulator interaktif berbasis web desktop bertema *cybersecurity* dan rekayasa perangkat lunak (*software engineering*) dengan latar Kota Malang, Jawa Timur. Game ini dirancang untuk melatih kemampuan berpikir logis, analisis sandi, dan debugging kode program melalui antarmuka bergaya komando siber (*Cyber Command Center HUD*).

---

## 🎮 Fitur Utama Game

### 1. Peran: Cyber Security Analyst
Pemain bertugas menyelidiki serangan siber pada infrastruktur kota melalui tiga misi pemulihan:
* **Misi 1: Caesar Cipher (Traffic Control)** — Memindai QR Code statik/offline yang dienkripsi secara dinamis dan memecahkan geseran alfabet untuk menemukan warna lampu lalu lintas yang benar.
* **Misi 2: Base64 Payload (Parking System)** — Mendekode log token otentikasi database parkir mal yang terenkripsi dalam format Base64.
* **Misi 3: CCTV Monitoring (Hidden Key)** — Mengatur filter kontras, eksposur, dan perbesaran kamera CCTV Jl. Ijen untuk membaca kunci pemulihan yang disembunyikan hacker di papan menara jam.

### 2. Peran: Software Engineer
Pemain bertugas memperbaiki kesalahan logika program (*bug*) pada sistem IoT kota menggunakan editor kode interaktif terintegrasi:
* **Misi 1: Lampu Lalu Lintas (Logical Bug)** — Memperbaiki kesalahan logika percabangan di mana sistem menyuruh mobil berhenti (`STOP`) ketika lampu berwarna hijau/aktif.
* **Misi 2: Sensor Parkir (Arithmetic Operator Bug)** — Memperbaiki operator aritmatika yang salah menjumlahkan mobil masuk ke kuota slot kosong.
* **Misi 3: Sensor Kualitas Udara (Comparison Conditional Bug)** — Memperbaiki operator pembanding agar sirene polusi udara Malang (`ALERT`) aktif ketika nilai AQI melebihi ambang batas bahaya.

### 3. Fitur Tambahan & Desain Premium
* **Aesthetic Cyber HUD**: Dilengkapi dengan efek garis pemindai layar tabung (*CRT Scanline*), bingkai sudut taktis (*L-Brackets*), warna hijau neon menyala, dan filter visual *night-vision (FLIR)*.
* **Dynamic Randomization Engine**: Kunci pemulihan, warna lampu lalu lintas, nilai AQI, batas polusi, kapasitas parkir, dan jumlah kendaraan akan diacak secara dinamis setiap kali permainan baru dimulai atau di-*restart*.
* **Web Audio API Synth**: Efek suara sirene, ketukan klik tombol, sukses pemulihan, dan kegagalan dibuat langsung secara prosedural tanpa file audio eksternal.
* **Peta Malang & Aset CCTV Realistis**: Latar belakang CCTV berkualitas tinggi menggunakan foto asli landmark Malang (Balai Kota, Alun-Alun, Jl. Ijen, dan Arjosari) beserta peta siber interaktif Kota Malang.
* **Sistem Leaderboard**: Menyimpan skor dan nama tim/sekolah secara lokal menggunakan `localStorage` browser.

---

## 🛠️ Struktur Berkas Proyek

* `index.html` — Struktur layout antarmuka game, editor IDE, konsol pengujian, dan modul alert kustom.
* `style.css` — Pengaturan gaya CSS bertema gelap siber (*dark mode cyber HUD*), animasi radiasi scanline, dan iOS modal controller.
* `app.js` — Mesin game utama yang menangani animasi canvas simulasi, pengacakan kunci siber, decoding caesar/base64, dan fungsi evaluasi kode programmer.
* `leaderboard.js` — Manajemen skor lokal, pengurutan peringkat tim, dan rendering tabel papan peringkat.
* `qrcode.min.js` — Pustaka QR code luring/lokal untuk menggambar kode QR tanpa koneksi internet.
* `assets/` — Folder penyimpanan aset gambar peta Malang dan CCTV Balaikota, Alun-Alun, Jl. Ijen, serta Arjosari.

---

## 🚀 Cara Menjalankan Game

Game ini dibuat murni menggunakan teknologi web frontend standar (HTML5, CSS3, dan Vanilla Javascript) tanpa framework tambahan. 

### Opsi 1: Jalankan secara langsung (Offline)
Anda dapat langsung membuka berkas `index.html` dengan klik dua kali (*double click*) di komputer Anda untuk memainkannya.

### Opsi 2: Menggunakan Local Web Server (Direkomendasikan)
Untuk performa optimal dan menghindari batasan keamanan browser (*CORS getImageData*) saat memanipulasi filter CCTV di server lokal, jalankan web server mini di folder proyek Anda:

#### Menggunakan Python:
```bash
python3 -m http.server 8000
```
Lalu buka browser Anda dan akses alamat: [http://localhost:8000](http://localhost:8000)

#### Menggunakan Node.js (via http-server):
```bash
npx http-server -p 8000
```
Lalu buka browser Anda dan akses alamat: [http://localhost:8000](http://localhost:8000)

---

## ⚡ Teknologi yang Digunakan
* **Core**: HTML5 Semantic Elements, JavaScript (ES6)
* **Styling**: Vanilla CSS3 Custom Variables, Keyframe Animations
* **Graphics**: HTML5 2D Canvas API (untuk simulasi interaktif)
* **Audio**: Web Audio API (Audio Oscillator Synthesizer)
* **Data Storage**: LocalStorage API (untuk database leaderboard)
