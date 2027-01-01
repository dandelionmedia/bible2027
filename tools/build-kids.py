#!/usr/bin/env python3
"""가족·어린이 이야기: tools/kids/*.txt 원고를 성경 본문, 그림 낱말과 대조해 kids.json 을 만듦.  실행: python3 tools/build-kids.py
원고 형식: @번호|제목|책 장 시작절 끝절|그림|그림|그림  다음 줄부터 S 이야기, V 외울 말씀(책 장 절), E 쉬운 말, Q1 어린아이, Q2 초등학생, Q3 온 가족, D 해 보기, P 기도.
번호는 주소 #kids-번호 에 쓰이므로 바꾸지 말 것. 그림 낱말은 figart.js 의 BACK(@), HELD, HEAD"""
import json, os, re, glob
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."); bad = []; out = {}
src = open(f"{R}/figart.js", encoding="utf8").read(); krv = {}
def book(c): return krv.setdefault(c, json.load(open(f"{R}/krv/{c}.json", encoding="utf8")))
def words(name):
    body = src[src.index(f"const {name} = {{"):]; body = body[:body.index("\n};")]
    return set(re.findall(r"^  (\w+):", body, re.M)) | set(re.findall(r"[,{] (\w+): (?=p\(|l\(|c\(|`|\()", body))
ok = words("HELD") | words("HEAD") | {"@" + b for b in words("BACK")} | {"only", "light", "female", "baby", "coat", "armor", "breast", "staff"}
def verses(c, ch, a, b): return [t for n, t in book(c)[ch - 1] if a <= int(re.match(r"\d+", n)[0]) <= b]
for f in sorted(glob.glob(f"{R}/tools/kids/*.txt")):
    for part in re.split(r"^@", open(f, encoding="utf8").read(), flags=re.M)[1:]:
        head, *rows = [x for x in part.strip().split("\n") if x.strip()]
        n, t, ref, *pics = head.split("|"); n = int(n); c, ch, a, b = ref.split(); x = {"n": n, "t": t, "r": [c, int(ch), int(a), int(b)], "a": pics, "s": []}
        for r in rows:
            k, v = r.split(" ", 1)
            if k == "S": x["s"].append(v)
            elif k in x: bad.append(f"{n} {k} 두 번")
            else: x[k.lower()] = v
        if set(x) != set("n t r a s v e q1 q2 q3 d p".split()): bad.append(f"{n} 빠지거나 남는 칸 {set(x)}"); continue
        if n in out or len(pics) != 3 or not 3 <= len(x["s"]) <= 5: bad.append(f"{n} 번호, 그림 수, 문단 수 확인")
        if len(verses(c, int(ch), int(a), int(b))) < 2 or not verses(c, int(ch), int(b), int(b)): bad.append(f"{n} 본문 범위 {ref}")
        for p in pics:
            for w in p.split():
                if w not in ok and not re.fullmatch(r"[wrbgnpykot]{2,3}|h[knwgr]|b[sl]", w): bad.append(f"{n} 모르는 그림 낱말 {w}")
        vc, vh, vv = x["v"].split(); got = verses(vc, int(vh), int(vv), int(vv))
        if not got: bad.append(f"{n} 외울 말씀 {x['v']}"); continue
        x["v"] = [vc, int(vh), int(vv), got[0]]; x["q"] = [x.pop("q1"), x.pop("q2"), x.pop("q3")]; out[n] = x
if sorted(out) != list(range(1, 53)): bad.append("1~52번이 모두 있어야 합니다.")
if bad: raise SystemExit("고칠 곳\n- " + "\n- ".join(bad))
json.dump([out[n] for n in sorted(out)], open(f"{R}/kids.json", "w", encoding="utf8"), ensure_ascii=False, separators=(",", ":"))
for n in sorted(out): print(n, out[n]["t"], "|", *out[n]["v"])
