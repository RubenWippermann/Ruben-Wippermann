"""Startfilm freistellen: heller Zeichengrund wird durchsichtig, damit im Dunkelmodus keine weiße Fläche steht (T-2009). Ohne Bilderzeugung.
Quelle ist media/kurs-film.mp4 (bleibt unverändert, Rückfall für alte Browser). Ergebnis: kurs-film.webm (VP9 mit Alpha), kurs-film.mov
(HEVC mit Alpha, Safari) und das Standbild. Aufruf: python3 tools/film_freistellen.py (Mac, braucht numpy, Pillow, imageio_ffmpeg, swiftc)."""
import shutil
import subprocess
import tempfile
from pathlib import Path
import imageio_ffmpeg
import numpy as np
from PIL import Image, ImageFilter
R = Path(__file__).parent.parent; FF = imageio_ffmpeg.get_ffmpeg_exe()
W, H, BR, HO = 1280, 720, 896, 504
# Lücken, die von Figuren umschlossen sind (x0, y0, x1, y1 bei 1280x720): zwischen Armen, Oberkörpern, Beinen, am Taschengriff und Tragegurt
LUECKEN = ((625, 262, 675, 392), (930, 345, 985, 415), (322, 335, 348, 404), (92, 502, 134, 518), (555, 445, 582, 488), (0, 520, 27, 620))

def weiter(m, k):
    return np.array(Image.fromarray((m * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(k))) > 0

def fuellen(hell):
    """Heller Grund, der mit dem Bildrand zusammenhängt: erst grob in 4er-Kacheln, dann bis an die Linien heran."""
    grob = hell.reshape(H // 4, 4, W // 4, 4).all((1, 3)); g = np.zeros_like(grob)
    g[0], g[-1], g[:, 0], g[:, -1] = grob[0], grob[-1], grob[:, 0], grob[:, -1]
    while True:
        n = weiter(g, 3) & grob
        if (n == g).all(): break
        g = n
    g = g.repeat(4, 0).repeat(4, 1)
    for _ in range(5): g = weiter(g, 3) & hell
    return g

def frei(a):
    hell = a.min(-1) > 226
    g = fuellen(hell)
    g[-8:] |= hell[-8:]
    for x0, y0, x1, y1 in LUECKEN: g[y0:y1, x0:x1] |= a[y0:y1, x0:x1].min(-1) > 205
    rand = weiter(g, 5)
    aus = np.dstack([a, np.where(g, 0, 255).astype(np.uint8)])
    k = rand & ~g; f = a[k].astype(np.float32); al = np.clip((238 - f.min(-1)) / 70, 0, 1)[:, None]
    aus[k] = np.hstack([np.clip((f - (1 - al) * 245) / np.maximum(al, .05), 0, 255), al * 255])
    bild = Image.fromarray(aus).resize((BR, HO), Image.LANCZOS)
    b = np.array(bild); al = b[..., 3]; al[al < 12] = 0; al[al > 243] = 255; b[al == 0, :3] = 255  # ruhiger Grund unter der Transparenz: kleinere Dateien
    return Image.fromarray(b)

def main():
    with tempfile.TemporaryDirectory() as d:
        subprocess.run(["swiftc", "-O", "-o", f"{d}/alpha_mov", str(R / "tools/alpha_mov.swift")], check=True)
        ein = subprocess.Popen([FF, "-loglevel", "error", "-i", str(R / "media/kurs-film.mp4"), "-f", "rawvideo", "-pix_fmt", "rgb24", "-"], stdout=subprocess.PIPE)
        webm = subprocess.Popen([FF, "-loglevel", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgba", "-s", f"{BR}x{HO}", "-r", "24", "-i", "-", "-an", "-c:v", "libvpx-vp9", "-pix_fmt", "yuva420p",
                                 "-crf", "48", "-b:v", "0", "-g", "240", "-deadline", "good", "-cpu-used", "2", "-row-mt", "1", "-auto-alt-ref", "0", str(R / "media/kurs-film.webm")], stdin=subprocess.PIPE)
        mov = subprocess.Popen([f"{d}/alpha_mov", str(BR), str(HO), "24", "280000", f"{d}/film.mov"], stdin=subprocess.PIPE)
        n = 0
        while len(b := ein.stdout.read(W * H * 3)) == W * H * 3:
            im = frei(np.frombuffer(b, np.uint8).reshape(H, W, 3))
            if n == 0: im.save(R / "assets/illu/kurs-film-poster.webp", quality=78, alpha_quality=60, method=6)
            for p in (webm, mov): p.stdin.write(im.tobytes())
            n += 1
        for p in (webm, mov):
            p.stdin.close()
            if p.wait(): raise SystemExit("Umwandlung fehlgeschlagen")
        shutil.copyfile(f"{d}/film.mov", R / "media/kurs-film.mov")
    print(n, "Bilder", *[f"{p} {(R / p).stat().st_size // 1024} KB" for p in ("media/kurs-film.webm", "media/kurs-film.mov", "assets/illu/kurs-film-poster.webp")])

if __name__ == "__main__":
    main()
