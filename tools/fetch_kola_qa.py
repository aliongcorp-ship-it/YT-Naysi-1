#!/usr/bin/env python3
"""Ambil still QA film #2 dari manifest deliverables (tanpa mengunduh master)."""
import base64, json, os, subprocess, sys

BRANCH = "arena/a0f49af8-yt-naysi-1"
OUT = os.environ.get("OUT", "/tmp/kola_qa")


def gh(path):
    return json.loads(subprocess.run(["gh", "api", path], capture_output=True, check=True, text=True).stdout)


def main():
    os.makedirs(OUT, exist_ok=True)
    repo = json.loads(subprocess.run(["gh", "repo", "view", "--json", "nameWithOwner"],
                                     capture_output=True, check=True, text=True).stdout)["nameWithOwner"]
    head = gh(f"repos/{repo}/branches/{BRANCH}")["commit"]["sha"]
    tree_sha = None
    # manifest menempel pada commit yang dirender, bukan pada ujung cabang
    for commit in gh(f"repos/{repo}/commits?sha={BRANCH}&per_page=12"):
        for st in gh(f"repos/{repo}/commits/{commit['sha']}/statuses"):
            d = st.get("description") or ""
            if st["context"] == "naysi/deliverables-kola" and d.startswith("tree:"):
                tree_sha = d.split("tree:")[1]
                head = commit["sha"]
                break
        if tree_sha:
            break
    if not tree_sha:
        print("belum ada manifest kola untuk", head)
        sys.exit(2)
    items = gh(f"repos/{repo}/git/trees/{tree_sha}")["tree"]
    want = [i for i in items if i["path"].endswith((".jpg", ".txt"))]
    for it in want:
        blob = gh(f"repos/{repo}/git/blobs/{it['sha']}")
        with open(os.path.join(OUT, it["path"].replace("kola_", "")), "wb") as f:
            f.write(base64.b64decode(blob["content"]))
    print("head:", head, "tree:", tree_sha)
    print("files:", ", ".join(sorted(os.path.basename(p) for p in os.listdir(OUT))))
    if os.path.exists(os.path.join(OUT, "probe.txt")):
        print(open(os.path.join(OUT, "probe.txt")).read())


if __name__ == "__main__":
    main()
