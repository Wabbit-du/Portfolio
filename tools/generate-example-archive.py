"""Generate a demo practice-archive book (June 2026) with cover + flipbook pages."""
from pathlib import Path
from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parents[1]
SLUG = "2026-06"
PAGE_COUNT = 8
W, H = 900, 1200

BOOK_DIR = ROOT / "flipbooks" / SLUG
COVER_PATH = BOOK_DIR / "cover.jpg"

PALETTE = [
    ("#f6f0e4", "#5c3d2e", "#c9a962"),
    ("#efe8dc", "#3d4a5c", "#8fa8ff"),
    ("#f4ebe0", "#4a3d5c", "#b8a0d8"),
    ("#f0ede8", "#2e4a3a", "#7ab89a"),
]


def draw_page(n: int, bg: str, ink: str, accent: str) -> Image.Image:
    img = Image.new("RGB", (W, H), bg)
    d = ImageDraw.Draw(img)
    d.rectangle([48, 48, W - 48, H - 48], outline=accent, width=4)
    d.rectangle([72, 72, W - 72, H - 220], fill="#ffffff", outline=ink, width=2)
    d.text((W // 2, 140), "Practice archive — demo", fill=ink, anchor="mm")
    d.text((W // 2, 200), "June 2026", fill=accent, anchor="mm")
    d.text((W // 2, H // 2), f"Page {n}", fill=ink, anchor="mm")
    d.text(
        (W // 2, H // 2 + 56),
        "Replace via admin → New flipbook",
        fill=ink,
        anchor="mm",
    )
    d.text((W // 2, H - 100), f"{n} / {PAGE_COUNT}", fill=accent, anchor="mm")
    return img


def draw_cover() -> Image.Image:
    img = Image.new("RGB", (600, 800), "#3a2415")
    d = ImageDraw.Draw(img)
    d.rectangle([24, 24, 576, 776], outline="#c9a962", width=6)
    d.text((300, 280), "June", fill="#f6f0e4", anchor="mm")
    d.text((300, 380), "2026", fill="#c9a962", anchor="mm")
    d.text((300, 520), "practice", fill="#9aa8c4", anchor="mm")
    d.text((300, 580), "sketches", fill="#9aa8c4", anchor="mm")
    d.text((300, 720), "demo book", fill="#6b5548", anchor="mm")
    return img


def main():
    BOOK_DIR.mkdir(parents=True, exist_ok=True)
    COVER_PATH.parent.mkdir(parents=True, exist_ok=True)

    for i in range(1, PAGE_COUNT + 1):
        bg, ink, accent = PALETTE[(i - 1) % len(PALETTE)]
        path = BOOK_DIR / f"page-{i:03d}.jpg"
        draw_page(i, bg, ink, accent).save(path, "JPEG", quality=88)
        print("wrote", path.relative_to(ROOT))

    draw_cover().save(COVER_PATH, "JPEG", quality=90)
    print("wrote", COVER_PATH.relative_to(ROOT))


if __name__ == "__main__":
    main()
