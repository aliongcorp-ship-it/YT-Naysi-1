#!/usr/bin/env python3
"""Ambil hasil render film #2 dari GitHub, lewat jalur yang bisa dijangkau sandbox.

Alurnya: workflow membuat git tree berisi master (dipotong 18 MB) + still QA +
paket YouTube, lalu menulis `tree:<sha>` di catatan rilis `kola-<short sha>`.
Aset rilis sendiri tidak bisa diunduh dari sini (host lain), jadi blob diambil
lewat api.github.com.

    python3 tools/fetch_kola_qa.py            # still + paket + probe
    python3 tools/fetch_kola_qa.py --video    # ikut master mp4
"""
import base64
import json
import os
import re
import subprocess
import sys

OUT = os.environ.get("OUT", "/tmp/kola_qa")
VIDEO_OUT = os.environ.get("VIDEO_OUT", "/tmp/kola_out")


def gh(*args: str) -> str:
    return subprocess.run(["gh", *args], capture_output=True, check=True, text=True).stdout


def repo_name() -> str:
    return json.loads(gh("repo", "view", "--json", "nameWithOwner"))["nameWithOwner"]


def latest_tree(repo: str) -> tuple[str, str]:
    releases = json.loads(gh("api", f"repos/{repo}/releases?per_page=30"))
    # created_at bisa sama untuk beberapa rilis; id selalu naik
    releases.sort(key=lambda r: r.get("id", 0), reverse=True)
    for rel in releases:
        tag = rel.get("tag_name", "")
        if not tag.startswith("kola-"):
            continue
        m = re.search(r"tree:([0-9a-f]{40})", rel.get("body") or "")
        if m:
            return tag, m.group(1)
    raise SystemExit("belum ada rilis kola-* dengan nomor tree")


def main() -> None:
    repo = repo_name()
    tag, tree_sha = latest_tree(repo)
    tree = json.loads(gh("api", f"repos/{repo}/git/trees/{tree_sha}"))["tree"]
    os.makedirs(OUT, exist_ok=True)
    want_video = "--video" in sys.argv
    parts = []
    for item in tree:
        path = item["path"]
        if path.startswith("kola_video_part_"):
            if want_video:
                parts.append(item)
            continue
        blob = json.loads(gh("api", f"repos/{repo}/git/blobs/{item['sha']}"))
        name = path.replace("kola_", "", 1)
        with open(os.path.join(OUT, name), "wb") as f:
            f.write(base64.b64decode(blob["content"]))
    if want_video:
        os.makedirs(VIDEO_OUT, exist_ok=True)
        video = os.path.join(VIDEO_OUT, "master.mp4")
        with open(video, "wb") as f:
            for item in sorted(parts, key=lambda i: i["path"]):
                blob = json.loads(gh("api", f"repos/{repo}/git/blobs/{item['sha']}"))
                f.write(base64.b64decode(blob["content"]))
        print("video:", video, os.path.getsize(video), "bytes")
    print("tag:", tag, "tree:", tree_sha)
    for name in sorted(os.listdir(OUT)):
        print(f"  {name}  {os.path.getsize(os.path.join(OUT, name))} bytes")
    probe = os.path.join(OUT, "probe.txt")
    if os.path.exists(probe):
        print(open(probe, encoding="utf-8").read())


if __name__ == "__main__":
    main()
