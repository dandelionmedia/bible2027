"""남자 낭독의 절 시작 시각을 Releases에서 받아 voice/목소리/책.json으로 모음. 아직 없는 장은 0(기기 음성이 대신 읽음).
실행: python3 tools/build-voice.py m5 m2   (소리를 만드는 코드는 voice-build 가지)"""
import sys, os, json, glob, subprocess
from concurrent.futures import ThreadPoolExecutor
NT = set("MAT MRK LUK JHN ACT ROM 1CO 2CO GAL EPH PHP COL 1TH 2TH 1TI 2TI TIT PHM HEB JAS 1PE 2PE 1JN 2JN 3JN JUD REV".split())
def one(a):
    v, b, c, n = a
    r = subprocess.run(["curl", "-sfL", "--retry", "2", f"https://github.com/dandelionmedia/bible2027/releases/download/voice-{v}-{'nt' if b in NT else 'ot'}-at/{b}-{c}.json"], capture_output=True)
    if r.returncode: return 0
    j = json.loads(r.stdout); return [round(x, 1) for x in j["at"]] if len(j["at"]) == n else 0
os.chdir(os.path.dirname(os.path.abspath(__file__)) + "/..")
for v in sys.argv[1:]:
    os.makedirs(f"voice/{v}", exist_ok=True); miss = []
    jobs = [(v, os.path.basename(f)[:-5], c + 1, len(ch)) for f in sorted(glob.glob("krv/*.json")) for c, ch in enumerate(json.load(open(f)))]
    with ThreadPoolExecutor(16) as p: got = list(p.map(one, jobs))
    out = {}
    for (_, b, c, _n), t in zip(jobs, got):
        out.setdefault(b, []).append(t)
        if not t: miss.append(f"{b}-{c}")
    for b, x in out.items(): json.dump(x, open(f"voice/{v}/{b}.json", "w"), separators=(",", ":"))
    print(v, len(jobs) - len(miss), "장, 빠진 장", miss)
