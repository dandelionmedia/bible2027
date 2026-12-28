/* 설교 TV '김대동 목사' 목록(sermon-k.json)을 만드는 도구.
   분당 구미교회 홈페이지의 주일예배 게시판에서 설교 제목, 성경 본문, 날짜, 유튜브 영상 번호를 읽음.
   새 설교의 본문을 넣을 때 실행:  node tools/build-sermon-k.mjs  (그다음 index.html의 sermon-k.json?v= 번호를 올릴 것)
   본문을 읽는 규칙은 index.html의 것을 그대로 씀 */
import fs from "node:fs";
import path from "node:path";
import {fileURLToPath} from "node:url";

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), ".."), BOARD = "https://gumee.net/Board/Index/6?page=";
const app = fs.readFileSync(path.join(ROOT, "index.html"), "utf8");
const cut = (from, to) => { const a = app.indexOf(from), b = app.indexOf(to, a); if (a < 0 || b < 0) throw new Error(`index.html에서 '${from}'을(를) 찾지 못했습니다.`); return app.slice(a, b); };
/* GROUPS의 "창세기 창 50" 같은 표에서 books를 만들고, ALIAS부터 packS까지 가져옴 */
const {refs, packS} = Function(`${cut("const GROUPS = [", "\n];")}\n];
  let at = 0; const books = GROUPS.flatMap(([g, t]) => t.split(",").map(x => { const p = x.trim().split(" "), k = {name: p[0], ab: p[1], n: +p[2], g, at}; at += k.n; return k; }));
  if (books.length !== 66 || at !== 1189) throw new Error("성경 66권 목록이 맞지 않습니다.");
  ${cut("const ALIAS = {", "const openS =")}
  return {refs, packS};`)();

const plain = s => s.replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n)).replace(/&quot;/g, '"').replace(/&#x([\da-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16))).replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&").replace(/\s+/g, " ").trim();
const pick = (s, re) => { const m = re.exec(s); return m ? plain(m[1]) : ""; };
async function load(n) { const r = await fetch(BOARD + n); if (!r.ok) throw new Error(`게시판 ${n}쪽을 열지 못했습니다(${r.status}).`); return r.text(); }

const out = new Map(), odd = []; let last = 1;
for (let n = 1; n <= last; n++) {
  const s = await load(n); if (n === 1) { last = +pick(s, /class="page max[^"]*">(\d+)</) || +pick(s, /data-page_max="(\d+)"/); if (!last) throw new Error("게시판의 쪽수를 읽지 못했습니다."); }
  for (const b of s.split('sermon-box">').slice(1)) {
    const id = pick(b, /img\.youtube\.com\/vi\/([\w-]{11})\//), title = pick(b, /<h4>([\s\S]*?)<\/h4>/).replace(/^["“”']+|["“”']+$/g, "").trim();
    const verse = pick(b, /<h5>([\s\S]*?)<\/h5>/), day = pick(b, /sermon-date">([\s\S]*?)</), who = pick(b, /sermon-speaker">([\s\S]*?)</);
    if (!/^김대동/.test(who) && !/^김대?$/.test(who)) continue; // 이름이 잘려 적힌 글은 아래에서 유튜브 제목으로 확인
    const r = refs(verse.replace("사시기", "사사기")).slice(0, 4); if (!id || !r.length || !/^\d{4}-\d\d-\d\d$/.test(day)) { odd.push(["본문이나 영상 확인", id, day, title, verse, who]); continue; }
    if (!out.has(id)) out.set(id, [packS(id, "k", r, day.slice(2).replace(/-/g, "")), title, who]);
  }
}
/* 유튜브 제목에 다른 설교자가 적힌 영상과 비공개 영상은 뺌 */
const ids = [...out.keys()], skip = (id, why) => { const x = out.get(id); odd.push([why, id, x[1], x[2]]); out.delete(id); };
await Promise.all(Array.from({length: 8}, async () => {
  for (let id; (id = ids.pop());) {
    const r = await fetch("https://www.youtube.com/oembed?format=json&url=https://www.youtube.com/watch?v=" + id);
    if ([401, 403, 404].includes(r.status)) { skip(id, "볼 수 없는 영상이라 뺌"); continue; }
    if (!r.ok) throw new Error(`유튜브 확인에 실패했습니다(${r.status}).`);
    const t = (await r.json()).title, named = /설교\s*:/.test(t);
    if (named ? !t.includes("김대동") : !out.get(id)[2].startsWith("김대동")) skip(id, "설교자가 달라 뺌");
  }
}));
if (out.size < 300) throw new Error(`설교가 ${out.size}편뿐이라 저장하지 않았습니다.`);
fs.writeFileSync(path.join(ROOT, "sermon-k.json"), "[\n" + [...out.values()].map(([e, t]) => JSON.stringify([e, t])).join(",\n") + "\n]\n");
console.log(`설교 ${out.size}편을 sermon-k.json에 저장했습니다.`); odd.forEach(x => console.log(x.join(" | ")));
