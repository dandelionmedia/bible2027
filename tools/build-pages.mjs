/* 성경 장별 줄거리(/bible/gen/1/), 찬송가(/hymn/장/), 성경인물(/person/번호/), 칼럼(/column/번호/) 개별 주소, 그리고 sitemap.xml을 만드는 도구.
   guide.json, hymn.json, people.json, roles.json, figures.json, apostles.json 이나 index.html의 HSUB, SIT, ERA 를 고친 뒤 실행:  node tools/build-pages.mjs
   만들어지는 bible/, hymn/, person/, column/ 폴더는 직접 고치지 말 것(다시 만들면 지워짐). 모양은 pages.css, 성경은 bible.css */
import fs from "node:fs";
import path from "node:path";
import {fileURLToPath} from "node:url";

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), ".."), SITE = "https://everydaybible.net";
const read = f => fs.readFileSync(path.join(ROOT, f), "utf8"), json = f => JSON.parse(read(f));
const app = read("index.html");
/* 목록은 index.html에 한 벌만 둠 */
const grab = (re, what) => { const m = re.exec(app); if (!m) throw new Error(`index.html에서 ${what}을(를) 찾지 못했습니다.`); return Function(`return (${m[1]})`)(); };
const GROUPS = grab(/^const GROUPS = (\[[\s\S]*?\n\]);/m, "GROUPS"), LEATHER = grab(/^const LEATHER = (\[[^\]]*\])/m, "LEATHER");
const HSUB = grab(/^const HSUB = (\[.*\]);$/m, "HSUB"), SIT = grab(/^const SIT = (\[.*\]);$/m, "SIT");
const ERA = grab(/^const ERA = (\[[^\]]*\])/m, "ERA"), CODES = grab(/^const CODES = (".*?"\.split\(" "\));$/m, "CODES");
const BOOKS = GROUPS.flatMap(g => g[1].split(",").map(x => x.split(" ")[0]));
const LISTS = grab(/^const FIG_LIST = (\{.*\});$/m, "FIG_LIST"), figSay = grab(/^const figSay = (.*);$/m, "figSay"), figPara = grab(/^const figPara = (.*);$/m, "figPara");
const FIG_IC = grab(/^const FIG_IC = (\{.*\});$/m, "FIG_IC"), ERA_C = grab(/^const ERA_C = (\[.*\]);$/m, "ERA_C"), figKey = grab(/^const figKey = (.*);$/m, "figKey");
(0, eval)(read("figart.js")); /* 인물 그림: figSpec, figArtNote */
if (BOOKS.length !== 66 || CODES.length !== 66) throw new Error("성경 66권 목록이 맞지 않습니다.");

const hymns = json("hymn.json"), people = json("people.json"), apos = json("apostles.json"), roles = json("roles.json"), more = json("figures.json");
const krv = CODES.map(c => json(`krv/${c}.json`));

const esc = s => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const num = n => n.toLocaleString("ko-KR");
const ext = (href, t, cls) => `<a${cls ? ` class="${cls}"` : ""} href="${esc(href)}" target="_blank" rel="noopener">${esc(t)}</a>`;
const crumbs = list => ({"@type": "BreadcrumbList", itemListElement: list.map(([name, url], i) => ({"@type": "ListItem", position: i + 1, name, item: SITE + url}))});

function page({url, title, desc, trail, main, data = [], script = "", css = ""}) {
  const ld = JSON.stringify({"@context": "https://schema.org", "@graph": [crumbs(trail), ...data]}).replace(/</g, "\\u003c");
  const here = p => url.startsWith(p) ? ' aria-current="true"' : "";
  const html = `<!DOCTYPE html>
<html lang="ko">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${SITE}${url}">
<meta name="theme-color" content="#ffffff">
<script>(()=>{let m="auto";try{m=localStorage.getItem("eb-theme")||m}catch{}const d=m==="auto"?matchMedia("(prefers-color-scheme: dark)").matches:m==="dark";document.documentElement.dataset.theme=d?"dark":"light";if(d)document.querySelector("meta[name=theme-color]").content="#10130f"})()</script>
<link rel="icon" href="/favicon.ico" sizes="16x16 32x32 48x48">
<link rel="icon" type="image/png" sizes="192x192" href="/cover-192.png">
<link rel="apple-touch-icon" sizes="180x180" href="/cover-180.png">
<meta property="og:type" content="website">
<meta property="og:locale" content="ko_KR">
<meta property="og:site_name" content="EVERYDAY BIBLE">
<meta property="og:url" content="${SITE}${url}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:image" content="${SITE}/og.jpg">
<meta name="twitter:card" content="summary_large_image">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Marcellus&family=Noto+Sans+KR:wght@400;500;700&family=Noto+Serif+KR:wght@400..700&display=swap">
<link rel="stylesheet" href="/pages.css?v=2">${[css].flat().filter(Boolean).map(c => `\n<link rel="stylesheet" href="${c}">`).join("")}
<script type="application/ld+json">${ld}</script>
</head>
<body>
<header><div class="wrap"><a class="logo" href="/">EVERYDAY BIBLE</a><nav aria-label="메뉴"><a href="/bible/"${here("/bible/")}>성경</a><a href="/hymn/"${here("/hymn/")}>찬송가</a><a href="/person/"${here("/person/")}>성경인물</a>${url.startsWith("/column/") ? `<a href="/column/"${here("/column/")}>칼럼</a>` : ""}</nav></div></header>
<main class="wrap">
<p class="crumb">${trail.map(([t, u], i) => i < trail.length - 1 ? `<a href="${u}">${esc(t)}</a>` : `<span>${esc(t)}</span>`).join(" › ")}</p>
${main}
<aside><h2>2027년, 성경 66권을 함께 읽습니다</h2><p>하루 서너 장씩 335일 동안 읽고, 읽은 날을 달력에 남깁니다.</p><a class="btn" href="/">EVERYDAY BIBLE 열기</a></aside>
</main>
<footer><div class="wrap"><a href="/">처음 화면</a><a href="/bible/">성경 장별 줄거리</a><a href="/hymn/">찬송가 645장</a><a href="/person/">성경인물</a><a href="/privacy.html">개인정보처리방침</a><p>© 2026 유쌤클래스 · 민들레미디어</p></div></footer>
${script}</body>
</html>
`;
  const dir = path.join(ROOT, url); fs.mkdirSync(dir, {recursive: true}); fs.writeFileSync(path.join(dir, "index.html"), html); urls.push(url);
}
const urls = ["/", "/privacy.html"], missing = [];
for (const d of ["bible", "hymn", "person", "column"]) fs.rmSync(path.join(ROOT, d), {recursive: true, force: true});

/* ---------- 찬송가 ---------- */
const subs = HSUB.flatMap(([g, a, b, t]) => { if (!t) return [[g, a, b, g]]; const x = t.split(" "), l = []; for (let i = 0; i < x.length; i += 2) l.push([x[i].replace(/_/g, " "), +x[i + 1], i + 3 < x.length ? +x[i + 3] - 1 : b, g]); return l; });
const hLink = n => `<a href="/hymn/${n}/"><i>${n}장</i> ${esc(hymns[n - 1][0])}</a>`;
const VIDEO = `<script>document.querySelector(".play").onclick=e=>{const b=e.currentTarget,f=document.createElement("iframe");f.src="https://www.youtube.com/embed/"+b.dataset.id+"?autoplay=1&playsinline=1&rel=0";f.title=b.getAttribute("aria-label");f.allow="autoplay; encrypted-media; picture-in-picture; fullscreen";f.referrerPolicy="strict-origin-when-cross-origin";f.allowFullscreen=true;b.replaceWith(f)}</script>\n`;
const HSRC = `<p class="fine">반주 영상은 유튜브 채널 ${ext("https://www.youtube.com/@CMR-kr", "크리스찬 뮤직 라디오")}에서 재생됩니다. 가사와 악보는 한국찬송가공회의 저작물이라 이 홈페이지에 싣지 않고, 영상과 검색으로 연결합니다.</p>`;
hymns.forEach(([t, id], i) => {
  const n = i + 1, name = `새찬송가 ${n}장 ${t}`, [sub, a, b, group] = subs.find(s => n >= s[1] && n <= s[2]);
  const topic = sub === group ? group : `${group}, ${sub}`, sit = SIT.map((s, k) => [...s, k]).filter(s => s[2].includes(n));
  const near = []; for (let d = 1; near.length < 8 && d <= b - a; d++) { if (n + d <= b) near.push(n + d); if (near.length < 8 && n - d >= a) near.push(n - d); } near.sort((x, y) => x - y);
  page({
    url: `/hymn/${n}/`, title: `${name} | 반주 영상, 악보 찾기 - EVERYDAY BIBLE`,
    desc: `찬송가 ${n}장 '${t}' 반주 영상을 보며 부르고 악보를 찾아볼 수 있습니다. 주제: ${topic}.${sit.length ? ` ${sit.map(s => s[1]).slice(0, 3).join(", ")} 부르기 좋은 찬송입니다.` : ""}`,
    trail: [["처음", "/"], ["찬송가", "/hymn/"], [`${n}장`, `/hymn/${n}/`]],
    data: [{"@type": "MusicComposition", name: t, alternateName: [`찬송가 ${n}장`, `새찬송가 ${n}장`], inLanguage: "ko", genre: "찬송가", url: `${SITE}/hymn/${n}/`}],
    script: VIDEO,
    main: `<h1><small>새찬송가 ${n}장</small>${esc(t)}</h1>
<div class="video"><button type="button" class="play" data-id="${esc(id)}" aria-label="${esc(name)} 반주 영상 재생"><img src="https://i.ytimg.com/vi/${esc(id)}/hqdefault.jpg" alt="" width="480" height="360"><span>반주 영상 재생</span></button></div>
<div class="row"><a class="btn" href="/#hymn-${n}">홈페이지에서 열기</a>${ext("https://search.naver.com/search.naver?where=image&query=" + encodeURIComponent(name + " 악보"), "악보 보기 (네이버)")}${ext("https://www.youtube.com/results?search_query=" + encodeURIComponent(name), "노래로 듣기 (유튜브)")}${ext("https://www.youtube.com/watch?v=" + id, "반주 영상 유튜브에서 열기")}</div>
<p class="fine">홈페이지에서 로그인하면 자주 부르는 찬송을 '내 찬송'에 담아 둘 수 있습니다.</p>
<dl><dt>찬송가 번호</dt><dd>새찬송가 ${n}장</dd><dt>주제</dt><dd><a href="/hymn/#h${a}">${esc(topic)} (${a}~${b}장)</a></dd>${sit.length ? `<dt>부르기 좋은 때</dt><dd>${sit.map(s => `<a href="/hymn/#s${s[3]}">${esc(s[1])}</a>`).join(", ")}</dd>` : ""}</dl>
<div class="pn">${n > 1 ? `<a rel="prev" href="/hymn/${n - 1}/">‹ ${n - 1}장 ${esc(hymns[i - 1][0])}</a>` : "<span></span>"}${n < hymns.length ? `<a rel="next" href="/hymn/${n + 1}/">${n + 1}장 ${esc(hymns[n][0])} ›</a>` : ""}</div>
${near.length ? `<h2>같은 주제의 찬송</h2>\n<ul class="list">${near.map(x => `<li>${hLink(x)}</li>`).join("")}</ul>` : ""}
${HSRC}`
  });
});
page({
  url: "/hymn/", title: "새찬송가 645장 전체 목록 | 장 번호, 제목, 주제별 찬송 - EVERYDAY BIBLE",
  desc: "새찬송가 1장부터 645장까지 번호와 제목을 주제별로 모았습니다. 심방, 결혼, 장례, 새해처럼 상황에 맞는 찬송도 찾고 반주 영상에 맞춰 부를 수 있습니다.",
  trail: [["처음", "/"], ["찬송가", "/hymn/"]],
  main: `<h1>새찬송가 645장 전체 목록</h1>
<p>찬송을 누르면 반주 영상이 있는 페이지가 열립니다. 제목으로 찾으려면 <a href="/#hymn">찬송가 찾기</a>를 이용하세요.</p>
<h2>주제로 찾기</h2><p class="jump">${subs.map(s => `<a href="#h${s[1]}">${esc(s[0])}</a>`).join("")}</p>
<h2>상황으로 찾기</h2><p class="jump">${SIT.map((s, k) => `<a href="#s${k}">${esc(s[0])}</a>`).join("")}</p>
${subs.map(([t, a, b, g]) => `<h2 id="h${a}">${esc(t === g ? t : `${g}: ${t}`)} <small>${a}~${b}장</small></h2>\n<ul class="list">${Array.from({length: b - a + 1}, (_, k) => `<li>${hLink(a + k)}</li>`).join("")}</ul>`).join("\n")}
${SIT.map(([, u, l], k) => `<h2 id="s${k}">${esc(u)} 부르기 좋은 찬송</h2>\n<ul class="list">${l.map(n => `<li>${hLink(n)}</li>`).join("")}</ul>`).join("\n")}
${HSRC}`
});

/* ---------- 성경인물 ----------
   번호는 people.json의 순서이고 홈페이지의 #fig-번호와 같음. 그래서 people.json 중간에 사람을 끼워 넣지 말고 끝에 더할 것.
   한두 구절에 이름만 나오는 사람은 내용이 너무 적어 따로 만들지 않음. 같은 조건이 index.html의 hasPage에도 있음 */
const refsOf = p => p[9] ? p[9].split(";").flatMap(b => { const [k, l] = b.split(":"); return l.split(",").map(r => { const [c, v] = r.replace("-", "").split("."); return [+k, +c, +v, r.endsWith("-")]; }); }) : [];
const refs = people.map(refsOf), hasPage = i => !!people[i][11] || refs[i].length >= 3;
const ids = people.map((_, i) => i).filter(hasPage), byName = {}; people.forEach((p, i) => (byName[p[0]] = byName[p[0]] || []).push(i));
const pHref = i => hasPage(i) ? `/person/${i}/` : `/#fig-${i}`, unit = k => BOOKS[k] === "시편" ? "편" : "장";
const inVerse = (n, v) => { const [a, b] = String(n).split(/[-~]/).map(Number); return v >= a && v <= (b || a); };
const mark = (t, names) => t.split(new RegExp(`(${names.map(n => n.replace(/ /g, "\\s?")).sort((a, b) => b.length - a.length).join("|")})`)).map((x, i) => i % 2 ? `<mark>${esc(x)}</mark>` : esc(x)).join("");
const PSRC = `<p class="fine">인물 그림은 실제 모습이 아니라 성경에 나오는 일과 신분을 바탕으로 상상해 그린 그림입니다. 본문은 대한성서공회의 성경전서 개역한글판입니다(저작재산권 보호기간 만료). 구절 위치와 가족 관계는 STEPBible.org의 ${ext("https://github.com/STEPBible/STEPBible-Data", "TIPNR 자료")}(Tyndale House, ${ext("https://creativecommons.org/licenses/by/4.0/deed.ko", "CC BY 4.0")})를 바탕으로 한글 이름을 맞추고 설명을 새로 썼습니다.</p>`;
const made = json("figart.json"), pic = i => figSpec(i, people[i], figKey(roles, i), made), ART = `<script defer src="/figart.js?v=1"></script>\n`;
const seal = i => `<span class="fg-seal fg-pic" data-art="${pic(i)}"><svg class="fg-ic" viewBox="0 0 24 24" aria-hidden="true"><path d="${FIG_IC[figKey(roles, i)]}"/></svg></span>`, tint = i => `style="--c:${ERA_C[people[i][3]] || "#5b6152"}"`, H = (t, s) => `<h2 class="fg-h">${t}${s ? `<small>${s}</small>` : ""}</h2>`;
const pName = i => i === 2683 ? "야곱 (이스라엘)" : people[i][0];
const pCard = (i, name, text) => { const k = figKey(roles, i), t = [ERA[people[i][3]], k !== "etc" && k !== "jes" && (k === "king" ? "왕" : roles.find(r => r.k === k).t), `${num(refs[i].length)}구절`].filter(Boolean); return `<li><a class="fg-card" ${tint(i)} href="${pHref(i)}">${seal(i)}<b>${esc(name)}</b><span>${esc(text)}</span><em>${t.map(x => `<i>${esc(x)}</i>`).join("")}</em></a></li>`; };
const kin = (l, me = "") => `<div class="fg-kin">${me}${l.map(n => `<a href="${pHref(n)}"><b>${esc(pName(n))}</b>${people[n][6] ? `<small>${esc(people[n][6])}</small>` : ""}</a>`).join("")}</div>`;
const family = i => {
  const [p, s, m, k] = people[i][8].map(l => [...new Set(l)].filter(n => people[n] && n !== i)), gen = (t, l) => l.length ? `<div class="fg-gen"><i>${t}</i>${kin(l)}</div>` : "";
  return p.length || s.length || m.length || k.length ? `${H("가족 관계")}<div class="fg-fam">${gen("부모", p)}<div class="fg-gen fg-self"><i>${m.length ? "본인과 배우자" : "본인"}</i>${kin(m, `<span class="fg-me"><b>${esc(pName(i))}</b></span>`)}${s.length ? `<div class="fg-sib"><i>형제자매</i>${kin(s)}</div>` : ""}</div>${gen("자녀", k)}</div>` : "";
};
const titles = {};
ids.forEach(i => {
  const p = people[i], [name, en, , era, tribe, alias, label, bio] = p, r = refs[i], names = [name, ...alias], cnt = new Map(); r.forEach(x => cnt.set(x[0], (cnt.get(x[0]) || 0) + 1));
  const shown = i === 2683 ? "야곱 (이스라엘)" : name; let title = `성경인물 ${shown}${label ? `, ${label}` : ""}`; if (titles[title]) title += ` (${BOOKS[r[0][0]]} ${r[0][1]}${unit(r[0][0])})`; if (titles[title]) title += ` ${en} ${i}`; titles[title] = 1;
  const all = r.length <= 12, seen = new Set(), show = all ? r : r.filter(x => !seen.has(x[0]) && seen.add(x[0])).slice(0, 12);
  const verses = show.map(([k, c, v, al]) => { const y = (krv[k][c - 1] || []).find(([n]) => inVerse(n, v)); if (!y) { missing.push(`${name} ${BOOKS[k]} ${c}:${v}`); return ""; } return `<li><p>${mark(y[1], names)}</p><cite><a href="/#bible-${CODES[k]}-${c}-${v}">${BOOKS[k]} ${c}${unit(k)} ${v}절</a>${al ? " (이 번역에는 다른 표기나 다른 말로 나옵니다)" : ""}</cite></li>`; }).join("");
  const rows = []; if (alias.length && !apos.some(x => x.id === i)) rows.push(["다른 이름", esc(alias.join(", "))]); if (era >= 0) rows.push(["시대", ERA[era]]); if (tribe) rows.push(["지파, 민족", esc(tribe)]);
  const rs = roles.filter(x => x.g.some(g => g[1].includes(i))); if (rs.length) rows.push(["역할", rs.map(x => `<a href="/#fig-${x.k}">${esc(x.t)}</a>`).join(", ")]);
  rows.push(["성경에 나오는 곳", `${num(r.length)}구절`]);
  const a = apos.find(x => x.id === i), same = byName[name].filter(n => n !== i);
  const rg = ([k, c, v, w]) => `${BOOKS[k]} ${c}:${v}${w > v ? "~" + w : ""}`;
  const way = e => `${H("성경에 나오는 중요한 장면")}<ol class="fg-way">${e.map(e => `<li><span>${esc(e[4])}</span><a href="/#bible-${CODES[e[0]]}-${e[1]}-${e[2]}${e[3] > e[2] ? "-" + e[3] : ""}">${rg(e)}</a></li>`).join("")}</ol>`;
  const teach = t => t ? `<div class="fg-teach"><h2>우리에게 주는 가르침</h2><p>${esc(t)}</p></div>` : "", note = (h, t) => t ? `${H(h)}<div class="fg-note"><p>${esc(t)}</p><p class="fg-hint">성경 본문이 아니라 뒤에 전해지거나 학자들이 짐작하는 내용입니다.</p></div>` : "";
  const d = more[i], tale = a ? `<dl class="fg-info">${a.i.map(([t, x]) => `<dt>${esc(t)}</dt><dd>${esc(x)}</dd>`).join("")}</dl>\n${a.s.map(([t, x]) => `${H(esc(t))}<p class="fg-p">${esc(x)}</p>`).join("\n")}\n${way(a.e)}` : d ? way(d.e) : "";
  const end = a ? note("마지막과 교회 전승", a.l) + teach(a.g) : d ? note("전승과 해석", d.l) + teach(d.g) : "";
  page({
    url: `/person/${i}/`, css: "/figure.css?v=3", script: ART, title: `${title} - EVERYDAY BIBLE`,
    desc: `성경인물 ${name}${en ? `(${en})` : ""}. ${bio} 가족과 시대, 성경에 나오는 ${num(r.length)}구절을 찾아볼 수 있습니다.`,
    trail: [["처음", "/"], ["성경인물", "/person/"], [name, `/person/${i}/`]],
    data: [{"@type": "Person", name, alternateName: [en, ...alias].filter(Boolean), description: [label, bio].filter(Boolean).join(". "), url: `${SITE}/person/${i}/`}],
    main: `<div class="fg-cov" ${tint(i)}>${seal(i)}<h1>${esc(shown)}${en ? `<small>${esc(en)}</small>` : ""}</h1>${label || a ? `<p>${esc(a ? a.t : label)}</p>` : ""}<p class="fg-say">${figArtNote(pic(i), !!made[i])}</p></div>
<dl class="fg-facts">${rows.map(([t, x]) => `<div><dt>${t}</dt><dd>${x}</dd></div>`).join("")}</dl>
<div class="fg-story">${(d ? figPara(d.s) : [bio, figSay(name, r, k => BOOKS[k], LISTS)]).filter(Boolean).map(t => `<p>${esc(t)}</p>`).join("\n")}</div>
${tale}
${family(i)}
${end}
${H("성경에 나오는 곳", `${num(r.length)}구절`)}
<p>${[...cnt].map(([k, n]) => `${BOOKS[k]} ${n}`).join(", ")}</p>
${p[10] ? '<p class="fine">이 이름은 지파, 민족, 나라를 가리키는 구절도 함께 셌습니다.</p>\n' : ""}${all ? "" : `<p class="fine">${cnt.size > show.length ? `앞에서부터 ${show.length}권에서 ` : ""}책마다 처음 나오는 구절입니다.</p>\n`}<ol class="vs">${verses}</ol>
<div class="row"><a class="btn" href="/#fig-${i}">${all ? "홈페이지에서 앞뒤 본문까지 보기" : `홈페이지에서 ${num(r.length)}구절 모두 보기`}</a></div>
${same.length ? `${H("이름이 같은 다른 인물")}<ul class="fg-list fg-two">${same.map(n => pCard(n, pName(n), people[n][6])).join("")}</ul>` : ""}
${PSRC}`
  });
});
const CHO = [..."ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ"], cho = t => CHO[Math.floor((t.charCodeAt(0) - 44032) / 588)] || "", groups = {};
[...ids].sort((a, b) => people[a][0].localeCompare(people[b][0], "ko") || refs[b].length - refs[a].length).forEach(i => (groups[cho(people[i][0])] = groups[cho(people[i][0])] || []).push(i));
const keys = Object.keys(groups);
page({
  url: "/person/", css: "/figure.css?v=3", script: ART, title: `성경인물 사전 | 이름으로 찾는 성경 속 인물 ${num(ids.length)}명 - EVERYDAY BIBLE`,
  desc: `아브라함, 모세, 다윗, 룻, 베드로, 바울까지 성경인물 ${num(ids.length)}명의 설명과 가족, 시대, 성경에 나오는 구절을 가나다순으로 찾아봅니다.`,
  trail: [["처음", "/"], ["성경인물", "/person/"]],
  main: `<h1>성경인물 사전</h1>
<p>주요 인물과 성경에 세 구절 이상 나오는 인물 ${num(ids.length)}명을 가나다순으로 모았습니다. 이름이 나오는 ${num(people.length)}명 전체는 <a href="/#fig">성경인물 찾기</a>에 있습니다.</p>
${H("예수님의 열두 제자")}<ul class="fg-list fg-two">${apos.map(a => pCard(a.id, a.n, a.t)).join("")}</ul>
${H("역할로 찾기")}<p class="jump">${roles.map(r => `<a href="/#fig-${r.k}">${esc(r.t)}</a>`).join("")}</p>
${H("첫소리로 찾기")}<p class="jump">${keys.map((k, n) => `<a href="#k${n}">${k}</a>`).join("")}</p>
${keys.map((k, n) => `<h2 class="fg-h" id="k${n}">${k}</h2>\n<ul class="fg-list fg-two">${groups[k].map(i => pCard(i, pName(i), people[i][6])).join("")}</ul>`).join("\n")}
${PSRC}`
});

/* ---------- 성경 장별 줄거리 ----------
   글은 guide.json(원고는 tools/guide/), 본문은 krv/. 주소는 /bible/책 약자/장/ 이고 약자는 CODES를 소문자로 쓴 것.
   guide.json의 장마다 [제목, 줄거리, [[인물 번호, 이름]], [낱말 번호], [묵상 질문]]. 묵상 질문은 없어도 됨 */
const gil = json("guide.json"), BCSS = ["/figure.css?v=3", "/bible.css?v=1"];
const gOf = BOOKS.map(b => GROUPS.findIndex(g => g[1].split(",").some(x => x.split(" ")[0] === b))), bHref = (k, c) => `/bible/${CODES[k].toLowerCase()}/${c ? c + "/" : ""}`, chT = (k, c) => `${BOOKS[k]} ${c}${unit(k)}`, bTint = k => `style="--c:${LEATHER[gOf[k]]}"`;
const BSRC = `<p class="fine">줄거리와 책 소개는 AI가 성경 본문을 바탕으로 쓴 글이며, 교회나 목회자의 공식 해설이 아닙니다. 본문은 대한성서공회의 성경전서 개역한글판입니다(저작재산권 보호기간 만료).</p>`;
const flat = []; CODES.forEach((code, k) => { if (!gil.b[k] || (gil.c[code] || []).length !== krv[k].length) throw new Error(`guide.json의 ${BOOKS[k]} 장 수가 본문과 다릅니다.`); krv[k].forEach((_, i) => flat.push([k, i + 1])); });
const chLi = (k, c) => { const [t, s] = gil.c[CODES[k]][c - 1]; return `<li><a href="${bHref(k, c)}"><i>${c}${unit(k)}</i><b>${esc(t)}</b><span>${esc(s)}</span></a></li>`; };
flat.forEach(([k, c], n) => {
  const code = CODES[k], [t, s, who, ws, qs] = gil.c[code][c - 1], [bt, bs, tip] = gil.b[k], vs = krv[k][c - 1], name = chT(k, c), url = bHref(k, c), prev = flat[n - 1], next = flat[n + 1];
  const near = [prev, next].filter(x => x && x[0] === k), lastV = String(vs[vs.length - 1][0]).split(/[-~]/).pop();
  page({
    url, css: BCSS, title: `${name} 줄거리와 본문 | ${t} - EVERYDAY BIBLE`, desc: `${name} 줄거리: ${s} ${who.length ? "나오는 인물과 " : ""}개역한글 본문 ${lastV}절을 함께 읽습니다.`,
    trail: [["처음", "/"], ["성경", "/bible/"], [BOOKS[k], bHref(k)], [`${c}${unit(k)}`, url]],
    data: [{"@type": "Chapter", name: `${name} ${t}`, headline: `${name} 줄거리`, abstract: s, position: c, inLanguage: "ko", url: SITE + url, isPartOf: {"@type": "Book", name: BOOKS[k], url: SITE + bHref(k)}}],
    main: `<div class="fg-cov bp-cov" ${bTint(k)}><h1>${name}<small>${esc(t)}</small></h1></div>
${H(`${name} 줄거리`)}<p class="bp-sum">${esc(s)}</p>
${who.length ? `${H("나오는 인물")}<ul class="bp-who">${who.map(([i, w]) => `<li><a href="${pHref(i)}"><b>${esc(w)}</b>${people[i][6] ? `<span>${esc(people[i][6])}</span>` : ""}</a></li>`).join("")}</ul>` : ""}
${ws.length ? `${H("어려운 낱말")}<dl>${ws.map(i => `<dt>${esc(gil.w[i][0])}</dt><dd>${esc(gil.w[i][1])}</dd>`).join("")}</dl>` : ""}
${Array.isArray(qs) && qs.length ? `${H("묵상 질문")}<ol class="bp-q">${qs.map(q => `<li>${esc(q)}</li>`).join("")}</ol>` : ""}
${H(`${name} 본문`, "개역한글")}<ol class="bp-vs">${vs.map(([v, x]) => `<li id="v${parseInt(v)}"><b>${v}</b><p>${esc(x)}</p></li>`).join("")}</ol>
<div class="row"><a class="btn" href="/#bible-${code}-${c}">홈페이지에서 이 ${unit(k)} 읽기</a></div>
${near.length ? `${H("앞뒤 이야기")}<ul class="list bp-ch">${near.map(([a, b]) => chLi(a, b)).join("")}</ul>` : ""}
${H(`${BOOKS[k]}: ${esc(bt)}`)}<p class="fg-p">${esc(bs)}</p><p class="fg-p">${esc(tip)}</p>
<p class="row"><a href="${bHref(k)}">${krv[k].length > 1 ? `${BOOKS[k]} ${krv[k].length}${unit(k)} 줄거리 모두 보기` : `${BOOKS[k]} 소개 보기`}</a></p>
<div class="pn">${prev ? `<a rel="prev" href="${bHref(...prev)}">‹ ${chT(...prev)}</a>` : "<span></span>"}${next ? `<a rel="next" href="${bHref(...next)}">${chT(...next)} ›</a>` : ""}</div>
${BSRC}`
  });
});
CODES.forEach((code, k) => {
  const [bt, bs, tip] = gil.b[k], n = krv[k].length, u = unit(k);
  page({
    url: bHref(k), css: BCSS, title: `${BOOKS[k]} 줄거리 | ${n > 1 ? `1${u}부터 ${n}${u}까지 ${u}별 요약` : "한 장 요약과 본문"} - EVERYDAY BIBLE`, desc: `${BOOKS[k]}, ${bt}. ${bs}`,
    trail: [["처음", "/"], ["성경", "/bible/"], [BOOKS[k], bHref(k)]],
    data: [{"@type": "Book", name: BOOKS[k], abstract: bs, inLanguage: "ko", url: SITE + bHref(k), isPartOf: {"@type": "Book", name: "성경전서 개역한글판"}}],
    main: `<div class="fg-cov bp-cov" ${bTint(k)}><h1>${BOOKS[k]}<small>${esc(bt)}</small></h1><p>${esc(GROUPS[gOf[k]][0])}, 모두 ${n}${u}</p></div>
${H(`${BOOKS[k]}는 어떤 책인가요`.replace(/^(.*)는 어떤/, (_, b) => `${b}${(b.charCodeAt(b.length - 1) - 44032) % 28 ? "은" : "는"} 어떤`))}<p class="fg-p">${esc(bs)}</p>
${H("읽는 요령")}<p class="fg-p">${esc(tip)}</p>
${H(`${u}별 줄거리`, `${n}${u}`)}<ul class="list bp-ch">${krv[k].map((_, i) => chLi(k, i + 1)).join("")}</ul>
<div class="pn">${k ? `<a rel="prev" href="${bHref(k - 1)}">‹ ${BOOKS[k - 1]}</a>` : "<span></span>"}${k < 65 ? `<a rel="next" href="${bHref(k + 1)}">${BOOKS[k + 1]} ›</a>` : ""}</div>
${BSRC}`
  });
});
page({
  url: "/bible/", css: BCSS, title: `성경 66권 장별 줄거리 | 창세기부터 요한계시록까지 ${num(flat.length)}장 요약 - EVERYDAY BIBLE`,
  desc: `창세기 1장부터 요한계시록 22장까지 성경 ${num(flat.length)}장의 줄거리를 쉬운 말로 짧게 정리했습니다. 나오는 인물, 어려운 낱말, 개역한글 본문도 함께 봅니다.`,
  trail: [["처음", "/"], ["성경", "/bible/"]],
  main: `<h1>성경 66권 장별 줄거리</h1>
<p>책을 누르면 책 소개와 장마다의 줄거리가 나옵니다. 장을 누르면 나오는 인물, 어려운 낱말, 본문까지 볼 수 있습니다.</p>
${GROUPS.map((g, i) => `${H(esc(g[0]))}<ul class="bp-bk" style="--c:${LEATHER[i]}">${BOOKS.map((b, k) => gOf[k] === i ? `<li><a href="${bHref(k)}"><b>${b}</b><span>${esc(gil.b[k][0])}</span><i>${krv[k].length}${unit(k)}</i></a></li>` : "").join("")}</ul>`).join("\n")}
${BSRC}`
});

/* ---------- AI시대 신앙생활 칼럼 ----------
   columns.json 가운데 여는 날(d)이 된 것만 만듦. 번호는 순서이고 홈페이지의 #column-번호와 같음 */
const today = new Date(Date.now() + 9 * 36e5).toISOString().slice(0, 10), kDay = d => { const [y, m, n] = d.split("-").map(Number); return `${y}년 ${m}월 ${n}일`; };
const cols = json("columns.json").map((x, i) => ({...x, n: i + 1})).filter(x => x.d <= today).sort((a, b) => a.d < b.d ? -1 : a.d > b.d ? 1 : a.n - b.n), last = cols[cols.length - 1];
const CSRC = `<p class="fine">이 칼럼은 AI가 쓴 글이며, 교회나 목회자의 공식 의견이 아닙니다. 성경 본문은 대한성서공회의 성경전서 개역한글판입니다(저작재산권 보호기간 만료).</p>`;
const CCSS = "/column.css?v=1";
const cLink = x => `<a href="/column/${x.n}/">${esc(x.t)} <span>${kDay(x.d)}</span></a>`;
cols.forEach((x, i) => {
  const [b, c, v, w = v] = x.v.split(" "), k = CODES.indexOf(b), verse = krv[k][c - 1].filter(([n]) => parseInt(n) >= +v && parseInt(n) <= +w).map(y => y[1]).join(" "), name = `${BOOKS[k]} ${c}:${v}${w !== v ? "~" + w : ""}`;
  if (!verse) missing.push(`칼럼 ${x.n} ${name}`);
  page({
    url: `/column/${x.n}/`, title: `${x.t} | AI시대 신앙생활 - EVERYDAY BIBLE`, desc: `${x.s} ${name} 말씀과 함께 읽는 AI시대 신앙생활 칼럼입니다.`,
    trail: [["처음", "/"], ["AI시대 신앙생활", "/column/"], [x.t, `/column/${x.n}/`]],
    data: [{"@type": "Article", headline: x.t, description: x.s, datePublished: x.d, inLanguage: "ko", articleSection: x.k, image: `${SITE}/og.jpg`, url: `${SITE}/column/${x.n}/`, author: {"@type": "Organization", name: "EVERYDAY BIBLE", url: SITE}}],
    css: CCSS,
    main: `<h1><small>${esc(x.k)}</small>${esc(x.t)}</h1>
<p class="lead">${esc(x.s)}</p>
<p class="date">${kDay(x.d)}</p>
<ul class="vs"><li><p>${esc(verse)}</p><cite><a href="/#bible-${b}-${c}-${v}${w !== v ? "-" + w : ""}">${name} 앞뒤 말씀 읽기</a></cite></li></ul>
${x.p.map(y => `<p class="bd">${esc(y)}</p>`).join("\n")}
<div class="todo"><h2>오늘 해 볼 일</h2><p>${esc(x.q)}</p></div>
${x.r ? `<p class="fine">자료: ${x.r.map(([n, u]) => ext(u, n)).join(", ")}</p>` : ""}
<div class="row"><a class="btn" href="/#column">칼럼 모두 보기</a></div>
<div class="pn">${i ? `<a rel="prev" href="/column/${cols[i - 1].n}/">‹ ${esc(cols[i - 1].t)}</a>` : "<span></span>"}${cols[i + 1] ? `<a rel="next" href="/column/${cols[i + 1].n}/">${esc(cols[i + 1].t)} ›</a>` : ""}</div>
${CSRC}`
  });
});
if (last) page({
  url: "/column/", title: "AI시대 신앙생활 | AI 시대를 사는 그리스도인을 위한 칼럼 - EVERYDAY BIBLE",
  desc: "딥페이크와 가짜뉴스 분별, AI와 기도, 설교, 자녀 교육, 일터까지 AI 시대를 사는 기독교인이 알아야 할 이야기를 성경 말씀과 함께 짧은 칼럼으로 전합니다.",
  trail: [["처음", "/"], ["AI시대 신앙생활", "/column/"]],
  css: CCSS,
  main: `<h1>AI시대 신앙생활</h1>
<p>AI 시대를 사는 그리스도인이 함께 생각할 이야기를 칼럼으로 전합니다.</p>
${[...new Set(cols.map(x => x.k))].map(k => `<h2>${esc(k)}</h2>\n<ul class="list">${cols.filter(x => x.k === k).reverse().map(x => `<li>${cLink(x)}</li>`).join("")}</ul>`).join("\n")}
${CSRC}`
});

fs.writeFileSync(path.join(ROOT, "sitemap.xml"), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map(u => `  <url><loc>${SITE}${u}</loc></url>`).join("\n")}\n</urlset>\n`);
console.log(`성경 ${flat.length}장, 찬송가 ${hymns.length}장, 성경인물 ${ids.length}명, 칼럼 ${cols.length}편, sitemap ${urls.length}개 주소`);
if (missing.length) console.warn("본문을 찾지 못한 구절:", missing.length, missing.slice(0, 20));
