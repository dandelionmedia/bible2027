/* CCM '새로 올라온 영상'(ccm-new.json)을 만드는 도구.
   index.html의 CCM 목록에 있는 유튜브 채널마다 최근 60일 안에 올라온 찬양 영상 하나를 고름.
   설교, 소식, 예고, 짧은 영상은 빼고, 홈페이지 안에서 재생할 수 있는 영상만 남김.
   할 때:  node tools/build-ccm-new.mjs */
import fs from "node:fs";
import path from "node:path";
import {fileURLToPath} from "node:url";

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), ".."), OUT = path.join(ROOT, "ccm-new.json"), DAYS = 60;
const app = fs.readFileSync(path.join(ROOT, "index.html"), "utf8"), CCM = JSON.parse(/^const CCM = (\[.*\]);$/m.exec(app)[1]);
const plain = s => s.replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n)).replace(/&quot;/g, '"').replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&").replace(/\s+/g, " ").trim();
const day = t => new Date(t + 9 * 36e5).toISOString().slice(2, 10).replace(/-/g, "");
/* 찬양이 아닌 영상과 예배 전체 실황의 제목 */
const NO = /^#|설교|말씀 ?묵상|브이로그|v-?log|홍보|모집|예고|티저|teaser|trailer|behind|비하인드|인터뷰|interview|다큐|토크|talk|podcast|sermon|message|devotional|tutorial|악기와 음색|북 ?리뷰|스케치|recap|story|breakdown|안내|출시|선공개|읽어주는|송리스트|오프닝 ?영상|연주곡|setlist|silent prayer|심포니|메세지|메시지|고백 \||간증|번개탄|현웃|집회|감사영상|tour!|hours of|순간 #|ephesians|days of jesus|worship wednesday|outreach|목요예배|정기예배|예배 실황|LIVE WORSHIP$|콘서트 ?(실황|\d)|\d+월 ?\d+일|full (album|length)|전곡|전체 ?듣기|모아듣기|playlist|playiist|\d+분|\bMR\b|instrumental|commercial|\?$|\?\?/i;
const TALK = /^(Alistair Begg|John Lennox)/; // 게티 채널에 올라오는 강연
const SKIP = ["Ufp3t5_kP3k"]; // 제목으로 가려지지 않아 직접 뺀 영상

async function get(url) {
  for (let i = 0; ; i++) {
    const r = await fetch(url).catch(() => null); if (r && r.ok) return r; if (r && [400, 401, 403, 404].includes(r.status) && i) return null;
    if (i > 3) throw new Error(`유튜브를 읽지 못했습니다(${r ? r.status : "연결 안 됨"}). ${url}`); await new Promise(ok => setTimeout(ok, 800 * (i + 1)));
  }
}
const now = Date.now(), todo = CCM.filter(c => /^UC.{22}$/.test(c[2])), found = [], quiet = [];
await Promise.all(Array.from({length: 6}, async () => {
  for (let c; (c = todo.shift());) {
    const r = await get("https://www.youtube.com/feeds/videos.xml?playlist_id=UULF" + c[2].slice(2)), xml = r ? await r.text() : "";
    const all = [...xml.matchAll(/<entry>[\s\S]*?<\/entry>/g)].map(([e]) => ({id: /<yt:videoId>(.*?)</.exec(e)[1], t: plain(/<title>(.*?)</.exec(e)[1]), at: Date.parse(/<published>(.*?)</.exec(e)[1])})).sort((a, b) => b.at - a.at);
    let ok = null;
    for (const v of all) {
      if (now - v.at > DAYS * 864e5) break; if (NO.test(v.t) || TALK.test(v.t) || SKIP.includes(v.id)) continue;
      if (await get("https://www.youtube.com/oembed?format=json&url=https://www.youtube.com/watch?v=" + v.id)) { ok = v; break; } // 다른 곳에서 재생을 막은 영상은 401
    }
    if (ok) found.push([c[0], ok.id, day(ok.at), ok.t, ok.at]); else quiet.push(`${c[0]}(${all[0] ? day(all[0].at) : "영상 없음"})`);
  }
}));
if (found.length < 20) throw new Error(`새 영상이 ${found.length}개뿐이라 바꾸지 않았습니다.`);
/* 채널 그림 주소. 받지 못한 곳은 지난번 것을 그대로 씀 */
let face = {}; try { face = JSON.parse(fs.readFileSync(OUT, "utf8")).f || {}; } catch {}
const chans = CCM.filter(c => /^UC.{22}$/.test(c[2])), names = new Set(chans.map(c => c[0])); Object.keys(face).forEach(n => { if (!names.has(n)) delete face[n]; });
await Promise.all(Array.from({length: 4}, async () => {
  for (let c; (c = chans.shift());) {
    try { const m = /<meta property="og:image" content="https:\/\/yt3\.googleusercontent\.com\/([^"=]+)=/.exec(await (await get("https://www.youtube.com/channel/" + c[2])).text()); if (m) face[c[0]] = m[1] + "=s176-c-k-c0x00ffffff-no-rj"; } catch {}
  }
}));
found.sort((a, b) => b[4] - a[4]);
fs.writeFileSync(OUT, `{"day":"${day(now)}","l":[\n${found.map(x => JSON.stringify(x.slice(0, 4))).join(",\n")}\n],"f":${JSON.stringify(face)}}\n`);
console.log(`새 영상 ${found.length}개를 적었습니다. 60일 안에 새 찬양 영상이 없는 곳 ${quiet.length}곳: ${quiet.join(", ")}`);
