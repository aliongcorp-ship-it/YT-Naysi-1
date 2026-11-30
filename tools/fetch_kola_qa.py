#!/usr/bin/env python3
"""Unduh hasil render film #2 dari GitHub Release, bukan dari blob API.

    python3 tools/fetch_kola_qa.py            # hanya still + paket + probe
    python3 tools/fetch_kola_qa.py --video    # ikut unduh master mp4

Tag rilis dibuat workflow sebagai `kola-<short sha>`.
"""
import json
import os
import subprocess
import sys

OUT = os.environ.get("OUT", "/tmp/kola_qa")
VIDEO_OUT = os.environ.get("VIDEO_OUT", "/tmp/kola_out")
STILL_PATTERNS = ["*.txt", "*.jpg"]
VIDEO_PATTERN = "*.mp4"


def gh(*args: str) -> str:
    return subprocess.run(["gh", *args], capture_output=True, check=True, text=True).stdout


def latest_tag(prefix: str = "kola-") -> str:
    data = json.loads(gh("release", "list", "--limit", "30", "--json", "tagName,createdAt"))
    tags = [d["tagName"] for d in data if d["tagName"].startswith(prefix)]
    if not tags:
        raise SystemExit("belum ada rilis kola-*")
    return tags[0]


def download(tag: str, dest: str, patterns: list[str]) -> None:
    os.makedirs(dest, exist_ok=True)
    for pat in patterns:
        subprocess.run(
            ["gh", "release", "download", tag, "--dir", dest, "--clobber", "--pattern", pat],
            check=True,
        )


def main() -> None:
    tag = latest_tag()
    download(tag, OUT, STILL_PATTERNS)
    print("tag:", tag)
    for name in sorted(os.listdir(OUT)):
        print(f"  {name}  {os.path.getsize(os.path.join(OUT, name))} bytes")
    probe = os.path.join(OUT, "probe.txt")
    if os.path.exists(probe):
        print(open(probe, encoding="utf-8").read())
    if "--video" in sys.argv:
        download(tag, VIDEO_OUT, [VIDEO_PATTERN])
        print("video:", VIDEO_OUT, os.listdir(VIDEO_OUT))


if __name__ == "__main__":
    main()
