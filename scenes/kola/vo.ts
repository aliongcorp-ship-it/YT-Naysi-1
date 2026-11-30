// Kola SG-3 — narration, chapter map, and the numbers the plates depend on.
// Text here is exactly what the voice says; captions and cues are derived from
// it, so never edit a line without re-recording that chapter.
//
// Voice: voice-10 (id-ID). Chosen by acoustic fingerprint against the reference
// video (F0 HPS 158 Hz vs 171 Hz on the reference; voice-09 sat at 122–130 Hz).
// Pace: 2,97 syllables/s of speech — deliberately slower than the reference's
// 4,88, because the brief asks for a normal, unhurried read.
export const KOLA_VO: readonly string[] = [
  'Mei 1970, Semenanjung Kola, Uni Soviet. Mereka mengebor lubang yang tidak masuk akal. Bukan untuk minyak, bukan untuk air, bukan untuk tambang. Tujuannya satu: menembus kerak bumi sampai batas dengan lapisan di bawahnya, yang disebut Mohorovičić. Amerika berlomba ke bulan; Soviet memilih arah sebaliknya.',
  'Sembilan belas tahun kemudian, lubang itu mencapai dua belas ribu dua ratus enam puluh dua meter. Bandingkan: Everest delapan koma delapan kilometer ke atas, Palung Mariana sebelas kilometer ke bawah. Lubang ini melewati keduanya. Lebarnya hanya dua puluh tiga sentimeter.',
  'Kenapa harus sempit? Karena yang turun hanya mata bor, pipa, dan lumpur. Setiap sentimeter tambahan berarti batuan yang harus diangkat, dan biaya yang naik. Kalau lubang ini selebar satu meter, panjangnya mencapai lima puluh tiga kilometer. Yang menentukan bukan lebar, tapi kedalaman.',
  'Alatnya sederhana. Menara setinggi enam puluh meter. Rangkaian pipa baja berongga yang disambung per sembilan meter. Lumpur bor yang memutar mata bor sambil mengangkat serpihan ke atas. Kerak di bawah Kola tebal tiga puluh lima sampai empat puluh kilometer, jadi dua belas kilometer belum sepertiga jalan.',
  'Yang keluar dari lubang itu mengubah buku teks. Air, di batuan yang seharusnya kering dan rapat. Jejak mikroba di batuan berumur miliaran tahun. Dan suhu seratus delapan puluh derajat Celsius, hampir dua kali perkiraan. Panas bumi ternyata naik lebih cepat daripada yang dihitung.',
  'Pada tekanan sebesar itu, batuan tidak pecah seperti kaca. Ia mengalir lambat, dan dinding lubang menutup kembali. Mata bor berputar, tapi lubangnya menyempit lebih cepat. Tambah panas, tambah biaya, dan tidak ada yang bisa dijual. Pengeboran berhenti di angka itu.',
  'Tahun 1989, sebuah majalah Finlandia menulis cerita fiksi: mikrofon menangkap jeritan dari dasar lubang. Penulisnya sendiri mengaku itu karangan. Rekaman yang beredar di internet diambil dari film horor. Tidak pernah ada rekaman suara dari Kola.',
  'Hari ini situsnya terbengkalai: mulut lubang dilas, gedungnya runtuh, hanya satu pelat logam yang tersisa. Rencananya lima belas kilometer. Berhenti di dua belas ribu dua ratus enam puluh dua meter, kurang dua koma tujuh kilometer dari target. Lapisan Moho sendiri masih dua puluh tiga kilometer di bawahnya. Yang diajarkan lubang ini justru besar: kerak bumi basah, hidup, dan lebih panas dari dugaan.',
];

/** chapter-local timing, measured from the mastered narration (seconds). */
export const KOLA_CHAPTERS = [
  { i: 1, start: 0.35, dur: 25.641, slug: 'menara', title: 'MEI 1970' },
  { i: 2, start: 26.272, dur: 19.294, slug: 'kedalaman', title: '12.262 METER' },
  { i: 3, start: 45.846, dur: 20.125, slug: 'lebar', title: '23 SENTIMETER' },
  { i: 4, start: 66.251, dur: 18.942, slug: 'lapisan', title: 'ANATOMI BOR' },
  { i: 5, start: 85.474, dur: 20.378, slug: 'temuan', title: 'AIR DAN FOSIL' },
  { i: 6, start: 106.133, dur: 18.999, slug: 'berhenti', title: '1992' },
  { i: 7, start: 125.412, dur: 17.823, slug: 'mitos', title: 'SUMUR NERAKA' },
  { i: 8, start: 143.515, dur: 27.687, slug: 'penutup', title: 'YANG TERSISA' },
] as const;

export const KOLA_TOTAL_SEC = 172.103;
export const KOLA_FRAMES = 15489;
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
  /** what the crew planned to reach, in metres */
  plannedDepthM: 15000,
  /** 15.000 − 12.262: the gap between the plan and the hole */
  shortfallM: 2738,
  /** 35 km crust − 12,262 km hole: how far the Moho still is */
  mohoKm: 23,
} as const;
