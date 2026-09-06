/**
 * vibe 테마 — 만드는 도구는 만드는 것처럼 생겨야 한다. (디자인 개선안 07)
 * 어두운 작업대 · 점토 주황 · 크림색 미리보기 판 · Azeret Mono 프롬프트.
 * 도구 전체(공개·관리자)가 같은 작업대 위에 있다.
 */
module.exports = {
  HEAD: `<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Azeret+Mono:wght@400;500;600&display=swap" rel="stylesheet">`,
  TOKENS: `:root{
  --accent:#c2542f; --accent-contrast:#fffdf9; --accent-light:#e0805a;
  --ink:#f2ede6; --ink-2:#c9beb1; --ink-3:#988d80;
  --line:#39312a; --line-2:#2b2520;
  --paper:#221d18; --bg:#191512;
  --wash:#2e2118; --edge:#5c4636;
  --ok:#7fc796; --ok-bg:#1d2b21;
  --warn:#e0b667; --warn-bg:#2b2110;
  --stop:#e08d7c; --stop-bg:#2c1512;
  --fs-display:clamp(2.1rem,1.3rem + 2.9vw,3.3rem);
  --r-sm:8px; --r:12px; --r-lg:18px;
  --shadow:0 2px 6px rgba(0,0,0,.25), 0 20px 44px -22px rgba(0,0,0,.6);
  --shadow-lg:0 4px 10px rgba(0,0,0,.3), 0 32px 64px -26px rgba(0,0,0,.7);
  --mono:'Azeret Mono',ui-monospace,Menlo,monospace;
  --fw-normal:400; --fw-semib:650; --fw-bold:700; --fw-black:800;
  --vh-light:#f7f3ec;
  --stage-bg:#fffdf9; --stage-chrome:#f2ece3; --stage-line:#e0d8ca;
  --stage-ink:#191b1f; --stage-ink-2:#585f6b; --stage-dot:#d5ccbd;
  --stage-foot-bg:#f8f4ec; --stage-ok-ink:#2f7a4d; --code-bg:#100d0b;
  --note-warn-b:#4a3a1c; --note-ok-b:#2b4433; --note-stop-b:#4a2420;
  --strip-1:#3a322b; --strip-2:#2e2822; --strip-3:#4a3327; --strip-4:#3a281e;
}`,
  SKIN: `
h1{letter-spacing:-.04em}
/* ══ 3D 이머시브 — 어두운 공방 안에서 빛나는 작업대 ══ */
/* 홈 — 중앙 헤드라인(그라디언트 발광) + 글로우 오브 위 프롬프트 카드 + 갤러리 */
.vh-t{font-size:clamp(2.4rem,1.4rem + 3.6vw,3.9rem);font-weight:var(--fw-black);letter-spacing:-.04em;line-height:1.08;
  text-align:center;margin:var(--s7) auto var(--s3);max-width:22ch;
  background:linear-gradient(105deg,var(--vh-light) 30%,var(--accent-light) 78%,var(--accent));
  -webkit-background-clip:text;background-clip:text;color:transparent}
.vh-s{margin:0 auto;text-align:center;font-size:1.06rem;color:var(--ink-2);max-width:56ch}
.ask{max-width:720px;margin-left:auto;margin-right:auto;position:relative;z-index:0}
.ask::before{content:"";position:absolute;inset:-70px -90px;z-index:-1;pointer-events:none;
  background:radial-gradient(48% 52% at 50% 42%, color-mix(in srgb,var(--accent) 32%,transparent), transparent 70%);
  filter:blur(34px)}
/* 미리보기 판 — 살짝 뒤로 기운 원근. 물건이 놓여 있다 */
.stage{transform:perspective(1600px) rotateX(1.6deg);transform-origin:top center}
@media (prefers-reduced-motion:reduce){.stage{transform:none}}
.draft{transition:transform .3s ease,border-color .3s ease,box-shadow .3s ease}
.draft:hover{transform:translateY(-5px)}
.chips{justify-content:center}
.ask .row{justify-content:center}
/* 점토색은 채움에는 좋지만 어두운 바탕 글자로는 어둡다(3.4:1).
   글자·링크·현재위치는 밝은 점토를 쓴다. */
a{color:var(--accent-light)}
.chip:hover{color:var(--accent-light)}
.todo-lost{color:var(--stop)}
.bench-grid>*{min-width:0}
.card{border:1px solid var(--line);box-shadow:none}
.btn{border-radius:var(--r-pill);font-weight:var(--fw-bold)}
.btn-primary{background:color-mix(in srgb,var(--accent) 88%,#000);box-shadow:0 6px 18px -6px color-mix(in srgb,var(--accent) 55%,transparent)}
.btn-primary:hover{background:color-mix(in srgb,var(--accent) 75%,#000)}
.btn-ghost{background:var(--line-2);border-color:var(--line);color:var(--ink)}
.btn-ghost:hover{background:var(--wash)}
.btn-quiet:hover{background:var(--line-2)}
input,select,textarea{border-radius:var(--r);border-color:var(--line);background:var(--line-2);color:var(--ink)}
input::placeholder,textarea::placeholder{color:var(--ink-3)}
input:focus,select:focus,textarea:focus{background:var(--paper);border-color:var(--edge)}
.ask{border:1px solid var(--line);box-shadow:var(--shadow-lg),0 0 0 1px color-mix(in srgb,var(--accent) 12%,transparent)}
.ask:focus-within{border-color:var(--edge);box-shadow:var(--shadow-lg),0 0 0 3px color-mix(in srgb,var(--accent) 22%,transparent)}
.ask textarea{font-family:var(--mono);font-size:.92rem;line-height:1.7}
.chip{border-radius:var(--r-pill);border-color:var(--line);background:var(--line-2);color:var(--ink-2)}
.chip:hover{background:var(--wash);border-color:var(--edge);color:var(--accent)}
/* 미리보기 판 — 어두운 작업대 위 크림색 물건 */
.stage{border:0;box-shadow:var(--shadow);border-radius:var(--r-lg);background:var(--stage-bg)}
.stage-bar{background:var(--stage-chrome);border-bottom:1px solid var(--stage-line)}
.stage-bar .btn-ghost{background:var(--stage-bg);border-color:var(--stage-line);color:var(--stage-ink)}
.stage-url{border-radius:var(--r-pill);background:var(--stage-bg);border:1px solid var(--stage-line);color:var(--stage-ink-2);font-family:var(--mono)}
.dots i{background:var(--stage-dot)}
.draft{border:1px solid var(--line);border-radius:var(--r);background:var(--paper)}
.draft:hover{border-color:var(--edge);box-shadow:var(--shadow)}
.draft-fig{background:var(--stage-chrome)}
.quota{border-radius:var(--r-pill);font-family:var(--mono);background:var(--wash);border-color:var(--edge);color:var(--accent-light)}
.ver{border-radius:var(--r-sm);border-color:var(--line);background:var(--paper)}
.ver.now{background:var(--wash);border-color:var(--edge)}
.ver-n{font-family:var(--mono);color:var(--accent-light)}
.code{border-radius:var(--r);background:var(--code-bg);border:1px solid var(--line)}
.topbar{background:var(--bg);border-bottom:1px solid var(--line);box-shadow:none}
.brandmark{color:var(--ink)}
.navlink{color:var(--ink-2)}
.navlink:hover{background:var(--line-2)}
.navlink[aria-current="page"]{background:var(--wash);color:var(--accent-light)}
.kpi{background:var(--paper);border-color:var(--line)}
.kpi-n{font-family:var(--mono)}
.pill{border-radius:var(--r-pill)}
.pill-cancelled{background:var(--line-2);color:var(--ink-3)}
.pill-pending{background:var(--warn-bg);color:var(--warn)}
.pill-confirmed{background:var(--ok-bg);color:var(--ok)}
.pill-contacted{background:var(--wash);color:var(--accent-light);border-color:var(--edge)}
.note-warn{background:var(--warn-bg);border-color:var(--note-warn-b);color:var(--warn)}
.note-ok{background:var(--ok-bg);border-color:var(--note-ok-b);color:var(--ok)}
.note-stop{background:var(--stop-bg);border-color:var(--note-stop-b);color:var(--stop)}
th{color:var(--ink-3)}
.bar-track{background:var(--line-2)}
/* 버전 필름스트립 — 줄무늬 썸네일 자리 (스크린샷을 만들지 않는다) */
.ver{display:flex;gap:var(--s3);align-items:center;padding:var(--s2) var(--s3);color:var(--ink)}
.ver:hover{text-decoration:none;border-color:var(--edge)}
.ver-thumb{width:56px;height:38px;flex:none;border-radius:var(--r-sm);border:1px solid var(--line);
  background:repeating-linear-gradient(135deg,var(--strip-1) 0 6px,var(--strip-2) 6px 12px)}
.ver.now .ver-thumb{border-color:var(--accent);
  background:repeating-linear-gradient(135deg,var(--strip-3) 0 6px,var(--strip-4) 6px 12px)}
.ver-txt{display:block;min-width:0}
.ver-txt b{display:block;font-family:var(--mono);font-size:.78rem;color:var(--accent-light)}
.ver-p{display:block;font-size:var(--fs-xs);color:var(--ink-2);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.ver-t{display:block;font-family:var(--mono);font-size:.68rem;color:var(--ink-3)}
.stage-foot{padding:8px var(--s4);border-top:1px solid var(--stage-line);background:var(--stage-foot-bg);
  font-family:var(--mono);font-size:.7rem;color:var(--stage-ink-2)}
.stage-foot b{color:var(--stage-ok-ink)}
/* 한도 소진 게이지 */
.limit-meter{margin-bottom:var(--s4)}
.lm-t{display:flex;justify-content:space-between;font-size:var(--fs-sm);margin-bottom:4px}
.lm-t b{font-family:var(--mono)}
.lm-track{height:12px;border-radius:var(--r-sm);background:var(--line-2);overflow:hidden}
.lm-track i{display:block;height:100%;background:var(--accent)}
`,
};
