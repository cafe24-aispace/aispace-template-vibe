/**
 * 시안의 모양. 열쇠는 "구역-배치"이고 lib/render.js 의 배치 이름과 같다. 시안에 쓰인 것만 골라 넣는다.
 * 색과 글꼴, 모서리, 여백은 변수로만 쓴다. 값은 lib/looks.js 에서 온다.
 */
module.exports = {
  base: `
*,*::before,*::after{box-sizing:border-box}
html{scroll-behavior:smooth;-webkit-text-size-adjust:100%;font-synthesis:none}
body{margin:0;background:var(--bg);color:var(--ink);font-family:var(--bf);font-size:17px;line-height:1.75;letter-spacing:-.014em;word-break:keep-all;overflow-wrap:anywhere;-webkit-font-smoothing:antialiased;overflow-x:clip}
h1,h2,h3,p,ul,ol,dl,dd,figure,blockquote{margin:0;padding:0;list-style:none}
i{font-style:normal}
a{color:inherit}
img,svg{display:block;width:100%;height:100%;object-fit:cover}
h1,h2,.hf{font-family:var(--hf);font-weight:var(--hw);letter-spacing:var(--hl);line-height:1.24;text-wrap:balance}
h1{--h1:clamp(2.3rem,1.3rem + 3.3vw,4.1rem);font-size:calc(var(--h1)*var(--hx))}
h2{font-size:calc(clamp(1.75rem,1.35rem + 1.5vw,2.6rem)*var(--hx))}
h3{font-size:1.1rem;font-weight:700;line-height:1.5;letter-spacing:-.02em}
p{text-wrap:pretty}
.w{width:min(var(--max),100% - 64px);margin-inline:auto}
section{position:relative;background:var(--sec,var(--bg));padding-block:var(--pad)}
.on-alt{--sec:var(--alt)}
.im,.slot{position:relative;display:block;overflow:hidden;border-radius:var(--r);background:var(--alt)}
.slot{display:grid;place-items:center;min-height:180px;border:1.5px dashed var(--line);color:var(--ink2);font-size:.9rem}
.b{display:inline-flex;align-items:center;justify-content:center;min-height:54px;padding:0 28px;border-radius:var(--br);background:var(--ac);color:var(--on);font-weight:650;font-size:1rem;letter-spacing:-.02em;text-decoration:none;line-height:1.3}
.b2{background:none;color:inherit;box-shadow:inset 0 0 0 1.5px color-mix(in srgb,currentColor 38%,transparent)}
.bs{display:flex;gap:10px;flex-wrap:wrap;margin-top:32px}
.ld{font-size:1.14rem;color:var(--ink2)}
.top{margin-bottom:52px}
.in{color:var(--ink2);max-width:38em}
.top .in{margin-top:16px}
.bd{color:var(--ink2);white-space:normal}
.pr{font-weight:650;white-space:nowrap;font-variant-numeric:tabular-nums;color:var(--at)}
.fr{display:flex;flex-wrap:wrap;gap:14px 44px}
.fr dt,.tb dt,.hr dt{color:var(--ink2);font-size:.9rem}
.fr dd,.tb dd,.hr dd{font-weight:650;line-height:1.55}
.rows{display:grid;grid-template-columns:1fr 1fr;column-gap:64px}
.rows li{display:flex;justify-content:space-between;gap:24px;align-items:flex-start;padding:19px 0;border-top:1px solid var(--line)}
.rows li p{color:var(--ink2);font-size:.95rem;line-height:1.65}
.hr{margin-top:28px}
.hr>div{display:flex;gap:20px;padding:12px 0;border-top:1px solid var(--line)}
.hr dt{flex:0 0 7.5em;padding-top:.1em}
.hr dd{margin:0}
.ad{font-size:1.24rem;font-weight:650;line-height:1.55}
.wy{color:var(--ink2);margin-top:12px}
.lg{font-family:var(--hf);font-weight:var(--hw);letter-spacing:var(--hl);text-decoration:none;color:inherit;line-height:1.3}
`,

  /* ── 맨 위 메뉴 ── */
  head: `
.head{position:relative;z-index:5}
.head .w{display:flex;align-items:center;min-height:78px;gap:28px}
.head .lg{font-size:1.36rem}
.head nav{display:flex;gap:30px;margin-inline:auto;font-weight:560;font-size:.98rem}
.head nav a{text-decoration:none;white-space:nowrap}
.head .b{flex:none;min-height:44px;padding:0 20px;font-size:.95rem;white-space:nowrap}
.mm{display:none}
`,
  'head-bar': '.head-bar{background:var(--bg)}',
  'head-over': `
.head-over{position:absolute;inset:0 0 auto;color:#fff}
.head-over .b{background:#fff;color:#16181a}
`,
  'head-thin': `
.head-thin nav{margin-right:0}
.head-thin .b{background:none;color:inherit;padding:0;border-radius:0;min-height:44px;text-decoration:underline;text-underline-offset:6px;text-decoration-thickness:1px}
`,
  'head-center': `
.head-center .w{display:grid;grid-template-columns:1fr auto 1fr;padding-top:26px;row-gap:14px}
.head-center .lg{grid-column:2;font-size:1.8rem;text-align:center}
.head-center .b{justify-self:end;background:none;color:var(--ink);padding:0;text-decoration:underline;text-underline-offset:6px;text-decoration-thickness:1px}
.head-center nav{grid-column:1/-1;justify-content:center;margin:0;padding:14px 0;border-block:1px solid var(--line);order:3}
`,
  'head-block': `
.head-block{border-bottom:3px solid var(--ink)}
.head-block .w{width:100%;padding-left:32px;gap:0;align-items:stretch}
.head-block .lg{font-size:1.6rem;margin-right:auto;align-self:center}
.head-block nav{margin:0;gap:0}
.head-block nav a{display:flex;align-items:center;padding:0 26px;border-left:1px solid var(--line);font-weight:680}
.head-block .b{min-height:78px;padding:0 32px;border-radius:0;font-weight:750;background:var(--ink);color:var(--bg)}
`,

  /* ── 첫 화면 ── */
  hero: `
.hero{padding-block:0}
.hero .fr{margin-top:36px}
`,
  'hero-full': `
.hero-full{display:flex;align-items:flex-end;min-height:clamp(620px,58vw,820px);padding:160px 0 68px;color:#fff;isolation:isolate;background:#22201d}
.hero-full .bg{position:absolute;inset:0;z-index:-2;border-radius:0}
.hero-full .sc{position:absolute;inset:0;z-index:-1;background:linear-gradient(180deg,rgb(0 0 0/.62) 0,rgb(0 0 0/.55) 10%,rgb(0 0 0/.14) 25%,rgb(0 0 0/.18) 40%,rgb(0 0 0/.55) 62%,rgb(0 0 0/.82) 100%);pointer-events:none}
.hero-full .w{display:grid;grid-template-columns:1.45fr 1fr;gap:0 64px;align-items:end}
.hero-full h1{grid-row:1/3;--h1:clamp(2.6rem,1.2rem + 4.3vw,5.1rem)}
.hero-full .ld{color:rgb(255 255 255/.92)}
.hero-full .bs{margin-top:24px}
.hero-full .fr{grid-column:1/-1;margin-top:40px;padding-top:22px;border-top:1px solid rgb(255 255 255/.42)}
.hero-full .fr dt{color:rgb(255 255 255/.8)}
.hero-full .b2{color:#fff}
`,
  'hero-cover': `
.hero-cover .tp{padding-top:88px}
.hero-cover h1{--h1:clamp(2.7rem,1.1rem + 5vw,5.7rem);line-height:1.2}
.hero-cover .sd{width:min(25em,100%);margin:44px 0 0 58.4%}
.hero-cover .bs{margin-top:24px}
.hero-cover .wide{margin:76px 0 0 max(32px,16.7vw);aspect-ratio:16/8;border-radius:0}
.hero-cover .fr{margin-top:0;padding-top:28px}
`,
  'hero-poster': `
.hero-poster{background:var(--ac);color:var(--on);padding:34px 0 60px}
.hero-poster .big{font-size:min(calc(min(var(--max),100vw - 64px)/(var(--n)*var(--wf))),19rem);line-height:1.04;text-wrap:nowrap}
.hero-poster .g{display:grid;grid-template-columns:7fr 6fr;gap:56px;margin-top:34px;align-items:end}
.hero-poster .im,.hero-poster .slot{aspect-ratio:16/10}
.hero-poster .tt{font-size:calc(clamp(1.6rem,1rem + 1.9vw,2.5rem)*var(--hx));line-height:1.28}
.hero-poster .ld{color:inherit;margin-top:18px}
.hero-poster .fr{padding-top:20px;margin-top:26px;border-top:2px solid currentColor;gap:12px 36px}
.hero-poster .fr dt{color:inherit}
.hero-poster .b{background:var(--on);color:var(--ac)}
.hero-poster .b2{background:none;color:inherit;box-shadow:inset 0 0 0 2px currentColor}
.hero-poster .bs{margin-top:28px}
`,
  'hero-arch': `
.hero-arch{background:var(--alt);padding:56px 0 108px}
.hero-arch>.w{display:grid;grid-template-columns:1.06fr 1fr;gap:56px;align-items:center}
.hero-arch .ld{margin-top:24px;max-width:27em}
.hero-arch .ps{position:relative;padding-left:15%}
.hero-arch .a{aspect-ratio:5/6;border-radius:999px 999px var(--r) var(--r)}
.hero-arch .c{position:absolute;left:0;bottom:-36px;width:40%;aspect-ratio:1;min-height:0;border-radius:50%;border:9px solid var(--alt)}
`,
  'hero-facts': `
.hero-facts{padding:52px 0 0}
.hero-facts>.w:first-child{display:grid;grid-template-columns:1.2fr 1fr;gap:72px;align-items:end}
.hero-facts .ld{margin-top:20px;max-width:30em}
.hero-facts .tb{border-top:2px solid var(--ink)}
.hero-facts .tb>div{display:flex;gap:20px;padding:15px 2px;border-bottom:1px solid var(--line)}
.hero-facts .tb dt{flex:0 0 7em;padding-top:.1em}
.hero-facts .wide{margin-top:52px;aspect-ratio:3/1.08}
`,
  'hero-stage': `
.hero-stage{display:grid;grid-template-columns:5fr 7fr;min-height:clamp(640px,56vw,820px)}
.hero-stage .tall{border-radius:0;height:100%;min-height:560px}
.hero-stage .tx{display:flex;flex-direction:column;justify-content:space-between;gap:72px;padding:64px max(32px,calc((100vw - var(--max))/2)) 64px clamp(36px,6vw,104px)}
.hero-stage h1{--h1:clamp(2.5rem,1.2rem + 3.8vw,4.7rem);line-height:1.26}
.hero-stage .lo{max-width:27em;margin-left:auto}
.hero-stage .fr{padding-top:20px;border-top:1px solid var(--line);flex-direction:column;gap:8px}
.hero-stage .fr div{display:flex;gap:16px}
.hero-stage .fr dt{flex:0 0 5em}
`,
  'hero-collage': `
.hero-collage{padding:40px 0 0}
.hero-collage>.w{display:grid;grid-template-columns:repeat(12,1fr);gap:28px}
.hero-collage .p1{grid-column:1/6;grid-row:1/3;aspect-ratio:4/5.5}
.hero-collage .tx{grid-column:6/13;padding:28px 0 44px 44px;align-self:end}
.hero-collage .ld{margin-top:20px;max-width:28em}
.hero-collage .p2{grid-column:6/10;aspect-ratio:1/1;margin-left:44px}
.hero-collage .p3{grid-column:10/13;aspect-ratio:3/4.1;margin-top:56px}
`,
  'hero-shelf': `
.hero-shelf{padding:44px 0 0}
.hero-shelf .tx{display:grid;grid-template-columns:1.3fr 1fr;gap:56px;align-items:end;margin-bottom:40px}
.hero-shelf .bs{margin-top:20px}
.hero-shelf .fr{margin:0 0 32px}
.hero-shelf .g{display:grid;grid-template:"a a b c" 270px "a a d d" 270px/1fr 1fr 1fr 1fr;gap:16px}
.hero-shelf .p0{grid-area:a}
.hero-shelf .p1{grid-area:b}
.hero-shelf .p2{grid-area:c}
.hero-shelf .p3{grid-area:d}
.hero-shelf .im,.hero-shelf .slot{height:100%;min-height:0}
`,

  /* ── 소개 ── */
  'about-statement': `
.about-statement h2{font-size:calc(clamp(1.85rem,1.2rem + 2.3vw,3.2rem)*var(--hx));max-width:17em;line-height:1.36}
.about-statement .bd{margin:56px 0 0 33.4%;columns:2;column-gap:48px}
`,
  'about-split': `
.about-split .w{display:grid;grid-template-columns:1fr 1fr;gap:80px;align-items:center}
.about-split .im,.about-split .slot{aspect-ratio:4/4.8}
.about-split .bd{margin-top:22px}
.about-split .pt{margin-top:34px}
.about-split .pt>div{display:grid;grid-template-columns:9em 1fr;gap:16px;padding:16px 0;border-top:1px solid var(--line)}
.about-split .pt p{color:var(--ink2)}
`,
  'about-columns': `
.about-columns .hd2{display:grid;grid-template-columns:5fr 7fr;gap:64px}
.about-columns .bd{columns:2;column-gap:44px;padding-top:.5em}
.about-columns .pt{display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:36px;margin-top:80px}
.about-columns .pt>div{border-top:1px solid var(--ink);padding-top:18px}
.about-columns .pt p{color:var(--ink2);margin-top:6px}
`,
  'about-points': `
.about-points{background:var(--deep);color:var(--ond)}
.about-points .w{display:grid;grid-template-columns:5fr 7fr;gap:88px}
.about-points .bd{color:var(--ond2);margin-top:22px}
.about-points .pt>div{padding:26px 0;border-top:2px solid color-mix(in srgb,var(--ond) 34%,transparent)}
.about-points .pt>div:last-child{padding-bottom:0}
.about-points h3{font-family:var(--hf);font-weight:var(--hw);letter-spacing:var(--hl);font-size:calc(1.75rem*var(--hx));line-height:1.35}
.about-points .pt p{color:var(--ond2);margin-top:4px}
`,
  'about-overlap': `
.about-overlap .im,.about-overlap .slot{width:82%;aspect-ratio:21/10.4}
.about-overlap .tx{position:relative;width:56%;margin:-128px 0 0 auto;padding:52px 0 0 56px;background:var(--sec,var(--bg));border-radius:var(--r) 0 0 0}
.about-overlap .bd{margin-top:18px}
`,

  /* ── 메뉴, 상품 ── */
  'menu-cards': `
.menu-cards .g{display:grid;gap:36px 26px}
.menu-cards .n1{grid-template-columns:minmax(0,560px)}
.menu-cards .n2{grid-template-columns:1fr 1fr}
.menu-cards .n3{grid-template-columns:repeat(3,1fr)}
.menu-cards .n4{grid-template-columns:repeat(4,1fr)}
.menu-cards .im{aspect-ratio:4/4.3;margin-bottom:18px}
.menu-cards .l{display:flex;justify-content:space-between;gap:16px;align-items:baseline}
.menu-cards .cd>p{color:var(--ink2);font-size:.97rem;line-height:1.65;margin-top:4px}
.menu-cards .rows{margin-top:52px}
`,
  'menu-lines': `
.menu-lines .w{max-width:780px}
.menu-lines .top{text-align:center}
.menu-lines .in{margin-inline:auto}
.menu-lines li{padding:17px 0}
.menu-lines .l{display:flex;align-items:baseline;gap:14px}
.menu-lines .l i{flex:1;border-bottom:1px dotted color-mix(in srgb,var(--ink) 50%,transparent)}
.menu-lines h3{font-family:var(--hf);font-weight:var(--hw);letter-spacing:var(--hl);font-size:calc(1.36rem*var(--hx))}
.menu-lines .pr{color:var(--ink);font-weight:560}
.menu-lines li p{color:var(--ink2);font-size:.97rem}
`,
  'menu-table': `
.menu-table .top{display:grid;grid-template-columns:1fr 1fr;gap:16px 64px;align-items:end;margin-bottom:36px}
.menu-table .top .in{margin:0}
.menu-table .rows{border-top:2px solid var(--ink)}
.menu-table .rows li:nth-child(-n+2){border-top:0}
`,
  'menu-shelf': `
.menu-shelf .sl{display:flex;gap:20px;overflow-x:auto;scroll-snap-type:x proximity;padding:0 max(32px,calc((100vw - var(--max))/2)) 14px;scrollbar-width:thin;scrollbar-color:var(--line) transparent}
.menu-shelf .cd{flex:0 0 300px;scroll-snap-align:center;display:flex;flex-direction:column}
.menu-shelf .im{aspect-ratio:1/1.05;margin-bottom:18px}
.menu-shelf .cd p{color:var(--ink2);font-size:.97rem;line-height:1.65;margin:2px 0 10px}
.menu-shelf .cd .pr{margin-top:auto}
.menu-shelf .no{justify-content:flex-end;padding:28px;border-radius:var(--r);background:color-mix(in srgb,var(--ac) 12%,var(--sec,var(--bg)))}
.menu-shelf .no .pr{margin:0}
`,
  'menu-feature': `
.menu-feature .w{display:grid;grid-template-columns:1fr 1fr;gap:80px;align-items:start}
.menu-feature .im,.menu-feature .slot{aspect-ratio:4/4.9;margin-bottom:20px}
.menu-feature .l{display:flex;justify-content:space-between;gap:20px;align-items:baseline}
.menu-feature .l h3{font-family:var(--hf);font-weight:var(--hw);letter-spacing:var(--hl);font-size:calc(1.5rem*var(--hx))}
.menu-feature .big>p{color:var(--ink2)}
.menu-feature .top{margin-bottom:44px}
.menu-feature .rows{grid-template-columns:1fr;border-bottom:1px solid var(--line)}
`,
  'menu-tiles': `
.menu-tiles .g{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}
.menu-tiles li{display:flex;flex-direction:column;min-height:230px;padding:26px 26px 24px;border-radius:calc(var(--r)*.6);background:var(--alt)}
.on-alt.menu-tiles li{background:var(--bg)}
.menu-tiles.menu-tiles li:nth-child(6n+1),.menu-tiles.menu-tiles li:nth-child(6n+5){background:var(--ac);color:var(--on)}
.menu-tiles.menu-tiles li:nth-child(6n+3),.menu-tiles.menu-tiles li:nth-child(6n+4){background:var(--deep);color:var(--ond)}
.menu-tiles h3{font-family:var(--hf);font-weight:var(--hw);letter-spacing:var(--hl);font-size:calc(1.85rem*var(--hx));line-height:1.25}
.menu-tiles li p{margin-top:10px;line-height:1.6}
.menu-tiles .pr{margin-top:auto;padding-top:18px;color:inherit;font-size:1.15rem}
`,

  /* ── 진행 순서 ── */
  steps: '.steps .n{font-family:var(--hf);font-weight:var(--hw);line-height:1}.steps li p{color:var(--ink2)}',
  'steps-row': `
.steps-row ol{display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:36px 28px}
.steps-row li{border-top:2px solid var(--ink);padding-top:20px}
.steps-row .n{display:block;font-size:1.5rem;color:var(--at);margin-bottom:34px}
.steps-row li p{margin-top:6px}
`,
  'steps-rail': `
.steps-rail .w{display:grid;grid-template-columns:5fr 7fr;gap:64px;align-items:start}
.steps-rail li{position:relative;display:grid;grid-template-columns:34px 1fr;gap:26px;padding-bottom:44px}
.steps-rail li:last-child{padding-bottom:0}
.steps-rail li:not(:last-child)::before{content:"";position:absolute;left:16.5px;top:36px;bottom:0;width:1px;background:var(--line)}
.steps-rail .n{display:grid;place-items:center;width:34px;height:34px;border:1px solid var(--ink);border-radius:50%;font-size:1rem;font-family:var(--bf);font-weight:600}
.steps-rail h3{font-size:1.24rem;padding-top:.1em}
.steps-rail li p{margin-top:4px}
`,
  'steps-cards': `
.steps-cards ol{display:grid;grid-template-columns:repeat(2,1fr);gap:16px}
.steps-cards li{display:flex;gap:22px;padding:30px;border-radius:var(--r);background:color-mix(in srgb,var(--ac) 9%,var(--sec,var(--bg)))}
.steps-cards .n{flex:none;display:grid;place-items:center;width:46px;height:46px;border-radius:50%;background:var(--ac);color:var(--on);font-size:1.25rem}
.steps-cards h3{font-size:1.2rem}
`,
  'steps-big': `
.steps-big li{display:grid;grid-template-columns:150px 1fr 1.1fr;gap:24px;padding:26px 0;border-top:3px solid var(--ink)}
.steps-big li>div{display:contents}
.steps-big .n{font-size:4.6rem;color:var(--at);line-height:.95}
.steps-big h3{font-family:var(--hf);font-weight:var(--hw);letter-spacing:var(--hl);font-size:calc(1.85rem*var(--hx));line-height:1.3}
.steps-big li p{padding-top:.4em}
`,

  /* ── 사진 ── */
  photos: '.photos figcaption{color:var(--ink2);font-size:.93rem;margin-top:12px;line-height:1.6}',
  'photos-strip': `
.photos-strip{padding-inline:0}
.photos-strip .g{display:flex;gap:8px}
.photos-strip figure{flex:1.25 1 0;min-width:0}
.photos-strip figure:nth-child(1){flex-grow:1.9}
.photos-strip figure:nth-child(2){flex-grow:1}
.photos-strip .im,.photos-strip .slot{height:clamp(300px,34vw,500px);border-radius:0}
.photos-strip figcaption{padding-inline:20px}
`,
  'photos-pair': `
.photos-pair .g{display:grid;grid-template-columns:7fr 5fr;gap:44px;align-items:start}
.photos-pair figure:nth-child(1) .im{aspect-ratio:4/3.1}
.photos-pair figure:nth-child(2){margin-top:130px}
.photos-pair figure:nth-child(2) .im{aspect-ratio:4/4.9}
`,
  'photos-mosaic': `
.photos-mosaic .g{display:grid;grid-template-columns:repeat(4,1fr);grid-auto-rows:270px;gap:14px}
.photos-mosaic figure{position:relative;min-height:0}
.photos-mosaic .im,.photos-mosaic .slot{height:100%;min-height:0}
.photos-mosaic figure:nth-child(1){grid-area:span 2/span 2}
.photos-mosaic figure:nth-child(2),.photos-mosaic .n3 figure:nth-child(3){grid-column:span 2}
.photos-mosaic .n2 figure:nth-child(2){grid-row:span 2}
.photos-mosaic .n1 figure{grid-column:span 4}
.photos-mosaic figcaption{position:absolute;left:12px;bottom:12px;margin:0;padding:4px 11px;border-radius:min(var(--r),8px);background:rgb(15 15 15/.68);color:#fff;font-size:.85rem;max-width:calc(100% - 24px)}
`,
  'photos-grid': `
.photos-grid .g{display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:32px 24px}
.photos-grid .im,.photos-grid .slot{aspect-ratio:4/4.4}
`,

  /* ── 후기 자리 ── */
  reviews:
    '.reviews blockquote footer{color:var(--ink2);font-size:.95rem;margin-top:14px}.reviews footer{background:none}',
  'reviews-three': `
.reviews-three .g{display:grid;grid-template-columns:repeat(3,1fr);gap:18px}
.reviews-three blockquote{display:flex;flex-direction:column;justify-content:space-between;min-height:190px;padding:26px;border:1.5px dashed color-mix(in srgb,var(--ink2) 55%,transparent);border-radius:var(--r)}
`,
  'reviews-one': `
.reviews-one .top{margin-bottom:36px}
.reviews-one .top h2{font-size:1.1rem;font-family:var(--bf);font-weight:700;letter-spacing:-.02em}
.reviews-one blockquote{max-width:880px;padding:34px 0;border-block:1.5px dashed color-mix(in srgb,var(--ink2) 55%,transparent)}
.reviews-one blockquote>p{font-family:var(--hf);font-weight:var(--hw);letter-spacing:var(--hl);font-size:calc(clamp(1.5rem,1.1rem + 1.5vw,2.3rem)*var(--hx));line-height:1.45}
.reviews-one blockquote+blockquote{display:none}
`,

  /* ── 자주 묻는 것 ── */
  faq: `
.faq .sm{position:relative;display:block;padding:21px 44px 21px 0;font-weight:650;font-size:1.08rem;line-height:1.5;cursor:pointer;list-style:none}
.faq .sm::-webkit-details-marker{display:none}
.faq .sm::before,.faq .sm::after{content:"";position:absolute;right:6px;top:50%;width:15px;height:1.6px;background:currentColor}
.faq .sm::after{transform:rotate(90deg)}
.faq details[open] .sm::after{transform:none}
.faq div.dt .sm::before,.faq div.dt .sm::after{display:none}
.faq .dt>p{padding:0 44px 24px 0;color:var(--ink2)}
`,
  'faq-side': `
.faq-side .w{display:grid;grid-template-columns:4fr 8fr;gap:64px;align-items:start}
.faq-side .dt{border-top:1px solid var(--line)}
.faq-side .dt:first-child{border-top:2px solid var(--ink)}
.faq-side .dt:last-child{border-bottom:1px solid var(--line)}
`,
  'faq-open': `
.faq-open .g{display:grid;grid-template-columns:1fr 1fr;gap:44px 72px;margin-top:52px}
.faq-open h3{font-size:1.16rem}
.faq-open .g p{color:var(--ink2);margin-top:8px}
`,
  'faq-fold': `
.faq-fold .w{max-width:860px}
.faq-fold h2{margin-bottom:36px}
.faq-fold .dt{margin-top:10px;padding:0 26px;border-radius:min(var(--r),20px);background:color-mix(in srgb,var(--ac) 8%,var(--bg))}
.on-alt.faq-fold .dt{background:var(--bg)}
`,

  /* ── 오시는 길, 시간 ── */
  visit: `
.mp{position:relative;overflow:hidden;min-height:400px;border-radius:var(--r);background:color-mix(in srgb,var(--ink) 13%,var(--bg))}
.mp svg{position:absolute;inset:0}
.mp span{position:absolute;left:14px;bottom:14px;padding:5px 12px;border-radius:min(var(--r),8px);background:var(--bg);color:var(--ink2);font-size:.86rem}
.visit h2{margin-bottom:26px}
`,
  'visit-panel': '.visit-panel .w{display:grid;grid-template-columns:5fr 6fr;gap:72px;align-items:stretch}',
  'visit-columns': `
.visit-columns .g{display:grid;grid-template-columns:repeat(3,1fr);gap:48px;border-top:1px solid var(--ink);padding-top:26px}
.visit-columns .hr{margin:-12px 0 0}
.visit-columns .hr>div:first-child{border-top:0}
.visit-columns .wy{margin:0}
.visit-columns .ad{font-family:var(--hf);font-weight:var(--hw);letter-spacing:var(--hl);font-size:calc(1.42rem*var(--hx))}
`,
  'visit-card': `
.visit-card{isolation:isolate;padding-block:88px}
.visit-card .bg{position:absolute;inset:0;z-index:-1;border-radius:0}
.visit-card .tx{width:min(480px,100%);padding:44px 40px;border-radius:var(--r);background:var(--bg)}
.visit-card h2{margin-bottom:18px}
.visit-card .hr{margin-top:20px}
.visit-card .wy{margin-top:16px}
`,
  'visit-wide': `
.visit-wide{background:var(--deep);color:var(--ond)}
.visit-wide .in{color:var(--ond2);margin-bottom:14px}
.visit-wide .ad{font-size:calc(clamp(1.9rem,1.2rem + 2.6vw,3.5rem)*var(--hx));font-family:var(--hf);font-weight:var(--hw);line-height:1.3;margin:0}
.visit-wide .g{display:grid;grid-template-columns:1fr 1fr;gap:72px;margin-top:52px}
.visit-wide .hr{margin:0}
.visit-wide .hr>div{border-color:color-mix(in srgb,var(--ond) 26%,transparent)}
.visit-wide .hr dt,.visit-wide .wy{color:var(--ond2)}
.visit-wide .wy{margin:0;padding-top:12px;border-top:1px solid color-mix(in srgb,var(--ond) 26%,transparent)}
`,

  /* ── 문의 ── */
  contact: `
.contact .vl{display:inline-block;text-decoration:none;font-variant-numeric:tabular-nums;line-height:1.3}
.fm{display:grid;gap:14px;padding:30px;border-radius:var(--r);background:var(--bg);color:var(--ink);text-align:left;box-shadow:0 0 0 1px var(--line)}
.fm div>span{font-size:.92rem;font-weight:600}
.fm i{display:block;height:46px;margin-top:5px;border:1px solid var(--line);border-radius:min(var(--r),10px)}
.fm .lg2{height:96px}
.fm .b{margin-top:4px;background:var(--ac)!important;color:var(--on)!important}
`,
  'contact-band': `
.contact-band{background:var(--ac);color:var(--on);padding-block:84px}
.contact-band .w{display:grid;grid-template-columns:1.2fr 1fr;gap:56px;align-items:center}
.contact-band .tx p{margin-top:12px}
.contact-band .ac{display:flex;flex-direction:column;align-items:flex-end;gap:18px}
.contact-band .ac .fm{width:100%}
.contact-band .vl{font-weight:750;font-size:1.9rem;letter-spacing:-.03em}
.contact-band .b{background:var(--on);color:var(--ac)}
`,
  'contact-quiet': `
.contact-quiet .w{max-width:760px;text-align:center}
.contact-quiet p{color:var(--ink2);margin-top:14px}
.contact-quiet .vl{display:block;margin-top:30px;font-size:calc(clamp(2rem,1.3rem + 2.8vw,3.6rem)*var(--hx))}
.contact-quiet .b{margin-top:26px}
.contact-quiet .fm{margin-top:36px}
`,
  'contact-giant': `
.contact-giant{background:var(--ac);color:var(--on);padding-block:64px 56px}
.contact-giant .in{color:inherit;font-weight:650;font-size:1.2rem;max-width:none}
.contact-giant .vl{display:block;margin:10px 0 22px;font-size:min(calc(min(var(--max),100vw - 64px)/(var(--v)*.94)),13rem);line-height:1.15;white-space:nowrap}
.contact-giant .lo{display:flex;justify-content:space-between;align-items:center;gap:32px;padding-top:24px;border-top:3px solid currentColor}
.contact-giant .lo .fm{flex:0 1 460px}
.contact-giant .b{background:var(--on);color:var(--ac);flex:none}
.contact-giant h2{font-size:calc(clamp(2.4rem,1rem + 5.6vw,6rem)*var(--hx));line-height:1.14;margin-bottom:30px}
`,
  'contact-split': `
.contact-split{background:var(--deep);color:var(--ond)}
.contact-split .w{display:grid;grid-template-columns:1fr 1fr;gap:72px;align-items:center}
.contact-split .tx p{color:var(--ond2);margin-top:16px}
.contact-split .bx{display:grid;gap:22px;justify-items:start;padding:44px;border-radius:var(--r);box-shadow:inset 0 0 0 1px color-mix(in srgb,var(--ond) 32%,transparent)}
.contact-split .vl{font-size:calc(clamp(1.7rem,1.2rem + 1.7vw,2.6rem)*var(--hx))}
`,
  'contact-card': `
.contact-card .bx{display:grid;justify-items:center;padding:72px 32px;border-radius:calc(var(--r)*1.4);background:color-mix(in srgb,var(--ac) 13%,var(--sec,var(--bg)));text-align:center}
.contact-card .bx>p{color:var(--ink2);margin-top:14px;max-width:34em}
.contact-card .vl{margin-top:22px;font-size:calc(2.1rem*var(--hx))}
.contact-card .b{margin-top:22px}
.contact-card .fm{width:min(480px,100%);margin-top:30px}
`,

  /* ── 맨 아래 ── */
  foot: `
.foot{padding:44px 0 52px;font-size:.93rem;line-height:1.75}
.foot .w{display:grid;grid-template-columns:1fr 1.3fr 1.3fr;gap:32px;align-items:start}
.foot .lg{font-size:1.24rem}
`,
  'foot-line': '.foot-line{border-top:1px solid var(--line);color:var(--ink2)}.foot-line .lg{color:var(--ink)}',
  'foot-deep': '.foot-deep{background:var(--deep);color:var(--ond2)}.foot-deep .lg{color:var(--ond)}',

  /* ── 좁은 화면 ── */
  end: `
.contact+.foot-deep{border-top:1px solid color-mix(in srgb,var(--ond) 22%,transparent)}
.contact-band+.foot-deep{border-top:0}
@media(max-width:960px){.head nav{display:none}.head .lg{margin-right:auto}
.head .mm{display:block;flex:none;position:relative}.mm summary{display:flex;white-space:nowrap;align-items:center;min-height:44px;font-weight:600;cursor:pointer;list-style:none}.mm summary::-webkit-details-marker{display:none}
.mm>div{position:absolute;right:0;top:48px;display:grid;min-width:190px;padding:8px 0;background:var(--bg);color:var(--ink);box-shadow:0 0 0 1px var(--line),0 18px 40px rgb(0 0 0/.18);border-radius:min(var(--r),14px)}.mm a{padding:11px 20px;text-decoration:none}
.head-center .w{display:flex;padding-top:0}.head-center .lg{font-size:1.45rem;text-align:left}.head-center{border-bottom:1px solid var(--line)}
.head-block .mm summary{height:100%;padding:0 20px;border-left:1px solid var(--line)}.head-block .mm>div{top:100%}
.rows{column-gap:40px}.about-split .w,.menu-feature .w,.visit-panel .w,.contact-split .w{gap:44px}}
@media(max-width:760px){body{font-size:16.5px}h1{font-size:min(calc(var(--h1)*var(--hx)),calc((100vw - 42px)/(var(--tw)*var(--wf))))}.w{width:calc(100% - 40px)}section{padding-block:calc(var(--pad)*.58)}.hero{padding-block:0}
.head .w{min-height:62px;gap:16px}.head .lg{font-size:1.18rem}.head .b{min-height:40px;padding:0 15px;font-size:.9rem}.head-thin .b,.head-center .b{padding:0}
.head-block .w{width:100%;padding-left:20px;min-height:58px;gap:0}.head-block .b{min-height:58px;padding:0 18px}.head-block .lg{font-size:1.25rem}
.head .long{display:none}
.top{margin-bottom:32px}.ld{font-size:1.05rem}.bs{margin-top:24px}.bs .b{flex:1 1 auto}.rows{grid-template-columns:1fr}.top .in{margin-top:12px}
.hero-full{min-height:0;padding:300px 0 36px}.hero-full .w{display:block}.hero-full .ld{margin-top:16px}.hero-full .fr{margin-top:26px}
.hero-full .sc{background:linear-gradient(180deg,rgb(0 0 0/.4) 0,rgb(0 0 0/.04) 26%,rgb(0 0 0/.72) 68%,rgb(0 0 0/.84) 100%)}
.hero-cover .tp{padding-top:44px}.hero-cover .sd{margin:24px 0 0;width:100%}.hero-cover .wide{margin:40px 0 0 20px;aspect-ratio:4/3.4}
.hero-poster{padding:22px 0 36px}.hero-poster .big{font-size:min(calc((100vw - 40px)/(var(--n)*var(--wf))),12rem)}.hero-poster .g{grid-template-columns:1fr;gap:26px;margin-top:20px}.hero-poster .g .im{aspect-ratio:4/3}
.hero-arch{padding:32px 0 72px}.hero-arch>.w{grid-template-columns:1fr;gap:36px}.hero-arch .ps{padding-left:18%}.hero-arch .ld{margin-top:18px}
.hero-facts{padding:28px 0 0}.hero-facts>.w:first-child{grid-template-columns:1fr;gap:30px}.hero-facts .wide{margin-top:30px;aspect-ratio:4/2.7}
.hero-stage{display:flex;flex-direction:column-reverse;min-height:0}.hero-stage .tall{min-height:0;aspect-ratio:4/4.4;height:auto}.hero-stage .tx{padding:36px 20px 40px;gap:24px}.hero-stage .lo{margin-left:0}
.hero-collage{padding:16px 0 0}.hero-collage>.w{grid-template-columns:repeat(6,1fr);gap:12px}.hero-collage .tx{grid-column:1/-1;grid-row:1;padding:16px 0 20px}.hero-collage .p1{grid-column:1/4;grid-row:2/4}.hero-collage .p2{grid-column:4/7;margin:0;aspect-ratio:1.1}.hero-collage .p3{grid-column:4/7;margin:0;aspect-ratio:auto}
.hero-shelf{padding:28px 0 0}.hero-shelf .tx{grid-template-columns:1fr;gap:16px;margin-bottom:26px}.hero-shelf .g{grid-template:"a a" 250px "b c" 160px "d d" 180px/1fr 1fr;gap:10px}
.about-statement .bd{margin:26px 0 0;columns:1}.about-split .w,.about-columns .hd2,.about-points .w{grid-template-columns:1fr;gap:30px}.about-split .im{aspect-ratio:4/3.6}.about-split .pt>div{grid-template-columns:1fr;gap:2px}
.about-columns .bd{columns:1;padding:0}.about-columns .hd2{gap:18px}.about-columns .pt{margin-top:40px;gap:24px;grid-template-columns:1fr}
.about-overlap .im{width:100%;aspect-ratio:4/3}.about-overlap .tx{width:calc(100% - 28px);margin-top:-56px;padding:30px 0 0 26px}
.menu-cards .g{grid-template-columns:1fr 1fr!important;gap:26px 14px}.menu-cards .g .cd:first-child:nth-last-child(odd){grid-column:1/-1}.menu-cards .g .cd:first-child:nth-last-child(odd) .im{aspect-ratio:4/3}.menu-cards .l{display:block}.menu-cards .im{margin-bottom:12px}.menu-cards .rows{margin-top:30px}
.menu-lines li{padding:13px 0}.menu-lines h3{font-size:calc(1.18rem*var(--hx))}.menu-table .top{grid-template-columns:1fr;margin-bottom:24px}.menu-table .rows li:nth-child(2){border-top:1px solid var(--line)}
.menu-shelf .sl{padding-inline:20px;gap:14px}.menu-shelf .cd{flex-basis:236px}.menu-shelf .no{padding:22px}
.menu-feature .w{grid-template-columns:1fr;gap:34px}.menu-feature .im{aspect-ratio:4/3.6}.menu-feature .top{margin-bottom:24px}
.menu-tiles .g{grid-template-columns:1fr;gap:6px}.menu-tiles li{min-height:0;padding:22px}.menu-tiles .pr{padding-top:12px}.menu-tiles h3{font-size:calc(1.5rem*var(--hx))}
.steps-row ol{grid-template-columns:1fr;gap:0}.steps-row li{display:grid;grid-template-columns:44px 1fr;border-top:1px solid var(--line);padding:18px 0}.steps-row .n{margin:.15em 0 0}
.steps-rail .w{grid-template-columns:1fr;gap:0}.steps-rail li{gap:18px;padding-bottom:30px}.steps-cards ol{grid-template-columns:1fr;gap:10px}.steps-cards li{padding:22px;gap:16px}.steps-cards .n{width:38px;height:38px;font-size:1.05rem}
.steps-big li{grid-template-columns:62px 1fr;gap:4px 12px;padding:18px 0}.steps-big .n{font-size:2.7rem;grid-row:1/3}.steps-big h3{font-size:calc(1.4rem*var(--hx))}
.photos-strip .g{overflow-x:auto;scroll-snap-type:x mandatory;padding-inline:20px;scrollbar-width:none}.photos-strip figure{flex:0 0 80%!important;scroll-snap-align:center}.photos-strip .im{height:300px}.photos-strip figcaption{padding-inline:2px}
.photos-pair .g{grid-template-columns:1fr;gap:24px}.photos-pair figure:nth-child(2){margin:0 0 0 22%}.photos-mosaic .g{grid-template-columns:1fr 1fr;grid-auto-rows:164px;gap:10px}.photos-mosaic .g figure:nth-child(1){grid-area:span 1/span 2}.photos-mosaic .n4 figure:nth-child(1){grid-row:span 2}
.photos-grid .g{grid-template-columns:1fr 1fr;gap:20px 12px}.photos-grid figure:first-child:nth-last-child(odd){grid-column:1/-1}.photos-grid figure:first-child:nth-last-child(odd) .im{aspect-ratio:4/3}
.reviews-three .g{grid-template-columns:1fr;gap:10px}.reviews-three blockquote{min-height:0;padding:22px}.reviews-one blockquote{padding:26px 0}
.faq-side .w{grid-template-columns:1fr;gap:26px}.faq-open .g{grid-template-columns:1fr;gap:28px;margin-top:30px}.faq-fold .dt{padding:0 20px}.faq .sm{font-size:1.02rem;padding-block:18px}.faq-fold h2{margin-bottom:24px}
.visit h2{margin-bottom:18px}.visit-panel .w,.visit-columns .g,.visit-wide .g{grid-template-columns:1fr;gap:30px}.mp{min-height:260px}.visit-card{padding:220px 0 0}.visit-card .w{width:100%}.visit-card .tx{width:100%;padding:32px 20px;border-radius:var(--r) var(--r) 0 0}.visit-card .bg{bottom:auto;height:260px}.visit-wide .g{margin-top:30px}
.contact-band{padding-block:52px}.contact-band .w,.contact-split .w{grid-template-columns:1fr;gap:26px}.contact-band .ac{align-items:stretch}.contact-split .bx{padding:28px 22px;justify-items:stretch}.contact-giant{padding-block:42px}.contact-giant .vl{font-size:min(calc((100vw - 40px)/(var(--v)*.94)),9rem);margin-block:6px 16px}.contact-giant .lo{display:grid;gap:18px;justify-content:stretch}.contact-giant .b{width:100%}.contact-card .bx{padding:44px 20px}.fm{padding:22px}
.foot{padding:32px 0 40px}.foot .w{grid-template-columns:1fr;gap:12px}}
@media(prefers-reduced-motion:reduce){html{scroll-behavior:auto}}
`,
};
