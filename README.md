# bible2027
2027년 매일 성경읽기

- `hymn/`, `person/`, `sitemap.xml`은 `node tools/build-pages.mjs`로 만듭니다. 직접 고치지 마세요.
- `hymn.json`, `people.json`, `roles.json`, `figures.json`, `apostles.json`, `figart.json`, `figart.js`나 `index.html`의 찬송 주제·상황 목록을 고치면 다시 실행합니다.
- AI시대 신앙생활 칼럼은 `columns.json`의 끝에 더합니다. `d`(여는 날, 한국 날짜)가 되면 홈페이지에 저절로 보이고, `column/`과 `sitemap.xml`은 `node tools/build-pages.mjs`가 만듭니다. 개별 페이지 모양은 `column.css`이고, 고치면 도구의 `CCSS` 번호를 올립니다.
- 읽는 해는 한국 날짜로 저절로 바뀝니다. 2027년 기록은 Firestore의 `members`, `records`, `rests`, `lists`에, 2028년부터는 `years/연도/` 아래 같은 이름에 있습니다.
- 배포할 때 `index.html`의 `BUILD`와 `version.txt`를 같은 번호(12자리, 이전보다 큰 수)로 올립니다. 회원에게 보이는 변화가 있으면 `updates.json` 맨 위에 `["그 번호", "쉬운 말 한 문장(20자 안팎)"]`을 한 줄 더합니다. 새 버전 알림에 그대로 나옵니다. 관리자 전용 변경이나 내부 수정은 적지 않습니다.
- 올리기 전에 `node tools/check.mjs`를 꼭 실행합니다. 충돌 표시, 스크립트 문법 오류, 번호 불일치를 잡습니다. 통과하지 못하면 올리지 않습니다.
- `figart.js`는 성경인물 그림을 그리는 코드, `figart.json`은 이름난 인물의 그림 설명입니다(번호: 옷, 머리, 물건, @배경). 나머지는 신분과 시대로 정합니다. 고치면 `index.html`과 `tools/build-pages.mjs`의 `?v=` 번호를 함께 올립니다.
