// Kola SG-3 — narration, chapter map, and the numbers the plates depend on.
// Text here is exactly what the voice says; captions and cues are derived from
// it, so never edit a line without re-recording that chapter.
export const KOLA_VO: readonly string[] = [
  'Pada Mei 1970, di Semenanjung Kola, Uni Soviet mulai mengebor sebuah lubang. Bukan untuk minyak, bukan untuk air — hanya untuk tahu seberapa dalam manusia bisa masuk. Mereka berlomba ke bulan; di bawah tanah, ke arah sebaliknya. Amerika berhenti di sembilan setengah kilometer. Soviet terus.',
  'Dua puluh tahun kemudian, lubang itu jadi yang terdalam di dunia: dua belas ribu dua ratus enam puluh dua meter. Bandingkan: Everest delapan koma delapan kilometer ke atas, Palung Mariana sebelas kilometer ke bawah. Lubang ini lebih dalam dari keduanya. Tapi lebarnya hanya dua puluh tiga sentimeter.',
  'Seukuran piring makan. Kalau lubang ini selebar satu meter, panjangnya akan mencapai lima puluh tiga kilometer. Karena itu gambarnya selalu menipu: yang kita lihat seperti sumur, sebenarnya jarum yang menusuk bumi.',
  'Mata bornya bukan bor besar. Batangnya baja berongga, disambung per pipa, diputar dari menara setinggi enam puluh meter. Kerak bumi di bawah Kola tebal tiga puluh lima sampai empat puluh kilometer. Artinya dua belas kilometer itu belum sepertiga jalan menembus kerak, dan ke pusat bumi masih ada enam ribu tiga ratus tujuh puluh satu kilometer.',
  'Yang mereka temukan justru membingungkan. Air, di kedalaman yang seharusnya kering. Fosil mikroba di batuan berumur miliaran tahun. Dan suhu seratus delapan puluh derajat di dasar — hampir dua kali perkiraan.',
  'Batuan di bawah tekanan sebesar itu tidak pecah seperti batu. Ia mengalir perlahan, dan lubangnya menutup kembali. Mata bor berputar, tapi dindingnya menutup lebih cepat. Biayanya mahal, dan tidak ada yang bisa dijual. Pada 1989, dua belas ribu dua ratus enam puluh dua meter jadi titik terakhir.',
  'Tahun yang sama, sebuah majalah Finlandia menulis cerita tentang mikrofon yang merekam jeritan dari dasar lubang. Itu fiksi — penulisnya sendiri mengakuinya. Rekaman yang beredar bertahun-tahun kemudian diambil dari film horor.',
  'Hari ini Kola ditinggalkan. Mulut lubangnya ditutup dan dilas, bangunannya runtuh. Yang tersisa cuma satu pelat logam bertuliskan angka kedalaman. Dan satu pelajaran: kita sudah memetakan permukaan Mars, tapi enam ribu tiga ratus tujuh puluh satu kilometer di bawah kaki kita belum pernah dilihat siapa pun. Kalau kamu bisa menurunkan satu kamera ke dasar lubang itu, apa yang paling kamu ingin lihat? Tulis di komentar.',
];

/** chapter-local timing, measured from the mastered narration (seconds). */
export const KOLA_CHAPTERS = [
  { i: 1, start: 0.35, dur: 22.84, slug: 'menara', title: 'MEI 1970' },
  { i: 2, start: 23.47, dur: 22.02, slug: 'kedalaman', title: '12.262 METER' },
  { i: 3, start: 45.77, dur: 15.38, slug: 'lebar', title: '23 SENTIMETER' },
  { i: 4, start: 61.43, dur: 24.07, slug: 'lapisan', title: 'KERAK BUMI' },
  { i: 5, start: 85.78, dur: 14.5, slug: 'temuan', title: 'AIR DAN FOSIL' },
  { i: 6, start: 100.56, dur: 28.94, slug: 'berhenti', title: '1989' },
  { i: 7, start: 129.78, dur: 14.63, slug: 'mitos', title: 'SUMUR NERAKA' },
  { i: 8, start: 144.69, dur: 30.36, slug: 'penutup', title: 'YANG TERSISA' },
] as const;

export const KOLA_TOTAL_SEC = 175.94;
export const KOLA_FRAMES = 15835;
export const KOLA_AUDIO = 'audio/kola/master.mp3';

/** facts that must stay true on screen (docs/VIDEO-02-KOLA.md §7). */
export const KOLA_FACTS = {
  depthM: 12262,
  widthCm: 23,
  bottomTempC: 180,
  crustKm: [35, 40] as const,
  earthRadiusKm: 6371,
  everestM: 8849,
  marianaM: 10935,
  towerM: 60,
  yearStart: 1970,
  yearEnd: 1989,
};
