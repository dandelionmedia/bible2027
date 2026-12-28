/* 올리기 전 검사: 합칠 때 남은 충돌 표시, 스크립트 문법 오류, BUILD와 version.txt 번호, JSON 파일을 봄. 하나라도 걸리면 실패로 끝남.
   실행:  node tools/check.mjs */
import {execFileSync} from "node:child_process";
import {existsSync, readFileSync} from "node:fs";
import vm from "node:vm";
process.chdir(new URL("..", import.meta.url).pathname);
const bad = [], read = f => readFileSync(f, "utf8");
const files = execFileSync("git", ["ls-files", "-z", "--cached", "--others", "--exclude-standard"], {encoding: "utf8"}).split("\0").filter(f => f && existsSync(f));

for (const f of files.filter(f => /\.(html|css|js|mjs|json|txt|md|yml|xml|webmanifest)$/.test(f))) {
  const text = read(f), at = text.search(/^(<{7}|>{7}|\|{7})( |$)/m);
  if (at >= 0) bad.push(`${f}:${text.slice(0, at).split("\n").length} 합칠 때 남은 충돌 표시가 있습니다.`);
  if (/\.(json|webmanifest)$/.test(f)) try { JSON.parse(text); } catch (e) { bad.push(`${f} JSON 형식이 잘못되었습니다: ${e.message}`); }
}
for (const f of files.filter(f => /^[^/]+\.html$/.test(f))) {
  const text = read(f);
  for (const m of text.matchAll(/<script([^>]*)>([\s\S]*?)<\/script>/g)) {
    if (/\bsrc=|json/.test(m[1])) continue;
    try { new vm.Script(m[2], {filename: f, lineOffset: text.slice(0, m.index).split("\n").length - 1}); }
    catch (e) { bad.push(`${String(e.stack).split("\n")[0]} 스크립트 문법 오류: ${e.message}`); }
  }
}
const builds = [...read("index.html").matchAll(/^const BUILD = "(\d+)"/gm)].map(m => m[1]), ver = read("version.txt").trim();
if (builds.length !== 1) bad.push(`index.html에 BUILD가 ${builds.length}개 있습니다. 1개여야 합니다.`);
else if (!/^\d{12}$/.test(ver) || builds[0] !== ver) bad.push(`BUILD(${builds[0]})와 version.txt(${ver})가 다릅니다.`);
try {
  const l = JSON.parse(read("updates.json"));
  l.forEach((x, i) => { if (!/^\d{12}$/.test(x[0]) || typeof x[1] !== "string" || !x[1] || x[0] > ver) bad.push(`updates.json ${i + 1}번째 줄의 번호나 글이 잘못되었습니다.`); });
} catch {}
if (bad.length) { console.error("올리면 안 됩니다.\n- " + bad.join("\n- ")); process.exit(1); }
console.log(`검사 통과 (BUILD ${ver})`);
