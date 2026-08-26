/**
 * 준비된 예시 3종 — 키가 없어도 흐름을 끝까지 체험하게 한다.
 *
 * 여기 있는 것들이 곧 "AI가 만들면 이 정도가 나온다"의 기준선이다.
 * 그래서 대충 만들지 않았다. 규칙(JS 없음·외부 자원 없음·시스템 글꼴)도 그대로 지킨다.
 */

const BASE = `*{box-sizing:border-box}
html{-webkit-text-size-adjust:100%}
body{margin:0;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI','Apple SD Gothic Neo','Malgun Gothic',sans-serif;
  line-height:1.65;word-break:keep-all;overflow-wrap:break-word;-webkit-font-smoothing:antialiased}
h1,h2,h3,p{margin:0}
a{text-decoration:none}
.wrap{max-width:960px;margin:0 auto;padding:0 24px}`;

const SAMPLES = [
  {
    key: 'landing',
    match: /랜딩|판매|출시|신청|모집|이벤트|서비스 소개|앱|제품|런칭/,
    title: '작은 브랜드를 위한 촬영 스튜디오 — 하루빛',
    label: '랜딩 페이지',
    html: `<!DOCTYPE html>
<html lang="ko">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>작은 브랜드를 위한 촬영 스튜디오 — 하루빛</title>
<style>
${BASE}
:root{--ink:#191b1f;--ink2:#585f6b;--line:#e6e8ee;--accent:#c2542f;--paper:#fffdf9}
body{background:var(--paper);color:var(--ink)}
.top{padding:88px 0 72px;background:
  radial-gradient(720px 320px at 82% -10%, #f6e2d6, transparent 70%), var(--paper)}
.eyebrow{font-size:.8rem;font-weight:700;letter-spacing:.04em;color:var(--accent)}
h1{font-size:clamp(2.1rem,1.3rem+2.8vw,3.2rem);font-weight:800;letter-spacing:-.035em;
  line-height:1.14;margin:12px 0 18px;max-width:19ch}
.lede{font-size:1.06rem;color:var(--ink2);max-width:52ch}
.cta{display:inline-flex;align-items:center;min-height:52px;padding:0 30px;margin-top:32px;
  border-radius:999px;background:var(--accent);color:#fff;font-weight:700;font-size:.95rem}
.cta+.cta{background:transparent;color:var(--ink);border:1px solid var(--line);margin-left:10px}
.strip{display:grid;grid-template-columns:repeat(3,1fr);gap:1px;background:var(--line);
  border-top:1px solid var(--line);border-bottom:1px solid var(--line);margin-top:72px}
.strip div{background:var(--paper);padding:28px 24px}
.strip b{display:block;font-size:1.7rem;font-weight:800;letter-spacing:-.02em}
.strip span{font-size:.85rem;color:var(--ink2)}
section{padding:72px 0}
h2{font-size:1.5rem;font-weight:750;letter-spacing:-.02em;margin-bottom:28px}
.cards{display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:20px}
.card{border:1px solid var(--line);border-radius:18px;padding:26px;background:#fff}
.card .fig{height:120px;border-radius:12px;margin-bottom:18px;
  background:linear-gradient(140deg,#f3ddd0,#e7e9f0)}
.card h3{font-size:1.05rem;font-weight:700;margin-bottom:6px}
.card p{font-size:.92rem;color:var(--ink2)}
.price{border:1px solid var(--line);border-radius:18px;padding:30px;background:#fff;max-width:420px}
.price .n{font-size:2.2rem;font-weight:800;letter-spacing:-.03em}
.price ul{margin:18px 0 0;padding-left:1.1em;color:var(--ink2);font-size:.92rem}
.foot{padding:48px 0;border-top:1px solid var(--line);font-size:.85rem;color:var(--ink2)}
@media(max-width:620px){.strip{grid-template-columns:1fr}.top{padding:64px 0 52px}}
</style>
</head>
<body>
  <div class="top"><div class="wrap">
    <p class="eyebrow">서울 성수 · 자연광 스튜디오</p>
    <h1>작은 브랜드도 잘 찍힌 사진으로 팔린다</h1>
    <p class="lede">제품 하나로 시작하는 브랜드를 위해 만들었습니다.
      촬영부터 보정까지 하루 안에 끝내고, 쓸 수 있는 형태로 정리해 드립니다.</p>
    <a class="cta" href="#price">촬영 예약하기</a><a class="cta" href="#work">작업 보기</a>
  </div>
    <div class="wrap"><div class="strip">
      <div><b>하루</b><span>촬영부터 전달까지</span></div>
      <div><b>40컷</b><span>기본 제공 보정본</span></div>
      <div><b>218팀</b><span>지금까지 함께한 브랜드</span></div>
    </div></div>
  </div>

  <section id="work"><div class="wrap">
    <h2>이렇게 찍습니다</h2>
    <div class="cards">
      <div class="card"><div class="fig"></div><h3>제품 단독</h3>
        <p>흰 배경과 그림자만으로 형태를 보여줍니다. 쇼핑몰 상세에 바로 씁니다.</p></div>
      <div class="card"><div class="fig"></div><h3>연출 컷</h3>
        <p>쓰이는 장면을 함께 담습니다. 광고와 SNS에서 반응이 다릅니다.</p></div>
      <div class="card"><div class="fig"></div><h3>브랜드 무드</h3>
        <p>색과 소재를 모아 브랜드의 결을 만듭니다. 첫 화면에 쓰기 좋습니다.</p></div>
    </div>
  </div></section>

  <section id="price"><div class="wrap">
    <h2>가격</h2>
    <div class="price">
      <div class="n">38만원</div>
      <p style="color:var(--ink2);font-size:.92rem;margin-top:4px">하루 촬영 · 보정본 40컷</p>
      <ul>
        <li>제품 10점까지 (초과 시 점당 2만원)</li>
        <li>스타일링 소품 · 배경 포함</li>
        <li>쇼핑몰 규격으로 잘라 전달</li>
        <li>재보정 1회 무료</li>
      </ul>
      <a class="cta" href="#" style="margin-top:24px">예약 문의하기</a>
    </div>
  </div></section>

  <div class="foot"><div class="wrap">하루빛 스튜디오 · 서울 성동구 성수이로 12 · 010-0000-0000</div></div>
</body>
</html>`,
  },
  {
    key: 'about',
    match: /소개|회사|팀|about|우리|스토리|연혁|채용/,
    title: '우리가 일하는 방식 — 스튜디오 온',
    label: '소개 페이지',
    html: `<!DOCTYPE html>
<html lang="ko">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>우리가 일하는 방식 — 스튜디오 온</title>
<style>
${BASE}
:root{--ink:#14161a;--ink2:#4b5260;--line:#e7e9ee;--accent:#1f5f52;--bg:#f7f8f7}
body{background:var(--bg);color:var(--ink)}
.top{padding:96px 0 40px}
h1{font-size:clamp(2rem,1.3rem+2.4vw,2.9rem);font-weight:800;letter-spacing:-.035em;
  line-height:1.16;max-width:22ch}
.lede{font-size:1.05rem;color:var(--ink2);max-width:56ch;margin-top:20px}
section{padding:56px 0}
h2{font-size:1.35rem;font-weight:750;letter-spacing:-.02em;margin-bottom:20px}
.rules{display:grid;gap:0}
.rule{display:grid;grid-template-columns:56px 1fr;gap:0 22px;padding:24px 0;border-top:1px solid var(--line)}
.rule b{font-size:1.5rem;font-weight:800;color:var(--accent);font-variant-numeric:tabular-nums;letter-spacing:-.02em}
.rule h3{font-size:1.05rem;font-weight:700;margin-bottom:6px}
.rule p{color:var(--ink2);font-size:.95rem}
.people{display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:20px}
.person{background:#fff;border:1px solid var(--line);border-radius:16px;padding:22px}
.avatar{width:52px;height:52px;border-radius:999px;margin-bottom:14px;
  background:linear-gradient(140deg,#cfe0da,#e4e7ea)}
.person h3{font-size:1rem;font-weight:700}
.person span{font-size:.85rem;color:var(--ink2)}
.quote{background:#fff;border:1px solid var(--line);border-left:3px solid var(--accent);
  border-radius:0 16px 16px 0;padding:28px 30px;font-size:1.08rem;color:var(--ink)}
.foot{padding:48px 0;border-top:1px solid var(--line);font-size:.85rem;color:var(--ink2)}
@media(max-width:620px){.top{padding:64px 0 32px}.rule{grid-template-columns:1fr;gap:6px}}
</style>
</head>
<body>
  <div class="top"><div class="wrap">
    <h1>작게 시작해서 오래 가는 것을 만듭니다</h1>
    <p class="lede">스튜디오 온은 네 명이 일하는 작은 팀입니다.
      한 번에 크게 만들기보다, 쓸 수 있는 것을 먼저 내놓고 계속 고치는 방식을 씁니다.</p>
  </div></div>

  <section><div class="wrap">
    <h2>우리가 지키는 것</h2>
    <div class="rules">
      <div class="rule"><b>01</b><div><h3>먼저 띄운다</h3>
        <p>완성한 뒤에 내놓으려 하면 대개 완성되지 않습니다. 빈 화면이라도 주소가 생기면 그때부터 고쳐집니다.</p></div></div>
      <div class="rule"><b>02</b><div><h3>쓰는 사람에게 물어본다</h3>
        <p>회의실에서 정한 것은 대체로 틀립니다. 실제로 쓰는 사람 옆에 앉아 보는 편이 빠릅니다.</p></div></div>
      <div class="rule"><b>03</b><div><h3>넘겨줄 수 있게 만든다</h3>
        <p>우리가 없어도 돌아가야 좋은 결과물입니다. 문서와 구조를 함께 남깁니다.</p></div></div>
    </div>
  </div></section>

  <section><div class="wrap">
    <div class="quote">"빨리 만들어 주셔서 좋았지만, 그보다 <strong>왜 이렇게 만들었는지</strong>를
      알려주신 게 남았습니다." — 서점 문장</div>
  </div></section>

  <section><div class="wrap">
    <h2>일하는 사람들</h2>
    <div class="people">
      <div class="person"><div class="avatar"></div><h3>김서연</h3><span>브랜드 · 제품 디자인</span></div>
      <div class="person"><div class="avatar"></div><h3>박준호</h3><span>개발 · 인프라</span></div>
      <div class="person"><div class="avatar"></div><h3>이하늘</h3><span>기획 · 콘텐츠</span></div>
      <div class="person"><div class="avatar"></div><h3>최민석</h3><span>운영 · 고객 응대</span></div>
    </div>
  </div></section>

  <div class="foot"><div class="wrap">스튜디오 온 · hello@studioon.example.com</div></div>
</body>
</html>`,
  },
  {
    key: 'card',
    match: /명함|프로필|링크|연락|포트폴리오|이력|1인/,
    title: '이하늘 · 콘텐츠 기획',
    label: '명함 페이지',
    html: `<!DOCTYPE html>
<html lang="ko">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>이하늘 · 콘텐츠 기획</title>
<style>
${BASE}
:root{--ink:#f4f5f7;--ink2:#a2a9b8;--line:#2a2f3a;--accent:#7fd6b5;--bg:#14161b}
body{background:var(--bg);color:var(--ink);min-height:100vh;display:grid;place-items:center;padding:32px 20px}
.card{width:100%;max-width:420px}
.badge{width:64px;height:64px;border-radius:20px;display:grid;place-items:center;
  background:linear-gradient(140deg,var(--accent),#4f9c86);color:#0e1116;
  font-weight:800;font-size:1.4rem;letter-spacing:-.02em}
h1{font-size:1.7rem;font-weight:800;letter-spacing:-.03em;margin:22px 0 4px}
.role{color:var(--accent);font-size:.92rem;font-weight:650}
.bio{color:var(--ink2);font-size:.95rem;margin-top:16px}
.links{margin-top:28px;display:grid;gap:8px}
.link{display:flex;align-items:center;justify-content:space-between;min-height:54px;
  padding:0 20px;border:1px solid var(--line);border-radius:14px;color:var(--ink);
  font-size:.95rem;font-weight:600;background:#191c23}
.link span{color:var(--ink2);font-size:.85rem;font-weight:500}
.meta{margin-top:28px;padding-top:20px;border-top:1px solid var(--line);
  color:var(--ink2);font-size:.82rem;display:grid;gap:6px}
</style>
</head>
<body>
  <div class="card">
    <div class="badge">이하</div>
    <h1>이하늘</h1>
    <p class="role">콘텐츠 기획 · 뉴스레터</p>
    <p class="bio">읽히는 글의 구조를 만듭니다.
      브랜드가 하고 싶은 말과 사람들이 듣고 싶은 말 사이를 좁히는 일을 합니다.</p>
    <div class="links">
      <a class="link" href="#">지금까지 만든 것 <span>포트폴리오</span></a>
      <a class="link" href="#">매주 목요일 뉴스레터 <span>구독 3,200명</span></a>
      <a class="link" href="#">글 모음 <span>브런치</span></a>
      <a class="link" href="#">함께 일하기 <span>문의</span></a>
    </div>
    <div class="meta">
      <div>haneul@example.com</div>
      <div>서울 · 원격 협업 가능</div>
    </div>
  </div>
</body>
</html>`,
  },
];

/** 프롬프트에서 가장 가까운 예시를 고른다 */
function pick(prompt) {
  const p = String(prompt || '');
  return SAMPLES.find((s) => s.match.test(p)) || SAMPLES[0];
}

module.exports = { SAMPLES, pick };
