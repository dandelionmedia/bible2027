# bible2027
2027년 매일 성경읽기

- `hymn/`, `person/`, `sitemap.xml`은 `node tools/build-pages.mjs`로 만듭니다. 직접 고치지 마세요.
- `hymn.json`, `people.json`, `roles.json`, `apostles.json`이나 `index.html`의 찬송 주제·상황 목록을 고치면 다시 실행합니다.
- 읽는 해는 한국 날짜로 저절로 바뀝니다. 2027년 기록은 Firestore의 `members`, `records`, `rests`, `lists`에, 2028년부터는 `years/연도/` 아래 같은 이름에 있습니다.
