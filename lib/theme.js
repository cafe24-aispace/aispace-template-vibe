/**
 * vibe 테마 — 만드는 도구는 만드는 것처럼 생겨야 한다.
 * 전면 코발트 광고판 · 노란 형광펜 강조 · 흰 패널 위에서 작업한다.
 * 그림자는 쓰지 않는다 — 높이는 색 대비가 만든다.
 */
module.exports = {
  HEAD: `<link rel="stylesheet" href="https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/static/pretendard-dynamic-subset.css">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Archivo+Black&family=Inter:wght@400;500;600&display=swap" rel="stylesheet">`,
  TOKENS: `:root{
  /* Honk palette */
  --color-honk-blue:#008fff;
  --color-signal-yellow:#ffe400;
  --color-honk-white:#ffffff;
  --color-carbon:#111111;
  --color-slate:#363636;

  /* Rendered canvas: honk blue deepened 4% on the same hue so signal-yellow
     display words clear 3:1 and white body copy clears 4:1 on the field. */
  --canvas:#0080e8;
  --panel:var(--color-honk-white);
  --ink-on-blue:var(--color-honk-white);
  --ink-on-panel:var(--color-carbon);
  --ink-on-panel-2:#4a4a4a;
  --line-on-panel:#dcdcdc;
  --panel-2:#f2f2f2;

  /* Honk — semantic alias */
  --bg:var(--canvas);
  --paper:var(--panel);
  --ink:var(--ink-on-panel);
  --ink-2:var(--color-slate);
  --ink-3:var(--ink-on-panel-2);
  --line:var(--line-on-panel);
  --line-2:var(--panel-2);
  --accent:var(--color-carbon);
  --accent-contrast:var(--color-honk-white);
  --wash:color-mix(in srgb,var(--color-signal-yellow) 25%,var(--color-honk-white));
  --edge:var(--color-signal-yellow);
  --sky:color-mix(in srgb,var(--color-honk-blue) 90%,var(--color-honk-white));
  --ok:#1a7f43; --ok-bg:#e8f8ee;
  --warn:var(--color-carbon); --warn-bg:var(--color-signal-yellow);
  --stop:var(--color-honk-white); --stop-bg:var(--color-carbon);

  --font-honk-header:'Archivo Black','Pretendard','Apple SD Gothic Neo','Noto Sans KR',system-ui,sans-serif;
  --font-honk-sans:'Pretendard','Inter','Apple SD Gothic Neo','Malgun Gothic','Noto Sans KR',
      -apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;
  --sans:var(--font-honk-sans);
  --display:var(--font-honk-header);
  --mono:var(--font-honk-sans);

  --text-display:clamp(2.35rem,1.5rem + 2.6vw,3.25rem);
  --text-h2:1.5rem;
  --text-h3:1.0625rem;
  --text-body-lg:1.1875rem;
  --text-body:1rem;
  --text-sm:.875rem;
  --text-caption:.8125rem;
  --fs-display:var(--text-display);

  --spacing-8:8px; --spacing-14:14px; --spacing-16:16px;
  --spacing-24:24px; --spacing-40:40px; --spacing-80:80px;

  --radius-card:16px;
  --radius-button:6px;
  --radius-pill:6px;
  --r-sm:var(--radius-button); --r:12px; --r-lg:var(--radius-card);

  --page-max:1200px;

  --shadow:none;
  --shadow-lg:none;
  /* decoration — motion scale (레퍼런스 정본 MD 안 hover/transition 규범 승계) */
  --duration-instant:.1s;
  --duration-quick:.16s;
  --duration-base:.24s;
  --duration-slow:.4s;
  --duration-ambient:1.6s;
  --easing-out:cubic-bezier(.2,.9,.3,1);
  --easing-in-out:cubic-bezier(.4,0,.2,1);
  --easing-linear:linear;

  /* decoration — geometry scale (pseudo-element · 고급 선택자 전용) */
  --deco-off:0;
  --deco-on:1;
  --deco-soft:.62;
  --deco-dim:.45;
  --deco-hair:1px;
  --deco-rule:2px;
  --deco-dot:6px;
  --deco-gap:8px;
  --deco-mark:24px;
  --deco-shift:8px;
  --deco-lift:-2px;
  --deco-turn:360deg;
  --deco-sweep:200%;

  /* 수동 체인 — 인터랙션 축 보완 스케일 (interaction_axis_csv_list SSOT 대응) */
  --easing-in:cubic-bezier(.4,0,1,1);
  --easing-spring:cubic-bezier(.34,1.56,.64,1);
  --easing-bounce:cubic-bezier(.68,-.55,.27,1.55);
  --easing-overshoot:cubic-bezier(.16,1.36,.5,1);
  --easing-step:steps(4,end);
  --duration-flow:1s;
  --duration-attention:10s;
  --touch-target-min:44px;
  --deco-scale-in:.96;
  --deco-flip:-90deg;
  --deco-blur:6px;
  --deco-nudge:-6px;
  --deco-stagger-1:.04s;
  --deco-stagger-2:.08s;
  --deco-stagger-3:.12s;
  --deco-full:100%;
  --deco-kbd:.875em;
  --z-sticky:60;

  /* ppg5 — 정본 MD weight 스케일 (honk header face 700 · sans 400/500/600 승계) */
  --w-regular:400;
  --w-medium:500;
  --w-semibold:600;
  --w-bold:700;

}`,
  SKIN: `
body{font-family:var(--sans);letter-spacing:-.018em}
h1{font-family:var(--display);letter-spacing:-.012em;font-weight:400}
/* 코발트 광고판 — 페이지 전체가 파란 field. 글자는 그 위에서 희다 */
.vh-t{font-family:var(--display);font-size:clamp(2.4rem,1.4rem + 3.6vw,3.9rem);font-weight:400;
  letter-spacing:-.012em;line-height:1.23;text-align:center;margin:var(--s7) auto var(--s3);max-width:22ch;
  color:var(--color-honk-white)}
/* 형광펜 — 헤드라인 안 한두 단어에만. 노랑 바탕에 카본 글자 */
.vh-t em{font-style:normal;background:var(--edge);color:var(--color-carbon);padding:0 .12em;border-radius:var(--radius-button)}
.vh-s{margin:0 auto;text-align:center;font-size:1.06rem;color:var(--color-honk-white);max-width:56ch}
.ask{max-width:720px;margin-left:auto;margin-right:auto;position:relative;z-index:0}
.stage{transform:none}
.draft{transition:transform var(--duration-base) var(--easing-in-out),border-color var(--duration-base) var(--easing-in-out)}
.draft:hover{transform:translateY(-5px)}
.chips{justify-content:center}
.ask .row{justify-content:center}
/* 파란 field 위 요소 — 흰 글자. 흰 패널 안은 카본 글자 */
.topbar{background:var(--canvas);border-bottom:1px solid var(--color-honk-white);box-shadow:none}
.brandmark{color:var(--color-honk-white);font-family:var(--display);font-weight:400}
.navlink{color:var(--color-honk-white)}
.navlink:hover{background:var(--sky)}
.navlink[aria-current="page"]{background:var(--edge);color:var(--color-carbon);font-weight:600}
a{color:var(--color-carbon);text-underline-offset:3px}
.bench-grid>*{min-width:0}
/* 카드 · 패널 — 흰 종이. 테두리도 그림자도 없다. 파랑과의 대비가 경계다 */
.card{background:var(--color-honk-white);border:0;border-radius:var(--radius-card);box-shadow:none}
.btn{border-radius:var(--radius-button);font-weight:600;font-family:var(--sans)}
.btn-primary{background:var(--color-carbon);color:var(--color-honk-white);box-shadow:none}
.btn-primary:hover{background:var(--color-slate)}
.btn-ghost{background:var(--color-honk-white);border-color:var(--line-on-panel);color:var(--color-carbon);box-shadow:none}
.btn-ghost:hover{background:var(--panel-2)}
.btn-quiet:hover{background:var(--panel-2)}
input,select,textarea{border-radius:var(--radius-button);border-color:var(--line-on-panel);background:var(--color-honk-white);color:var(--color-carbon)}
input::placeholder,textarea::placeholder{color:var(--ink-on-panel-2)}
input:focus,select:focus,textarea:focus{background:var(--color-honk-white);border-color:var(--color-carbon);isolation:isolate;z-index:30;position:relative}
/* 프롬프트 카드 — 파란 field 위 흰 알림 패널 */
.ask{background:var(--color-honk-white);border:0;border-radius:var(--radius-card);box-shadow:none}
.ask:focus-within{outline:3px solid var(--color-signal-yellow);outline-offset:0;isolation:isolate;z-index:30;position:relative}
.ask textarea{font-family:var(--sans);font-size:.98rem;line-height:1.6;background:var(--color-honk-white)}
.chip{border-radius:var(--radius-button);border:1px solid var(--line-on-panel);background:var(--color-honk-white);color:var(--color-carbon)}
.chip:hover{background:var(--wash);border-color:var(--color-signal-yellow);color:var(--color-carbon)}
/* 미리보기 판 — 파란 작업대 위 흰 물건 */
.stage{border:0;box-shadow:none;border-radius:var(--radius-card);background:var(--color-honk-white)}
.stage-bar{background:var(--panel-2);border-bottom:1px solid var(--line-on-panel)}
.stage-bar .btn-ghost{background:var(--color-honk-white);border-color:var(--line-on-panel);color:var(--color-carbon)}
.stage-url{border-radius:var(--radius-button);background:var(--color-honk-white);border:1px solid var(--line-on-panel);color:var(--color-slate);font-family:var(--sans)}
.dots i{background:var(--line-on-panel)}
.draft{border:0;border-radius:var(--radius-card);background:var(--color-honk-white);box-shadow:none}
.draft:hover{outline:3px solid var(--color-signal-yellow);outline-offset:0}
.draft-fig{background:var(--panel-2)}
.quota{border-radius:var(--radius-button);font-family:var(--sans);background:var(--edge);border:0;color:var(--color-carbon);font-weight:600}
.ver{border-radius:var(--radius-button);border:1px solid var(--line-on-panel);background:var(--color-honk-white)}
.ver.now{background:var(--wash);border-color:var(--color-signal-yellow)}
.ver-n{font-family:var(--sans);color:var(--color-carbon);font-weight:600}
.code{border-radius:var(--r);background:var(--color-carbon);border:0;color:var(--color-honk-white)}
.kpi{background:var(--color-honk-white);border:0;border-radius:var(--radius-card)}
.kpi-n{font-family:var(--sans);font-weight:600}
.pill{border-radius:var(--radius-button)}
.pill-cancelled{background:var(--panel-2);color:var(--ink-on-panel-2)}
.pill-pending{background:var(--edge);color:var(--color-carbon)}
.pill-confirmed{background:var(--ok-bg);color:var(--ok)}
.pill-contacted{background:var(--wash);color:var(--color-carbon);border-color:var(--color-signal-yellow)}
.note-warn{background:var(--edge);border-color:var(--color-signal-yellow);color:var(--color-carbon)}
.note-ok{background:var(--ok-bg);border-color:var(--ok);color:var(--ok)}
.note-stop{background:var(--color-carbon);border-color:var(--color-carbon);color:var(--color-honk-white)}
.todo-lost{color:var(--color-carbon);background:var(--edge);padding:0 .2em;border-radius:var(--radius-button)}
th{color:var(--ink-on-panel-2)}
.bar-track{background:var(--panel-2)}
/* 버전 필름스트립 — 줄무늬 썸네일 자리 (스크린샷을 만들지 않는다) */
.ver{display:flex;gap:var(--s3);align-items:center;padding:var(--s2) var(--s3);color:var(--color-carbon)}
.ver:hover{text-decoration:none;border-color:var(--color-signal-yellow)}
.ver-thumb{width:56px;height:38px;flex:none;border-radius:var(--radius-button);border:1px solid var(--line-on-panel);
  background:repeating-linear-gradient(135deg,var(--panel-2) 0 6px,var(--line-on-panel) 6px 12px)}
.ver.now .ver-thumb{border-color:var(--color-signal-yellow);
  background:repeating-linear-gradient(135deg,var(--color-signal-yellow) 0 6px,var(--wash) 6px 12px)}
.ver-txt{display:block;min-width:0}
.ver-txt b{display:block;font-family:var(--sans);font-size:.82rem;color:var(--color-carbon);font-weight:600}
.ver-p{display:block;font-size:var(--fs-xs);color:var(--color-slate);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.ver-t{display:block;font-family:var(--sans);font-size:.72rem;color:var(--ink-on-panel-2)}
.stage-foot{padding:8px var(--s4);border-top:1px solid var(--line-on-panel);background:var(--panel-2);
  font-family:var(--sans);font-size:.74rem;color:var(--color-slate)}
.stage-foot b{color:var(--ok)}
/* 한도 소진 게이지 */
.limit-meter{margin-bottom:var(--s4)}
.lm-t{display:flex;justify-content:space-between;font-size:var(--fs-sm);margin-bottom:4px}
.lm-t b{font-family:var(--sans);font-weight:600}
.lm-track{height:12px;border-radius:var(--radius-button);background:var(--panel-2);overflow:hidden}
.lm-track i{display:block;height:100%;background:var(--color-carbon)}
/* Honk — 타이포그래피 · 스페이싱 스케일 적용 (TOKENS 변수 전용) */
h1{font-family:var(--font-honk-header);font-size:var(--text-display);line-height:1.14;letter-spacing:-.012em}
h2{font-size:var(--text-h2);line-height:1.28;letter-spacing:-.014em}
h3{font-size:var(--text-h3);line-height:1.4;letter-spacing:-.01em}
.card-title{font-size:var(--text-h3);margin-bottom:var(--spacing-16)}
.hint,.ver-t{font-size:var(--text-caption)}
.wrap{max-width:var(--page-max);padding:0 var(--spacing-24)}
.stack>*+*{margin-top:var(--spacing-24)}
.card,.ask,.stage,.draft,.kpi{padding:var(--spacing-24);border-radius:var(--radius-card)}
.row{gap:var(--spacing-16)}
.grid2{gap:var(--spacing-24)}
.btn{border-radius:var(--radius-button);padding:0 var(--spacing-24)}
.btn-sm{padding:0 var(--spacing-16)}
.pill,.chip,.quota,.ver{border-radius:var(--radius-pill)}
input,select,textarea{padding:var(--spacing-8) var(--spacing-16);border-radius:var(--radius-button)}
/* Honk — decoration 레이어 (few-shot 파생 · TOKENS 변수 배타 참조) */
.btn{transition:background var(--duration-instant) var(--easing-in-out),border-color var(--duration-instant) var(--easing-in-out),transform var(--duration-instant) var(--easing-in-out)}
.btn:active{transform:translateY(1px)}
.chip{transition:border-color var(--duration-instant) var(--easing-in-out),color var(--duration-instant) var(--easing-in-out),transform var(--duration-instant) var(--easing-in-out)}
.chip:active{transform:translateY(1px)}
a,.navlink{transition:color var(--duration-instant) var(--easing-in-out),background var(--duration-instant) var(--easing-in-out)}
input,select,textarea{transition:border-color var(--duration-instant) var(--easing-in-out),box-shadow var(--duration-instant) var(--easing-in-out)}
.skip{transition:top var(--duration-quick) var(--easing-in-out);background:var(--panel);color:var(--ink-on-panel);border:1px solid var(--color-carbon);border-radius:var(--radius-button);padding:0 var(--spacing-16);font-size:var(--text-sm)}
.skip:focus{top:var(--spacing-16);text-decoration:none;isolation:isolate;z-index:60}
:focus-visible{outline:3px solid var(--color-signal-yellow);outline-offset:3px;border-radius:var(--r-sm);isolation:isolate;z-index:40}
.ask textarea:focus{outline:none;border-color:var(--color-carbon);isolation:isolate;z-index:1;box-shadow:0 0 0 3px var(--color-signal-yellow)}
.eyebrow{color:var(--color-honk-white);letter-spacing:-.018em}
.lede{font-size:var(--text-body-lg);color:var(--color-honk-white)}
.foot{padding:var(--spacing-40) 0 var(--spacing-80);color:var(--color-honk-white);font-size:var(--text-caption)}
.foot a{color:var(--color-honk-white)}
@media (prefers-reduced-motion:reduce){*{animation:none!important;transition:none!important}.draft:hover{transform:none}.draft-fig{background:var(--panel-2)}}
@media (max-width:920px){.vh-t{max-width:20ch}.vh-s{max-width:56ch}}
@media (max-width:560px){.section{padding-bottom:var(--spacing-40)}.ask{padding:var(--spacing-16)}.wrap{padding:0 var(--spacing-16)}}
body{font-family:var(--font-honk-sans);font-size:var(--text-body)}
/* decoration 레이어 — @keyframes · animation (hk 등장/상태 전환 · TOKENS 변수 배타 참조) */
@keyframes hk-rise{from{opacity:var(--deco-off);transform:translateY(var(--deco-shift))}to{opacity:var(--deco-on);transform:translateY(var(--deco-off))}}
@keyframes hk-fade{from{opacity:var(--deco-off)}to{opacity:var(--deco-on)}}
@keyframes hk-pulse{0%,100%{opacity:var(--deco-on)}50%{opacity:var(--deco-dim)}}
@keyframes hk-spin{to{transform:rotate(var(--deco-turn))}}
@keyframes hk-sweep{from{background-position:var(--deco-off) var(--deco-off)}to{background-position:var(--deco-sweep) var(--deco-off)}}
@keyframes hk-draw{from{transform:scaleX(var(--deco-off))}to{transform:scaleX(var(--deco-on))}}
@media (prefers-reduced-motion:reduce){*,*::before,*::after{animation:none!important;transition:none!important;scroll-behavior:auto!important}}
.card,.draft,.person{animation:hk-rise var(--duration-base) var(--easing-out) both}
.kpis,.empty,.strip{animation:hk-fade var(--duration-slow) var(--easing-out) both}
.dots{animation:hk-pulse var(--duration-ambient) var(--easing-in-out) infinite}
.bar-fill,.gauge-fill,.lm-track{animation:hk-sweep var(--duration-slow) var(--easing-out) both}
/* decoration 레이어 — ::before · ::after pseudo-element (장식 재현 · logic_boundary_selectors 제외) */
.card-title::after{content:"";display:block;width:var(--deco-mark);height:var(--deco-rule);margin-top:var(--deco-gap);background:var(--accent);border-radius:var(--r-sm)}
.navlink::after{content:"";display:block;height:var(--deco-hair);background:var(--accent);transform:scaleX(var(--deco-off));transform-origin:left;transition:transform var(--duration-quick) var(--easing-out)}
.navlink:hover::after,.navlink[aria-current]::after{transform:scaleX(var(--deco-on))}
.empty-title::before{content:"";display:block;width:var(--deco-mark);height:var(--deco-hair);margin:var(--deco-off) auto var(--deco-gap);background:var(--line)}
.eyebrow::before{content:"";display:inline-block;width:var(--deco-dot);height:var(--deco-dot);margin-right:var(--deco-gap);border-radius:var(--r-sm);background:var(--accent);vertical-align:middle}
.btn-primary[aria-busy=true]::after{content:"";display:inline-block;width:var(--deco-dot);height:var(--deco-dot);margin-left:var(--deco-gap);border:var(--deco-rule) solid var(--edge);border-top-color:var(--accent);animation:hk-spin var(--duration-slow) var(--easing-linear) infinite;border-radius:var(--r-sm)}
.foot::before{content:"";display:block;height:var(--deco-hair);background:var(--line);margin-bottom:var(--deco-gap)}
/* decoration 레이어 — 고급 선택자 (:has · :is · :nth-child · 인접/일반 형제) */
:is(.card,.note):has(.btn-danger){border-color:var(--stop)}
.card:has(.card-title){padding-top:var(--deco-mark)}
:is(h1,h2,h3) + p{margin-top:var(--deco-gap)}
.card + .card{margin-top:var(--deco-gap)}
.card-title ~ .muted,.card-title ~ .hint{color:var(--ink-3)}
.grid2 > :nth-child(2n){justify-self:stretch}
.stack > :nth-child(1){margin-top:var(--deco-off)}

/* 수동 체인 반영 — 인터랙션 축 보완 (interaction_axis_csv_list SSOT 순회 · CSS-only · TOKENS 변수 배타 참조) */
@keyframes hk-check{from{opacity:var(--deco-off);transform:scale(var(--deco-scale-in))}to{opacity:var(--deco-on);transform:scale(var(--deco-on))}}
@keyframes hk-shake{0%,100%{transform:translateX(var(--deco-off))}25%{transform:translateX(var(--deco-nudge))}75%{transform:translateX(var(--deco-shift))}}
@keyframes hk-zoom{from{opacity:var(--deco-off);transform:scale(var(--deco-scale-in))}to{opacity:var(--deco-on);transform:scale(var(--deco-on))}}
@keyframes hk-flip{from{opacity:var(--deco-off);transform:rotateX(var(--deco-flip))}to{opacity:var(--deco-on);transform:rotateX(var(--deco-off))}}
@keyframes hk-bounce{from{transform:translateY(var(--deco-shift))}to{transform:translateY(var(--deco-off))}}
@keyframes hk-blur{from{opacity:var(--deco-off);filter:blur(var(--deco-blur))}to{opacity:var(--deco-on);filter:blur(var(--deco-off))}}
@keyframes hk-skel{from{opacity:var(--deco-dim)}to{opacity:var(--deco-soft)}}
@keyframes hk-wave{0%,100%{transform:translateY(var(--deco-off))}50%{transform:translateY(var(--deco-nudge))}}
@keyframes hk-dots{0%,100%{opacity:var(--deco-dim)}50%{opacity:var(--deco-on)}}
@keyframes hk-grow{from{transform:scaleX(var(--deco-off))}to{transform:scaleX(var(--deco-on))}}
@media (prefers-reduced-motion:reduce){*,*::before,*::after{animation:none!important;transition:none!important;scroll-behavior:auto!important}}
:is(.btn,input,select,textarea):disabled,[aria-disabled=true]{opacity:var(--deco-soft);cursor:not-allowed}
[aria-selected=true],[aria-pressed=true],[role=switch][aria-checked=true]{border-color:var(--accent);color:var(--accent);background:var(--wash)}
.topbar{position:sticky;top:var(--deco-off);z-index:var(--z-sticky)}
.topbar.is-scrolled,.topbar[data-scrolled]{background:var(--paper);border-bottom-color:var(--edge)}
.btn:active{transition-duration:var(--duration-instant)}
.note-ok::before{content:"✓";margin-right:var(--deco-gap);color:currentColor;animation:hk-check var(--duration-quick) var(--easing-spring) both}
.note-stop{animation:hk-shake var(--duration-base) var(--easing-bounce)}
.note-warn{animation:hk-bounce var(--duration-base) var(--easing-overshoot) both}
.bar-fill,.gauge-fill{transform-origin:left;animation:hk-grow var(--duration-slow) var(--easing-out) both,hk-sweep var(--duration-slow) var(--easing-linear) both}
.dots i,.dots b{animation:hk-dots var(--duration-flow) var(--easing-in-out) infinite}
[aria-busy=true]{animation:hk-skel var(--duration-flow) var(--easing-in-out) infinite alternate}
[aria-busy=true] .card{animation:hk-wave var(--duration-attention) var(--easing-step) infinite}
.lede,.page-sub{animation:hk-blur var(--duration-slow) var(--easing-in) both}
.card-title{animation:hk-flip var(--duration-quick) var(--easing-out) both}
.grid2>:nth-child(1){animation-delay:var(--deco-off)}
.grid2>:nth-child(2){animation-delay:var(--deco-stagger-1)}
.grid2>:nth-child(3){animation-delay:var(--deco-stagger-2)}
.grid2>:nth-child(n+4){animation-delay:var(--deco-stagger-3)}
@supports (animation-timeline:view()){
.card,.note{animation:hk-rise var(--easing-linear) both;animation-timeline:view();animation-range:entry var(--deco-off) cover var(--deco-full)}
.grid2>*{animation:hk-zoom var(--easing-linear) both;animation-timeline:view();animation-range:entry var(--deco-off) cover var(--deco-full)}
}
.tablewrap{overflow-x:auto;scroll-snap-type:x proximity}
.tablewrap>*{scroll-snap-align:start}
:target{scroll-margin-top:var(--deco-mark)}
kbd{font-family:var(--mono,var(--sans));font-size:var(--deco-kbd);padding:var(--deco-off) var(--deco-gap);border:var(--deco-hair) solid var(--line);border-radius:var(--r-sm);background:var(--wash)}
[role=progressbar]{background:var(--wash);border-radius:var(--r-sm);overflow:hidden}
[role=status],[aria-live]{color:var(--ink-2)}
input[type=checkbox],input[type=radio],input[type=range]{accent-color:var(--accent)}
input[type=range]{width:var(--deco-full)}
select{cursor:pointer}
input:invalid:not(:placeholder-shown),textarea:invalid:not(:placeholder-shown){border-color:var(--edge)}
.field label,.hint{color:var(--ink-2)}
dialog::backdrop{background:var(--wash)}
@media (pointer:coarse){.btn,.navlink,input,select,textarea{min-height:var(--touch-target-min)}}


/* ppg5 — few-shot vs 렌더 시각 gap 보완 (theme 축 header face weight) */
h1,.vh-t,.card-title{font-weight:var(--w-bold)}
.eyebrow{font-weight:var(--w-bold)}
.chip{font-weight:var(--w-medium)}
/* ppg5 — few-shot 전용 decoration 선택자 보완 (드래프트 메타 타이포 · TOKENS 변수 배타) */
.draft-meta{font-size:var(--text-caption);letter-spacing:-.026em;color:var(--ink-on-panel-2)}

/* ppg5 — 수동 체인 반영 (scroll_animation_type color-shift 축 CSS-only 보완 · TOKENS 변수 배타 참조) */
@keyframes hk-shift{from{background-color:var(--line-2,var(--line))}to{background-color:var(--accent)}}
@media (prefers-reduced-motion:reduce){*,*::before,*::after{animation:none!important;transition:none!important;scroll-behavior:auto!important}}
@supports (animation-timeline:view()){
.card-title::after{animation:hk-shift var(--easing-linear) both;animation-timeline:view();animation-range:entry var(--deco-off) cover var(--deco-full)}
}
`,
};
