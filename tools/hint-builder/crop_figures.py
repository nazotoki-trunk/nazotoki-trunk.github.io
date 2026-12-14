"""Canva「イオマンテ_ヒント」の PDF から、ヒントページの図版を切り出す。

使い方:
    python3 crop_figures.py <hint.pdf> <出力フォルダ>

出力フォルダに「名前.webp」（拡大用）と「名前-m.webp」（幅900px以内の表示用）を書く。
必要なもの: pdftoppm（poppler-utils）、Pillow
"""
import subprocess
import sys
import tempfile
from pathlib import Path

from PIL import Image

# 図版名: (PDF のページ番号, 切り出す上端, 下端)。上端・下端は 144dpi での y 座標。
# Canva のレイアウトを動かしたら、ここの数字も合わせて直す。
SPEC = {
    "a-hint": (2, 335, 1045), "a-ans": (4, 305, 885),
    "b-hint": (6, 286, 824), "b-ans": (8, 305, 885),
    "c-hint": (10, 346, 844), "c-ans": (12, 305, 885),
    "d-hint1": (14, 378, 844), "d-ans": (18, 305, 885),
    "e-ans": (22, 305, 885), "f-ans": (26, 305, 885),
    "g-ans": (30, 305, 885), "h-ans": (34, 326, 862),
    "tile-1": (49, 0, 1191), "tile-2": (51, 0, 1191),
    "med-1": (61, 304, 1115), "med-2": (62, 304, 1115), "med-3": (63, 304, 1115),
    "med-4": (64, 304, 1115), "med-5": (65, 304, 1115),
    "memo-8": (83, 232, 1030),
}
# 余白を自動で詰めない図版（タイルは周りの色も図の一部）
KEEP_MARGIN = {"tile-1", "tile-2"}
RENDER_DPI = 288
SCALE = RENDER_DPI // 144
TRIM_PAD = 24
SMALL_WIDTH = 900


def render_page(pdf, page, work):
    prefix = work / "p"
    subprocess.run(
        ["pdftoppm", "-r", str(RENDER_DPI), "-png", "-f", str(page), "-l", str(page), str(pdf), str(prefix)],
        check=True,
    )
    return work / f"p-{page:03d}.png"


def cut_band(page_image, y0, y1):
    w, h = page_image.size
    return page_image.crop((0, min(h, y0 * SCALE), w, min(h, y1 * SCALE)))


def trim_white(image):
    mask = image.convert("L").point(lambda v: 255 if v < 240 else 0)
    left, top, right, bottom = mask.getbbox()
    return image.crop((
        max(0, left - TRIM_PAD), max(0, top - TRIM_PAD),
        min(image.width, right + TRIM_PAD), min(image.height, bottom + TRIM_PAD),
    ))


def shrink(image):
    if image.width <= SMALL_WIDTH:
        return image
    height = round(image.height * SMALL_WIDTH / image.width)
    return image.resize((SMALL_WIDTH, height), Image.LANCZOS)


def save_figure(image, out_dir, name):
    image.save(out_dir / f"{name}.webp", "WEBP", quality=88, method=6)
    shrink(image).save(out_dir / f"{name}-m.webp", "WEBP", quality=85, method=6)


def crop_figure(pdf, work, out_dir, name, page, y0, y1):
    with Image.open(render_page(pdf, page, work)) as page_image:
        band = cut_band(page_image.convert("RGB"), y0, y1)
    figure = band if name in KEEP_MARGIN else trim_white(band)
    save_figure(figure, out_dir, name)
    print("cropped", name)


def main():
    if len(sys.argv) != 3:
        raise SystemExit("使い方: python3 crop_figures.py <hint.pdf> <出力フォルダ>")
    pdf, out_dir = Path(sys.argv[1]), Path(sys.argv[2])
    out_dir.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory() as tmp:
        for name, (page, y0, y1) in SPEC.items():
            crop_figure(pdf, Path(tmp), out_dir, name, page, y0, y1)


if __name__ == "__main__":
    main()
