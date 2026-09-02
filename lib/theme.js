/**
 * vibe 테마 — 만드는 도구는 만드는 것처럼 생겨야 한다.
 * 전면 코발트 광고판 · 노란 형광펜 강조 · 흰 패널 위에서 작업한다.
 * 그림자는 쓰지 않는다 — 높이는 색 대비가 만든다.
 */
module.exports = {
  HEAD: `<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Archivo+Black&family=Inter:wght@400;500;600&display=swap" rel="stylesheet">`,
  TOKENS: `:root{
  --accent:#111111; --accent-contrast:#ffffff;
  --ink:#111111; --ink-2:#363636; --ink-3:#4f4f4f;
  --line:#e6e6e6; --line-2:#f2f2f2;
  --paper:#ffffff; --bg:#008fff;
  --wash:#fff8c4; --edge:#ffe400;
  --ok:#1a7f43; --ok-bg:#e8f8ee;
  --warn:#111111; --warn-bg:#ffe400;
  --stop:#ffffff; --stop-bg:#111111;
  --fs-display:clamp(2.1rem,1.3rem + 2.9vw,3.3rem);
  --r-sm:6px; --r:12px; --r-lg:16px;
  --shadow:none;
  --shadow-lg:none;
  --sans:'Inter',ui-sans-serif,system-ui,-apple-system,'Segoe UI',sans-serif;
  --display:'Archivo Black','Inter',ui-sans-serif,system-ui,sans-serif;
  --mono:'Inter',ui-sans-serif,system-ui,sans-serif;
  --sky:#00a0ff;
}`,
  SKIN: `
body{font-family:var(--sans);letter-spacing:-.018em}
h1{font-family:var(--display);letter-spacing:-.012em;font-weight:400}
/* 코발트 광고판 — 페이지 전체가 파란 field. 글자는 그 위에서 희다 */
.vh-t{font-family:var(--display);font-size:clamp(2.4rem,1.4rem + 3.6vw,3.9rem);font-weight:400;
  letter-spacing:-.012em;line-height:1.23;text-align:center;margin:var(--s7) auto var(--s3);max-width:22ch;
  color:#ffffff}
/* 형광펜 — 헤드라인 안 한두 단어에만. 노랑 바탕에 카본 글자 */
.vh-t em{font-style:normal;background:var(--edge);color:#111111;padding:0 .12em;border-radius:6px}
.vh-s{margin:0 auto;text-align:center;font-size:1.06rem;color:#ffffff;max-width:56ch}
.ask{max-width:720px;margin-left:auto;margin-right:auto;position:relative;z-index:0}
.stage{transform:none}
.draft{transition:transform .3s ease,border-color .3s ease}
.draft:hover{transform:translateY(-5px)}
.chips{justify-content:center}
.ask .row{justify-content:center}
/* 파란 field 위 요소 — 흰 글자. 흰 패널 안은 카본 글자 */
.topbar{background:#008fff;border-bottom:1px solid #ffffff;box-shadow:none}
.brandmark{color:#ffffff;font-family:var(--display);font-weight:400}
.navlink{color:#ffffff}
.navlink:hover{background:#00a0ff}
.navlink[aria-current="page"]{background:var(--edge);color:#111111;font-weight:600}
a{color:#111111;text-underline-offset:3px}
.bench-grid>*{min-width:0}
/* 카드 · 패널 — 흰 종이. 테두리도 그림자도 없다. 파랑과의 대비가 경계다 */
.card{background:#ffffff;border:0;border-radius:16px;box-shadow:none}
.btn{border-radius:6px;font-weight:600;font-family:var(--sans)}
.btn-primary{background:#111111;color:#ffffff;box-shadow:none}
.btn-primary:hover{background:#363636}
.btn-ghost{background:#ffffff;border-color:#e6e6e6;color:#111111;box-shadow:none}
.btn-ghost:hover{background:#f2f2f2}
.btn-quiet:hover{background:#f2f2f2}
input,select,textarea{border-radius:6px;border-color:#e6e6e6;background:#ffffff;color:#111111}
input::placeholder,textarea::placeholder{color:#4f4f4f}
input:focus,select:focus,textarea:focus{background:#ffffff;border-color:#111111}
/* 프롬프트 카드 — 파란 field 위 흰 알림 패널 */
.ask{background:#ffffff;border:0;border-radius:16px;box-shadow:none}
.ask:focus-within{outline:3px solid #ffe400;outline-offset:0}
.ask textarea{font-family:var(--sans);font-size:.98rem;line-height:1.6;background:#ffffff}
.chip{border-radius:6px;border:1px solid #e6e6e6;background:#ffffff;color:#111111}
.chip:hover{background:#fff8c4;border-color:#ffe400;color:#111111}
/* 미리보기 판 — 파란 작업대 위 흰 물건 */
.stage{border:0;box-shadow:none;border-radius:16px;background:#ffffff}
.stage-bar{background:#f2f2f2;border-bottom:1px solid #e6e6e6}
.stage-bar .btn-ghost{background:#ffffff;border-color:#e6e6e6;color:#111111}
.stage-url{border-radius:6px;background:#ffffff;border:1px solid #e6e6e6;color:#363636;font-family:var(--sans)}
.dots i{background:#e6e6e6}
.draft{border:0;border-radius:16px;background:#ffffff;box-shadow:none}
.draft:hover{outline:3px solid #ffe400;outline-offset:0}
.draft-fig{background:#f2f2f2}
.quota{border-radius:6px;font-family:var(--sans);background:var(--edge);border:0;color:#111111;font-weight:600}
.ver{border-radius:6px;border:1px solid #e6e6e6;background:#ffffff}
.ver.now{background:#fff8c4;border-color:#ffe400}
.ver-n{font-family:var(--sans);color:#111111;font-weight:600}
.code{border-radius:12px;background:#111111;border:0;color:#ffffff}
.kpi{background:#ffffff;border:0;border-radius:16px}
.kpi-n{font-family:var(--sans);font-weight:600}
.pill{border-radius:6px}
.pill-cancelled{background:#f2f2f2;color:#4f4f4f}
.pill-pending{background:var(--edge);color:#111111}
.pill-confirmed{background:#e8f8ee;color:#1a7f43}
.pill-contacted{background:#fff8c4;color:#111111;border-color:#ffe400}
.note-warn{background:var(--edge);border-color:#ffe400;color:#111111}
.note-ok{background:#e8f8ee;border-color:#1a7f43;color:#1a7f43}
.note-stop{background:#111111;border-color:#111111;color:#ffffff}
.todo-lost{color:#111111;background:var(--edge);padding:0 .2em;border-radius:6px}
th{color:#4f4f4f}
.bar-track{background:#f2f2f2}
/* 버전 필름스트립 — 줄무늬 썸네일 자리 (스크린샷을 만들지 않는다) */
.ver{display:flex;gap:var(--s3);align-items:center;padding:var(--s2) var(--s3);color:#111111}
.ver:hover{text-decoration:none;border-color:#ffe400}
.ver-thumb{width:56px;height:38px;flex:none;border-radius:6px;border:1px solid #e6e6e6;
  background:repeating-linear-gradient(135deg,#f2f2f2 0 6px,#e6e6e6 6px 12px)}
.ver.now .ver-thumb{border-color:#ffe400;
  background:repeating-linear-gradient(135deg,#ffe400 0 6px,#fff8c4 6px 12px)}
.ver-txt{display:block;min-width:0}
.ver-txt b{display:block;font-family:var(--sans);font-size:.82rem;color:#111111;font-weight:600}
.ver-p{display:block;font-size:var(--fs-xs);color:#363636;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.ver-t{display:block;font-family:var(--sans);font-size:.72rem;color:#4f4f4f}
.stage-foot{padding:8px var(--s4);border-top:1px solid #e6e6e6;background:#f2f2f2;
  font-family:var(--sans);font-size:.74rem;color:#363636}
.stage-foot b{color:#1a7f43}
/* 한도 소진 게이지 */
.limit-meter{margin-bottom:var(--s4)}
.lm-t{display:flex;justify-content:space-between;font-size:var(--fs-sm);margin-bottom:4px}
.lm-t b{font-family:var(--sans);font-weight:600}
.lm-track{height:12px;border-radius:6px;background:#f2f2f2;overflow:hidden}
.lm-track i{display:block;height:100%;background:#111111}
`,
};
