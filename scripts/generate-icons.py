"""Generate the PWA icons with the Python stdlib only (no Pillow / ImageMagick)."""
import struct
import zlib
from pathlib import Path

OUT = Path(__file__).resolve().parent.parent / "public"
BG = (11, 17, 27)
RING = (92, 225, 185)
INK = (240, 246, 252)


def png_chunk(tag: bytes, data: bytes) -> bytes:
    return struct.pack(">I", len(data)) + tag + data + struct.pack(">I", zlib.crc32(tag + data) & 0xFFFFFFFF)


def render(size: int) -> bytes:
    cx = cy = size / 2
    outer, inner = size * 0.41, size * 0.34
    rows = []
    for y in range(size):
        row = bytearray([0])  # PNG filter type 0
        for x in range(size):
            dx, dy = x - cx, y - cy
            distance = (dx * dx + dy * dy) ** 0.5
            color = RING if inner <= distance <= outer else BG
            bar_y = -size * 0.16
            if abs(dy - bar_y) <= size * 0.035 and abs(dx) <= size * 0.20:
                color = INK
            if abs(dx) <= size * 0.035 and -size * 0.16 <= dy <= size * 0.22:
                color = INK
            row += bytes(color)
        rows.append(bytes(row))
    ihdr = struct.pack(">IIBBBBB", size, size, 8, 2, 0, 0, 0)
    return (
        b"\x89PNG\r\n\x1a\n"
        + png_chunk(b"IHDR", ihdr)
        + png_chunk(b"IDAT", zlib.compress(b"".join(rows), 9))
        + png_chunk(b"IEND", b"")
    )


def main() -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    for name, size in (("icon-192.png", 192), ("icon-512.png", 512), ("apple-touch-icon.png", 180)):
        (OUT / name).write_bytes(render(size))
        print(f"wrote {name} ({size}x{size})")


if __name__ == "__main__":
    main()
