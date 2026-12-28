/* 매일 성경읽기 알림: 알림을 화면에 띄우고, 누르면 홈페이지를 엽니다. 화면이나 파일을 저장(캐시)해 두지 않으므로 홈페이지 새 버전에는 영향이 없습니다.
   오늘 읽을 말씀은 홈페이지가 이 기기에 적어 둔 표(eb-alarm)에서 찾습니다. */
const HOME = new URL("./", self.location).href;
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", e => e.waitUntil(self.clients.claim()));
async function reading(date) {
  try { const r = await (await caches.open("eb-alarm")).match("plan.json"); return r ? String((await r.json())[date] || "") : ""; } catch { return ""; }
}
self.addEventListener("push", e => e.waitUntil((async () => {
  let d = {}; try { d = e.data.json().data || {}; } catch {}
  const day = new Date(Date.now() + 9 * 36e5).toISOString().slice(0, 10), what = d.kind === "test" ? "" : await reading(day);
  const [title, body] = d.kind === "test" ? ["알림이 켜졌습니다", "성경읽기 알림이 이렇게 옵니다."] : ["매일 성경읽기", what ? `오늘의 말씀은 ${what}입니다.` : "오늘의 말씀을 읽을 시간입니다."];
  await self.registration.showNotification(title, {body, icon: "cover-192.png", tag: d.kind === "test" ? "eb-test" : "eb-daily", lang: "ko"});
})()));
self.addEventListener("notificationclick", e => {
  e.notification.close();
  e.waitUntil((async () => {
    const open = (await self.clients.matchAll({type: "window", includeUncontrolled: true})).find(c => c.url.startsWith(HOME));
    if (open) try { return await open.focus(); } catch {}
    return self.clients.openWindow(HOME);
  })());
});
