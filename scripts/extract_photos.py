"""Step 1: Non-destructively extract all photos at original quality from PDF(s) in assets/photos/
into public/photos/, generate smaller thumbnails in public/photos/thumbs/,
copy the single audio file in assets/song/ into public/audio/, and write public/photos/manifest.json.

Never modifies anything inside assets/.
"""
import json
import shutil
import sys
from pathlib import Path

import pymupdf
from PIL import Image, ImageOps

ROOT = Path(__file__).resolve().parent.parent
ASSETS_PHOTOS = ROOT / "assets" / "photos"
ASSETS_SONG = ROOT / "assets" / "song"
OUT_PHOTOS = ROOT / "public" / "photos"
OUT_THUMBS = OUT_PHOTOS / "thumbs"
OUT_AUDIO = ROOT / "public" / "audio"

AUDIO_EXTS = {".mp3", ".m4a", ".wav", ".ogg", ".aac", ".flac", ".webm"}
IMAGE_EXTS = {".jpg", ".jpeg", ".png", ".webp", ".avif", ".bmp"}
THUMB_MAX = 420


def reset_dir(path: Path) -> None:
    if path.exists():
        shutil.rmtree(path)
    path.mkdir(parents=True, exist_ok=True)


def make_thumbnail(src_path: Path, thumb_path: Path) -> tuple[int, int]:
    with Image.open(src_path) as im:
        im = ImageOps.exif_transpose(im)
        orig_w, orig_h = im.size
        rgb = im.convert("RGB")
        rgb.thumbnail((THUMB_MAX, THUMB_MAX), Image.Resampling.LANCZOS)
        rgb.save(thumb_path, format="WEBP", quality=78, method=4)
    return orig_w, orig_h


def main() -> int:
    # Remove any old generated/staging folder if present, never touching assets/
    reset_dir(OUT_PHOTOS)
    OUT_THUMBS.mkdir(parents=True, exist_ok=True)
    reset_dir(OUT_AUDIO)

    manifest_items = []
    seen_xrefs = set()
    index = 0
    pdf_report = []

    pdfs = sorted(ASSETS_PHOTOS.rglob("*.pdf"))
    for pdf_path in pdfs:
        doc = pymupdf.open(str(pdf_path))
        page_count = len(doc)
        extracted_here = 0
        pages_without_images = []
        multi_image_pages = []
        try:
            for p_idx in range(page_count):
                page = doc[p_idx]
                imgs = page.get_images(full=True)
                if not imgs:
                    pages_without_images.append(p_idx + 1)
                    continue
                if len(imgs) > 1:
                    multi_image_pages.append((p_idx + 1, len(imgs)))

                for img_info in imgs:
                    xref = img_info[0]
                    if xref in seen_xrefs:
                        continue
                    seen_xrefs.add(xref)

                    raw = doc.extract_image(xref)
                    img_bytes = raw["image"]
                    ext = raw.get("ext", "png").lower()
                    if ext == "jpeg":
                        ext = "jpg"

                    index += 1
                    filename = f"photo-{index:03d}.{ext}"
                    out_file = OUT_PHOTOS / filename

                    # If the PDF page itself is rotated, render rotated copy to keep upright;
                    # otherwise write exact original embedded bytes with zero re-encoding.
                    if page.rotation in (90, 180, 270):
                        temp_file = OUT_PHOTOS / f"_tmp-{index:03d}.{ext}"
                        temp_file.write_bytes(img_bytes)
                        with Image.open(temp_file) as im:
                            im = im.rotate(-page.rotation, expand=True)
                            im.save(out_file)
                        temp_file.unlink(missing_ok=True)
                    else:
                        out_file.write_bytes(img_bytes)

                    thumb_name = f"photo-{index:03d}.webp"
                    thumb_file = OUT_THUMBS / thumb_name
                    w, h = make_thumbnail(out_file, thumb_file)

                    manifest_items.append({
                        "id": index,
                        "file": f"/photos/{filename}",
                        "thumb": f"/photos/thumbs/{thumb_name}",
                        "width": w,
                        "height": h,
                        "aspect": round(w / max(1, h), 3),
                        "page": p_idx + 1,
                        "ext": ext,
                    })
                    extracted_here += 1
        finally:
            doc.close()

        pdf_report.append({
            "name": pdf_path.name,
            "pages": page_count,
            "extracted": extracted_here,
            "pagesWithoutImages": pages_without_images,
            "multiImagePages": multi_image_pages,
        })

    # Also support any loose image files directly in assets/photos/
    for file_path in sorted(ASSETS_PHOTOS.rglob("*")):
        if not file_path.is_file() or file_path.suffix.lower() not in IMAGE_EXTS:
            continue
        index += 1
        ext = file_path.suffix.lower().lstrip(".")
        if ext == "jpeg":
            ext = "jpg"
        filename = f"photo-{index:03d}.{ext}"
        out_file = OUT_PHOTOS / filename
        shutil.copy2(file_path, out_file)

        thumb_name = f"photo-{index:03d}.webp"
        thumb_file = OUT_THUMBS / thumb_name
        w, h = make_thumbnail(out_file, thumb_file)
        manifest_items.append({
            "id": index,
            "file": f"/photos/{filename}",
            "thumb": f"/photos/thumbs/{thumb_name}",
            "width": w,
            "height": h,
            "aspect": round(w / max(1, h), 3),
            "source": file_path.name,
            "ext": ext,
        })

    # Copy single audio file from assets/song/ (whatever its name) without modifying original
    audio_info = None
    audio_candidates = [
        p for p in sorted(ASSETS_SONG.rglob("*"))
        if p.is_file() and p.suffix.lower() in AUDIO_EXTS
    ]
    if audio_candidates:
        src_audio = audio_candidates[0]
        dst_name = f"song{src_audio.suffix.lower()}"
        shutil.copy2(src_audio, OUT_AUDIO / dst_name)
        audio_info = {
            "file": f"/audio/{dst_name}",
            "originalName": src_audio.name,
            "sizeBytes": src_audio.stat().st_size,
        }

    manifest = {
        "count": len(manifest_items),
        "audio": audio_info,
        "pdfs": pdf_report,
        "photos": manifest_items,
    }
    (OUT_PHOTOS / "manifest.json").write_text(json.dumps(manifest, indent=2), encoding="utf-8")

    # Report sizes
    orig_mb = sum(p.stat().st_size for p in OUT_PHOTOS.glob("photo-*.*") if p.is_file()) / (1024 * 1024)
    thumb_mb = sum(p.stat().st_size for p in OUT_THUMBS.glob("*.webp") if p.is_file()) / (1024 * 1024)
    print(f"PDF report: {json.dumps(pdf_report)}")
    print(f"Extracted photos: {len(manifest_items)}")
    print(f"Original-quality size: {orig_mb:.2f} MB | Thumbnails size: {thumb_mb:.2f} MB")
    print(f"Audio: {audio_info}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
