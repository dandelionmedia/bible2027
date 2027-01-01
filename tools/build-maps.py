"""성경 지도 바탕 그림(map-east.webp, map-exodus.webp, map-med.webp)을 만듦. 지명과 길은 그림에 넣지 않고 map.json에 있음.
높낮이: Terrain Tiles on AWS (USGS GMTED2010·SRTM, NOAA ETOPO1, EU-DEM), 해안선·강·호수: Natural Earth(퍼블릭 도메인).
실행: pip install numpy pillow 뒤  python3 tools/build-maps.py [east|exodus|med]"""
import io, json, math, os, sys, urllib.request
from concurrent.futures import ThreadPoolExecutor
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
CACHE = os.environ.get("MAP_CACHE", "/tmp/eb-maps"); os.makedirs(CACHE, exist_ok=True)
NE = "https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/"
# 이름: 서, 남, 동, 북, 타일 단계, 너비(px), 산 그림자 세기. map.json의 b와 같아야 함
MAPS = {"east": (27, 25.5, 51, 40.5, 7, 2000, 5), "exodus": (28.5, 26.8, 39.5, 34, 8, 1800, 2.6), "med": (8.5, 27, 40, 46.5, 7, 2400, 6)}
# 옛날에는 없던 저수지를 빼려고, 그릴 호수만 적음
LAKES = ("Dead Sea", "Sea of Galilee", "Lake Tiberias", "Van", "Urmia", "Tuz", "Beysehir", "Egirdir", "Burdur", "Ohrid", "Prespa", "Trasimeno", "Bolsena", "Bracciano", "Birkat Qarun", "Great Bitter")
RIVERS = ("Nile", "Euphrates", "Tigris", "Jordan", "Firat", "Dicle", "Al Furat", "Dijlah", "Rosetta", "Damietta", "Tevere", "Tiber", "Shatt")

def get(url, name):
    p = os.path.join(CACHE, name)
    if not os.path.exists(p):
        d = urllib.request.urlopen(url, timeout=90).read(); open(p + ".part", "wb").write(d); os.replace(p + ".part", p)
    return p
X = lambda lon: (lon + 180) / 360
Y = lambda lat: (1 - math.asinh(math.tan(math.radians(lat))) / math.pi) / 2

def build(key):
    w, s, e, n, z, W, k = MAPS[key]; N = 2 ** z; x0, x1, y0, y1 = X(w), X(e), Y(n), Y(s); H = round(W * (y1 - y0) / (x1 - x0))
    tx, ty = range(int(x0 * N), int(x1 * N) + 1), range(int(y0 * N), int(y1 * N) + 1)
    def tile(t):
        return t, np.asarray(Image.open(get(f"https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{t[0]}/{t[1]}.png", f"{z}-{t[0]}-{t[1]}.png")).convert("RGB")).astype(np.float32)
    big = np.zeros((len(ty) * 256, len(tx) * 256), np.float32)
    with ThreadPoolExecutor(8) as ex:
        for (a, b), p in ex.map(tile, [(a, b) for a in tx for b in ty]):
            big[(b - ty[0]) * 256:(b - ty[0] + 1) * 256, (a - tx[0]) * 256:(a - tx[0] + 1) * 256] = p[..., 0] * 256 + p[..., 1] + p[..., 2] / 256 - 32768
    box = ((x0 * N - tx[0]) * 256, (y0 * N - ty[0]) * 256, (x1 * N - tx[0]) * 256, (y1 * N - ty[0]) * 256)
    h = np.asarray(Image.fromarray(big).resize((W, H), Image.Resampling.BICUBIC, box=box))
    Q = 2; px = lambda c: ((X(c[0]) - x0) / (x1 - x0) * W * Q, (Y(max(-85, min(85, c[1]))) - y0) / (y1 - y0) * H * Q)
    near = lambda r: max(c[0] for c in r) > w - 1 and min(c[0] for c in r) < e + 1 and max(c[1] for c in r) > s - 1 and min(c[1] for c in r) < n + 1
    def polys(img, f, pick, on=255):
        d = ImageDraw.Draw(img)
        for ft in json.load(open(get(NE + f + ".geojson", f + ".json")))["features"]:
            g = ft["geometry"]
            if not g or not pick(ft["properties"]): continue
            for p in g["coordinates"] if g["type"] == "MultiPolygon" else [g["coordinates"]]:
                if near(p[0]):
                    d.polygon([px(c) for c in p[0]], fill=on)
                    for q in p[1:]: d.polygon([px(c) for c in q], fill=255 - on)
    nm = lambda p: " ".join(str(p.get(x) or "") for x in ("name", "name_en", "name_alt"))
    land, lake, riv = (Image.new("L", (W * Q, H * Q), 0) for _ in range(3))
    polys(land, "ne_10m_land", lambda p: True); polys(land, "ne_10m_minor_islands", lambda p: True)
    polys(lake, "ne_10m_lakes", lambda p: any(x in nm(p) for x in LAKES))
    d = ImageDraw.Draw(riv)
    for ft in json.load(open(get(NE + "ne_10m_rivers_lake_centerlines.geojson", "ne_10m_rivers_lake_centerlines.json")))["features"]:
        g = ft["geometry"]
        if not g or not any(x in nm(ft["properties"]) for x in RIVERS): continue
        for l in g["coordinates"] if g["type"] == "MultiLineString" else [g["coordinates"]]:
            if near(l): d.line([px(c) for c in l], fill=255, width=5, joint="curve")
    small = lambda i: np.asarray(i.resize((W, H), Image.Resampling.LANCZOS)).astype(np.float32)[..., None] / 255
    mL, mK, mR = small(land), small(lake), small(riv)
    # 산 그림자: 북서쪽에서 비추는 빛
    m = 40075016 * math.cos(math.radians((s + n) / 2)) * (x1 - x0) / W
    hs = np.maximum(h, -450); gy, gx = np.gradient(hs, m / k); sl = np.sqrt(gx ** 2 + gy ** 2 + 1); sh = (-gx * -.56 + -gy * -.56 + .61) / sl
    sh = np.clip(sh / .61, .45, 1.35)[..., None]
    stops = [(-430, (196, 190, 146)), (0, (219, 213, 173)), (250, (231, 219, 180)), (700, (226, 204, 158)), (1300, (209, 179, 132)), (2200, (186, 150, 108)), (3500, (236, 228, 214))]
    col = np.stack([np.interp(h, [a for a, _ in stops], [c[i] for _, c in stops]) for i in range(3)], -1)
    col = np.clip(col * (.42 + .58 * sh), 0, 255)
    dep = np.clip(-h / 3000, 0, 1)[..., None]; sea = np.array((158, 186, 184)) * (1 - dep) + np.array((112, 148, 154)) * dep
    glow = np.asarray(land.resize((W, H)).filter(ImageFilter.GaussianBlur(W / 260))).astype(np.float32)[..., None] / 255
    sea = sea * (1 - .45 * glow) + np.array((222, 232, 222)) * .45 * glow
    out = sea * (1 - mL) + col * mL
    out = out * (1 - .8 * mR * mL) + np.array((104, 146, 152)) * .8 * mR * mL
    out = out * (1 - mK) + np.array((140, 173, 173)) * mK
    edge = np.clip(1 - np.abs(mL - .5) * 2, 0, 1) * .6; out = out * (1 - edge) + np.array((86, 82, 62)) * edge
    f = os.path.join(ROOT, f"map-{key}.webp"); Image.fromarray(out.clip(0, 255).astype(np.uint8)).save(f, quality=74, method=6)
    print(key, W, H, os.path.getsize(f) // 1024, "KB")
for k in sys.argv[1:] or MAPS: build(k)
