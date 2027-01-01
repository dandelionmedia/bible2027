#!/usr/bin/env python3
"""절기 묵상: tools/season/절기묵상.txt 를 읽어 season.json 을 만듦.   실행:  python3 tools/build-season.py
원고 모양:  #묶음 이름|한 줄|이번 주에 해 볼 일   /   @제목|책 장 시작 절 끝 절|(둘째 본문)   /   *첫 화면에 보일 절(첫째 본문의 장)   /   문단들   /   ?나눌 질문   /   +기도
날짜는 적지 않음. 첫날이 재의 수요일(부활주일 46일 전)이고 홈페이지가 해마다 부활주일을 셈해 맞추므로 순서와 54일을 지킬 것.
큰따옴표 안의 말은 그날 본문(개역한글)에 그대로 있는지 대조함"""
import json, os, re, sys
os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
bare = lambda s: re.sub(r"[^가-힣0-9]", "", s)
weeks, days, bad, books = [], [], [], {}
def verses(ref):
    b, c, v, w = ref.split(); k = books.setdefault(b, json.load(open(f"krv/{b}.json", encoding="utf-8")))[int(c) - 1]
    nums = [int(re.match(r"\d+", str(y[0])).group()) for y in k]
    if not int(v) <= int(w) <= max(nums): bad.append(f"{ref} 절 번호가 없습니다")
    return "".join(y[1] for y, n in zip(k, nums) if int(v) <= n <= int(w))
for line in open("tools/season/절기묵상.txt", encoding="utf-8"):
    line = line.strip()
    if not line: continue
    m, x = line[0], line[1:]
    if m == "#": n, s, q = x.split("|"); weeks.append({"n": n, "s": s, "q": q})
    elif m == "@": t, *v = x.split("|"); days.append({"w": len(weeks) - 1, "t": t, "v": v, "p": []})
    elif m == "*": days[-1]["k"] = int(x)
    elif m == "?": days[-1]["q"] = x
    elif m == "+": days[-1]["a"] = x
    else: days[-1]["p"].append(line)
OTHER = ["십자가에 못 박게 하소서", "이것만 끝나면", "그때 계셨더라면"]
for i, d in enumerate(days, 1):
    body = bare("".join(verses(r) for r in d["v"]))
    if not (d["p"] and d.get("q") and d.get("a")): bad.append(f"{i}일 {d['t']}: 문단, 질문, 기도 가운데 빠진 것이 있습니다")
    b, c, v, w = d["v"][0].split()
    if not int(v) <= d.get("k", 0) <= int(w): bad.append(f"{i}일 {d['t']}: 첫 화면에 보일 절이 본문 밖입니다")
    for s in re.findall(r'"([^"]+)"', " ".join([*d["p"], d["q"]])):
        if bare(s) not in body and s not in OTHER: bad.append(f"{i}일 {d['t']}: 본문에 없는 인용 \"{s}\"")
if len(days) != 54 or [sum(d["w"] == i for d in days) for i in range(len(weeks))] != [4, 7, 7, 7, 7, 7, 7, 8]: bad.append("날 수가 54일(4, 7, 7, 7, 7, 7, 7, 8)이 아닙니다")
if bad: sys.exit("고칠 곳이 있습니다.\n- " + "\n- ".join(bad))
json.dump({"w": weeks, "d": days}, open("season.json", "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
print(f"season.json: {len(weeks)}묶음 {len(days)}일")
