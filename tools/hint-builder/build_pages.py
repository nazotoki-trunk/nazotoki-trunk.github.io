"""ヒントページ（h1-a8c504 / h2-1380a8）の index.html を作り直す。

使い方:
    python3 build_pages.py                 # 文言だけ直したとき
    python3 build_pages.py <図版フォルダ>   # crop_figures.py で図版も作り直したとき

図版フォルダを渡すと、使う図版をサイトの img/ へコピーしてから HTML を書く。
図の大きさとキャッシュ避けの番号は、サイトの img/ にある画像から読む。
"""
import hashlib
import shutil
import sys
from pathlib import Path

from PIL import Image

from content import PAGES, SEQUENTIAL_GROUPS
from render import render_page

SITE = Path(__file__).resolve().parents[2] / "kuchini-dekinai-shinjitsu"


def figure_names(puzzles):
    names = []
    for p in puzzles:
        for s in p["steps"]:
            for b in s["body"]:
                if "fig" in b and b["fig"] not in names:
                    names.append(b["fig"])
    return names


def short_hash(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()[:8]


def read_figure(img_dir, name):
    full = img_dir / f"{name}.webp"
    small = img_dir / f"{name}-m.webp"
    with Image.open(small) as im:
        w, h = im.size
    return {"w": w, "h": h, "v": short_hash(full), "vm": short_hash(small)}


def copy_figures(src_dir, img_dir, names):
    img_dir.mkdir(parents=True, exist_ok=True)
    for name in names:
        for suffix in ("", "-m"):
            shutil.copy(src_dir / f"{name}{suffix}.webp", img_dir / f"{name}{suffix}.webp")


def check_groups(folder, groups, puzzles):
    group_ids = {g[0] for g in groups}
    unknown = [p["id"] for p in puzzles if p["group"] not in group_ids]
    if unknown:
        raise SystemExit(f"{folder}: タブが決まっていない項目があります: {unknown}")


def build_page(folder, lead, groups, puzzles, grid, src_dir):
    check_groups(folder, groups, puzzles)
    out = SITE / folder
    names = figure_names(puzzles)
    if src_dir is not None:
        copy_figures(src_dir, out / "img", names)
    figures = {name: read_figure(out / "img", name) for name in names}
    html = render_page(lead, groups, puzzles, grid, figures, SEQUENTIAL_GROUPS)
    (out / "index.html").write_text(html, encoding="utf-8")
    print("wrote", out / "index.html")


def main():
    src_dir = Path(sys.argv[1]) if len(sys.argv) > 1 else None
    for folder, lead, groups, puzzles, grid in PAGES:
        build_page(folder, lead, groups, puzzles, grid, src_dir)


if __name__ == "__main__":
    main()
