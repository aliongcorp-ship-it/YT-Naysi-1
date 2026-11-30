#!/usr/bin/env bash
# voice_chain — rantai mastering VO Naysi: "keras dan jelas".
#
#   tools/voice_chain.sh in.wav out.mp3
#
# Masukan : take TTS tanpa kompresi (wav/mp3, mono).
# Keluaran: mp3 192 kbps 48 kHz mono, -14 LUFS terukur, true peak <= -1.5 dBFS.
#
# Alasan tiap langkah (docs/VISUAL-MEMORY.md §7):
#   highpass 85 Hz     buang gemuruh, sisakan badan suara pria
#   eq 250 -1.5 dB     kurangi "kardus" di nada rendah-tengah
#   eq 3300 +3 dB      kejelasan konsonan (paling menentukan "jelas")
#   eq 7500 -1.5 dB    jinakkan "s" tanpa membuat tumpul
#   acompressor 3:1    ratakan jarak kata supaya tidak ada kata yang tenggelam
#   loudnorm (ukur)    dapatkan LUFS masukan, lalu koreksi dengan volume tepat
#   alimiter 0.72      jaga true peak < -1.5 dBFS termasuk overshoot mp3
#
# Catatan: loudnorm satu-pass tidak pernah tepat pada klip pendek (selalu
# meleset 1-2 LU), jadi di sini loudness diukur dulu lalu dikoreksi angka.
set -euo pipefail
IN="${1:?masukan wav/mp3}"
OUT="${2:?keluaran mp3}"
FF="${FFMPEG:-ffmpeg}"
TARGET=-14.0

PRE="highpass=f=85,equalizer=f=250:t=q:w=1.0:g=-1.5,equalizer=f=3300:t=q:w=1.2:g=3,equalizer=f=7500:t=q:w=2.0:g=-1.5,acompressor=threshold=-18dB:ratio=3:attack=8:release=120:makeup=2"
# 0,72 (-2,9 dBFS) memberi ruang untuk overshoot encoder mp3;
# dengan 0,78 peak sempat keluar di +0,5 dBFS pada take yang lebih keras.
LIMIT="alimiter=limit=0.72:attack=1:release=40:level=false"

measure() {
  "$FF" -hide_banner -nostats -i "$1" -af ebur128=peak=true -f null - 2>&1 |
    sed -n 's/.*I: *\(-\{0,1\}[0-9.]*\) LUFS.*/\1/p' | tail -n 1
}

gain="$("$FF" -hide_banner -nostats -i "$IN" -af "$PRE,loudnorm=I=$TARGET:TP=-1.5:LRA=9:print_format=json" -f null - 2>&1 |
  sed -n 's/.*"input_i" : "\([^"]*\)".*/\1/p' | tail -n 1)"

if [ -z "$gain" ]; then
  echo "voice_chain: gagal mengukur, pakai normalisasi satu pass" >&2
  "$FF" -y -v error -i "$IN" -af "$PRE,loudnorm=I=$TARGET:TP=-1.5:LRA=9,$LIMIT" \
    -c:a libmp3lame -b:a 192k -ar 48000 -ac 1 "$OUT"
  exit 0
fi

delta=$(python3 - "$TARGET" "$gain" <<'PY'
import sys
print(round(float(sys.argv[1]) - float(sys.argv[2]), 2))
PY
)

# iterasi maksimal dua kali supaya level benar-benar di -14 LUFS
for i in 1 2; do
  "$FF" -y -v error -i "$IN" -af "$PRE,volume=${delta}dB,$LIMIT" \
    -c:a libmp3lame -b:a 192k -ar 48000 -ac 1 "$OUT"
  got="$(measure "$OUT")"
  [ -z "$got" ] && break
  delta=$(python3 - "$TARGET" "$got" "$delta" <<'PY'
import sys
t, g, d = float(sys.argv[1]), float(sys.argv[2]), float(sys.argv[3])
n = d + (t - g)
print(round(max(-12.0, min(24.0, n)), 2))
PY
)
  ok=$(python3 - "$TARGET" "$got" <<'PY'
import sys
print(1 if abs(float(sys.argv[1]) - float(sys.argv[2])) <= 0.3 else 0)
PY
)
  [ "$ok" = "1" ] && break
done

peak="$("$FF" -hide_banner -nostats -i "$OUT" -af ebur128=peak=true -f null - 2>&1 | sed -n 's/.*Peak: *\(-\{0,1\}[0-9.]*\) dBFS.*/\1/p' | tail -n 1)"
echo "voice_chain: $OUT -> $(measure "$OUT") LUFS, true peak ${peak:-?} dBFS (target $TARGET LUFS / -1.5 dBFS)"
