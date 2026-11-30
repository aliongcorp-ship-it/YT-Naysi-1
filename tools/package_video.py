#!/usr/bin/env python3
"""package_video — susun paket YouTube dari data film, bukan diketik ulang.

Sumber: scenes/kola/vo.ts (judul bab + waktu mulai terukur).
Keluaran: out/Paket YouTube - <judul>.txt

    python3 tools/package_video.py
"""
import os
import re

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
VO = os.path.join(ROOT, "scenes/kola/vo.ts")

TITLE = "Lubang 12 Kilometer ke Bawah Tanah, Tempat yang Tidak Bisa Dikunjungi"

# nama bab untuk daftar waktu; urutannya sama dengan KOLA_CHAPTERS
NAMES = [
    "Mei 1970: menara bor di tundra Kola",
    "12.262 meter: lebih dalam dari dasar laut mana pun",
    "23 sentimeter: kenapa tidak ada yang bisa turun",
    "Kerak bumi: 12 kilometer belum sepertiga jalan",
    "Air, fosil mikroba, dan 180 °C di dasar lubang",
    "1989: batuan yang mengalir menutup lubangnya sendiri",
    "Sumur neraka: cerita 1989 yang tidak pernah terjadi",
    "Yang tersisa: satu pelat logam bertuliskan 12 262",
]

BODY = """Di Semenanjung Kola, Rusia, ada lubang sedalam 12.262 meter. Bukan tambang, bukan gua — ini lubang bor yang dikerjakan Uni Soviet selama 22 tahun. Lubang terdalam yang pernah dibuat manusia.

Yang membuatnya aneh bukan cuma angkanya. Diameter lubangnya hanya 23 sentimeter — kira-kira selebar piring makan. Jadi kalau kamu berdiri di atasnya, kamu menatap sumur vertikal sepanjang 12 kilometer, lebih dalam daripada Everest tinggi, lebih dalam daripada Palung Mariana.

Masalahnya bukan suhu saja. Di kedalaman itu, batuan berperilaku seperti plastik. Dinding lubang menutup sendiri lebih cepat daripada mata bor menggali. Dan lubang itu punya lantai: bukan batu, tapi ruang kosong — dasar lubang yang memanjang ke samping, karena bor yang sudah tumpul berbelok di kedalaman terakhir.

Yang paling sering dibicarakan justru yang tidak pernah terjadi. Cerita "sumur ke neraka" — rekaman suara jeritan dari dalam bumi — dimulai dari artikel fiksi sebuah majalah Finlandia pada 1989, lalu tersebar sebagai "rekaman asli". Sampai hari ini tidak ada rekaman suara dari lubang itu. Yang ada hanya pelat logam bertuliskan 12 262.

Kalau kamu bisa menurunkan satu kamera ke dasar lubang itu, apa yang paling ingin kamu lihat?

Sumber: laporan pengeboran Kola SG-3 (1970–1992); Nature, "The Kola superdeep drill hole" (1989); USGS untuk ketebalan kerak benua; NOAA untuk kedalaman Palung Mariana (10.935 m).

Naysi — penjelasan singkat soal sains, sejarah, dan angka di baliknya.
Kerja sama: elths.i09@gmail.com"""

HASHTAGS = "#Shorts #Geologi #Sains #FaktaUnik #Bumi"

TAGS = (
    "lubang kola, kola superdeep, lubang terdalam di dunia, 12262 meter, sumur neraka, "
    "well to hell, pengeboran soviet, uni soviet, geologi, kerak bumi, palung mariana, "
    "everest, fakta bumi, sains populer, fakta unik dunia, edukasi, ilmu pengetahuan, "
    "sejarah soviet, naysi, shorts indonesia"
)


def chapters() -> list[tuple[float, str]]:
    src = open(VO, encoding="utf-8").read()
    starts = [float(a) for a in re.findall(r"start: ([0-9.]+), dur:", src)]
    return list(zip(starts, NAMES))


def mmss(sec: float) -> str:
    total = int(round(sec))
    return f"{total // 60}:{total % 60:02d}"


def main() -> None:
    out_dir = os.path.join(ROOT, "out")
    os.makedirs(out_dir, exist_ok=True)
    ch = "\n".join(f"{mmss(a)} {name}" for a, name in chapters())
    text = (
        f"Judul:\n{TITLE}\n\n"
        f"Deskripsi:\n{BODY}\n\n{BAB_HEADER}\n{ch}\n\n"
        f"Hashtag:\n{HASHTAGS}\n\n"
        f"Tag:\n{TAGS}\n"
    )
    path = os.path.join(out_dir, f"Paket YouTube - {TITLE}.txt")
    open(path, "w", encoding="utf-8").write(text)
    print("paket:", path, os.path.getsize(path), "bytes")


BAB_HEADER = "Bab:"

if __name__ == "__main__":
    main()
