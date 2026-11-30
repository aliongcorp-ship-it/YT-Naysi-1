# Naysi — Ingatan Visual (baca ini sebelum menyentuh `scenes/`)

Dokumen ini adalah **ingatan produksi** yang berlaku untuk setiap video Naysi.
Kalau ada aturan di sini yang bertabrakan dengan permintaan sesaat, aturan di
sini yang menang, kecuali pengguna menyebutkan pengecualian secara eksplisit.

Terakhir diperbarui: video #2 (persiapan, sebelum topik ditetapkan).

---

## 0. Cara pakai

1. Buka §5 (registri identitas). Video baru **wajib** punya baris baru dan
   **tidak boleh** memakai kombinasi palet + tipografi + bentuk yang sudah ada.
2. Isi §4 sebelum menulis kode: `scenes/script.tsx` dulu (data & cue), baru
   `scenes/<slug>.tsx` (panggung), baru `scenes/y1.tsx`, `y2.tsx`, … (lapisan).
3. Setelah selesai, perbarui §5 dengan apa yang benar-benar dipakai, supaya
   video berikutnya tidak mengulanginya.

---

## 1. Prinsip: objek, bukan efek

Video Naysi adalah **penjelasan visual**, bukan demo motion graphics.

- Setiap plat punya **satu objek utama (hero)** yang benar-benar digambar:
  globe, matahari, inti, peta, bangunan, sel, kendaraan, potongan bumi.
  Hero mengisi kira-kira 40–70% area plat dan menjadi tempat mata berhenti.
- **Satu atau dua objek pendukung** boleh ada: potongan, lapisan, skala, irisan,
  benda pembanding. Pendukung harus **bisa disebut namanya** dalam satu kata.
- Sisanya hanya keterangan: angka besar, label, satu kalimat.
- Kalau sebuah elemen tidak bisa dijelaskan dengan kalimat "ini gambar X", ia
  tidak masuk render.

## 2. Yang dilarang (sudah terbukti membuat video terasa murah)

| Dilarang | Kenapa | Gantinya |
| --- | --- | --- |
| Hujan partikel, debu, bintik, motes, noise bergerak | mengaburkan objek, terasa template | tekstur statis satu lapis (kertas/grain) |
| "Efek diagram": garis penghubung abstrak antar kotak, kisi dekoratif tanpa data | tidak menjelaskan apa pun | garis yang punya ujung, label, dan nilai |
| Garis kabur / tanpa ujung / tanpa skala | mata tidak tahu harus ke mana | garis dengan titik awal, titik akhir, satuan |
| Glow berlapis, bloom besar, lens flare | menutupi bentuk | satu sumber cahaya, satu bayangan |
| Template yang sama untuk semua video | tiap topik punya wajah sendiri | §5, identitas per video |
| Teks lebih kecil dari 26 px di kanvas 1440 | tidak terbaca di ponsel | naikkan ukuran atau hapus |
| Gradien pelangi, bayangan berlapis, emoji | bukan bahasa Naysi | warna dari palet video |

Kalau butuh "sesuatu bergerak", yang bergerak adalah **objeknya** (berputar,
membuka, memotong, naik, menyusut) — bukan partikel di sekitarnya.

## 3. Resep komposisi satu plat (1440×2560)

1. **Judul plat** (kiri atas, 1 baris, maks 4 kata) + satu baris penjelas miring.
2. **Hero** di tengah, dengan bidang henti (ruang kosong) di sekitarnya minimal
   12% lebar kanvas di tiap sisi.
3. **Angka/ukuran** besar di satu sudut (satu saja; kalau ada dua, salah satunya
   kecil).
4. **Label** menempel pada objek lewat garis pendek bersudut, bukan garis
   melengkung liar.
5. **Kaki plat**: satu kalimat kesimpulan, dan penanda bab.

## 4. Arsitektur file (wajib)

```
scenes/
  core.ts         format, matematika, token identitas (dipakai semua film)
  script.tsx      200–300 baris   data film aktif: teks, palet, plat, konstanta
  matahari-script.tsx             data film #1 (arsip, tetap bisa dirender)
  <slug>.tsx      2000–3000 baris hero + panggung + anatomi (mis. gps.tsx)
  y1.tsx …        1 lapisan = 1 bab/lapisan visual, 150–800 baris
  timing.ts       cue kata (dihasilkan tools/build_timing.py, jangan diedit tangan)
  vo.ts           manifest audio
```

Aturan:

- `script.tsx` **tidak boleh** menggambar apa pun (tanpa `<svg>`, tanpa
  `<AbsoluteFill>`). Isinya hanya data dan fungsi angka.
- `<slug>.tsx` memegang hero, kamera, dan tata letak. Kalau file ini lewat 3000
  baris, potong per bab ke `yN.tsx`; jangan menumpuk.
- `yN.tsx` hanya berisi satu lapisan visual dan tidak boleh mengimpor file
  `yM.tsx` lain (hanya `script.tsx` dan primitif bersama).
- Primitif bersama (`motion.tsx`, `texture.tsx`, `layout.tsx`) dipakai ulang,
  tapi **gaya visualnya ditentukan oleh palet & bentuk video**, bukan oleh
  primitifnya.
- Kalau dua film hidup berdampingan, keduanya terdaftar sebagai komposisi di
  `scenes/film.tsx` (`Naysi`, `Kola`) dan masing-masing punya workflow sendiri.
  Berkas data film lama diberi akhiran `-script`, bukan ditimpa.

Cek otomatis: `npm run structure` (lihat `tools/check_structure.mjs`).

## 5. Registri identitas

Setiap video punya wajah sendiri. Jangan menduplikasi baris.

| # | Video | Konsep visual | Palet | Tipografi | Bentuk khas | Gerak khas |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | 8 Menit Setelah Matahari Mati (2:54) | plat cetak editorial, cahaya sebagai tinta | hitam pekat, krem, emas tua | display sans sempit + serif miring | panel berbingkai sudut, nomor plat, garis rambut | reveal klip per panel, gate weave |
| 2 | Lubang 12 Kilometer ke Bawah Tanah (2:55,9) | gambar teknik: potongan bumi, arsir 45°, garis ukur | grafit #0B0F13, baja #243139, kabut #9FB6C2, oranye keselamatan #E4572E, kapur #E6EDF0 | Oswald 700 untuk angka & judul, IBM Plex Mono untuk label, Plus Jakarta untuk caption; tanpa serif | irisan 45°, garis ukur berpanah, penggaris kedalaman di tepi kiri, satu angka besar per plat | kamera turun (hanya ke bawah); objek masuk lewat tirai potongan, bukan fade |

Aturan registri:

- Palet minimal beda **hue utama** dengan baris lain.
- Bentuk khas harus bisa disebut: "lingkaran konsentris", "irisan 45°",
  "kisi koordinat", "pita mendatar".
- Gerak khas maksimal dua jenis; kalau semua bergerak, tidak ada yang bergerak.

## 6. Gerak

- Satu plat = satu gerak utama yang menjelaskan (objek berputar, lapisan
  terbuka, angka naik ke nilai, potongan bergeser).
- Easing baku: `easeOutCubic` untuk masuk, `easeInOutCubic` untuk antar-state.
  Tidak ada gerak bolak-balik acak, tidak ada wobble dekoratif.
- Semua kemunculan angka **diikat ke kata** pada `timing.ts` (lewat `beats.ts`),
  bukan detik tebakan.
- Kamera: dorong maksimal 4% sepanjang bab, tanpa goyang.

## 7. QA sebelum unggah

1. `npm run typecheck` dan `npm run structure` hijau.
2. Still per bab diperiksa: hero terlihat, tidak ada label bertumpuk, tidak ada
   garis menggantung.
3. Cek sinkron: tiga angka penting per video harus muncul pada kata yang
   diucapkan (selisih < 0,4 s).
4. Audio: VO harus **keras dan jelas** — take TTS dimastering lewat
   `tools/voice_chain.sh` (highpass 85 Hz, −1.5 dB @250, +3 dB @3.3 k,
   −1.5 dB @7.5 k, kompresor 3:1, koreksi −14 LUFS terukur, limiter −1.5 dBTP),
   lalu mux menormalkan campuran akhir ke −14 LUFS. Tidak ada musik di bawah
   VO pada kalimat kunci.
5. Video: 1440×2560, 90 fps, H.264, faststart.

## 8. Operasional

- Semua karya hidup di repo ini. Commit adalah satu-satunya cara menyimpan.
- **Jangan** menjalankan dev server / `localhost` / preview web. Verifikasi
  hanya lewat CI dan still hasil render.
- Jangan menaruh aset besar di repo di luar `public/` yang sudah ada.
- Satu video = satu topik = satu identitas. Menyalin folder video lama lalu
  mengganti teks adalah pelanggaran aturan #2.

## 9. Catatan dari film #2 (Kola, 2026-11-30)

Yang terbukti bekerja:

- **Satu objek per plat** dengan skala jujur mengalahkan diagram: manusia
  1,7 m di tepi celah 23 cm lebih cepat dipahami daripada balok ukur 1 m.
- Caption **wajib HTML (flexbox)**, bukan `<text>` di SVG. Perkiraan lebar
  huruf selalu salah dan kata akan bertumpuk.
- Penggaris/label skala harus punya skala sendiri per plat: penggaris 0–12.262 m
  di sebelah menara 60 m membuat menara terbaca 12 km.
- Angka besar baseline 1880, pita caption 404 px dari bawah — tidak bertabrakan.

Yang tidak boleh diulang:

- `ffmpeg -ss` sebelum `-i` pada mp4 hasil concat: hasil still meleset antar
  keyframe. Pakai `select='eq(n\,FRAME)'` dengan nomor frame.
- Commit status API (`statuses/{sha}`) ditolak 403 di Actions untuk sebagian
  workflow; jangan dipakai sebagai kanal kirim. Aset Release juga tidak
  terjangkau sandbox (host lain). Kanal yang stabil: **git blob + satu tree**,
  nomor tree ditulis di catatan rilis `kola-<sha>`.
- Menulis klaim angka yang tidak ada di naskah (mis. "celah 17 cm di 11.600 m")
  — ganti dengan label keadaan ("mulai menyempit", "bor terjepit").
