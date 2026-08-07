#!/usr/bin/env python3
"""生成 DeCore AI 应用图标源图 (1024x1024 PNG)。

设计：深空灰 #0F172A 底 + 极光蓝 #3B82F6 窗框 + 白窗棂十字（门窗主题）。
纯标准库实现，无第三方依赖。输出到 src-tauri/icons/logo.png，
供 `tauri icon` 生成全套 (ico/icns/png)。
"""
import struct
import zlib
import os

SIZE = 1024
BG = (15, 23, 42)          # 深空灰
BLUE = (59, 130, 246)      # 极光蓝 (窗框)
GLASS_TOP = (30, 58, 95)   # 玻璃上 (天空反射)
GLASS_BOT = (15, 23, 42)   # 玻璃下
WHITE = (248, 250, 255)    # 窗棂白

MARGIN = 200
THICK = 46
MULLION = 26
RADIUS = 90


def lerp(a, b, t):
    return int(a + (b - a) * t)


def in_round_rect(x, y, x0, y0, x1, y1, r):
    if x < x0 or x > x1 or y < y0 or y > y1:
        return False
    cx = min(max(x, x0 + r), x1 - r)
    cy = min(max(y, y0 + r), y1 - r)
    dx, dy = x - cx, y - cy
    return dx * dx + dy * dy <= r * r


def chunk(typ, data):
    c = struct.pack(">I", len(data)) + typ + data
    c += struct.pack(">I", zlib.crc32(typ + data) & 0xFFFFFFFF)
    return c


def main():
    raw = bytearray()
    cx, cy = SIZE // 2, SIZE // 2
    for y in range(SIZE):
        raw.append(0)  # filter type 0 (None)
        for x in range(SIZE):
            r, g, b = BG
            if in_round_rect(x, y, MARGIN, MARGIN, SIZE - MARGIN, SIZE - MARGIN, RADIUS):
                inner0 = MARGIN + THICK
                inner1 = SIZE - MARGIN - THICK
                in_inner = inner0 <= x <= inner1 and inner0 <= y <= inner1
                if not in_inner:
                    r, g, b = BLUE
                else:
                    t = (y - inner0) / max(1, inner1 - inner0)
                    r = lerp(GLASS_TOP[0], GLASS_BOT[0], t)
                    g = lerp(GLASS_TOP[1], GLASS_BOT[1], t)
                    b = lerp(GLASS_TOP[2], GLASS_BOT[2], t)
                    if abs(x - cx) <= MULLION // 2 or abs(y - cy) <= MULLION // 2:
                        r, g, b = WHITE
            raw += bytes((r, g, b, 255))

    png = b"\x89PNG\r\n\x1a\n"
    png += chunk(b"IHDR", struct.pack(">IIBBBBB", SIZE, SIZE, 8, 6, 0, 0, 0))
    png += chunk(b"IDAT", zlib.compress(bytes(raw), 9))
    png += chunk(b"IEND", b"")

    out = os.path.join(os.path.dirname(__file__), "..", "src-tauri", "icons", "logo.png")
    out = os.path.abspath(out)
    with open(out, "wb") as f:
        f.write(png)
    print(f"written {out} ({len(png)} bytes)")


if __name__ == "__main__":
    main()
