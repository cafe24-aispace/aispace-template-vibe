/**
 * 미니 빌더 — 카페24 AI SPACE 템플릿
 *
 * 포지셔닝: 제작사·에이전시가 **자기 고객에게** 주는 도구다.
 *   "랜딩 초안을 직접 만들어 보세요" 를 자기 브랜드로 제공한다.
 *   AI SPACE 본체와 경쟁하지 않고 그 위에 얹힌다.
 *
 * 설계 원칙(T0)
 *   · 필수 환경변수 0개. 키가 없으면 준비된 예시로 흐름을 끝까지 체험한다
 *   · 의존성 0개(Node 20 내장 모듈만)
 *   · 최초 기동 시 스스로 시드 — 초안 3개가 이미 들어 있다
 *   · 설정은 환경변수가 아니라 관리자 화면에서 바꾼다
 *
 * 시그니처: 남은 만들기 횟수.
 *   첫 화면(게이지) → 한도에 걸렸을 때 → 관리자 사용량
 *   같은 숫자가 세 화면을 관통한다.
 *
 * 보안 — 이 앱은 AI가 만든 HTML을 저장하고 렌더한다. 방어를 두 겹으로 둔다.
 *   1겹 lib/sanitize.js  저장 시점에 스크립트·외부 자원을 걷어낸다
 *   2겹 이 파일의 serveArtifact()  응답에 CSP sandbox 를 붙인다
 *   정규식 정화기는 단독으로는 뚫린다. 실제 차단선은 2겹이다.
 */
const http = require('node:http');
const crypto = require('node:crypto');
const { db, save, nextId, info } = require('./lib/store');
const { esc, layout, adminLayout, gauge, empty } = require('./lib/html');
const ai = require('./lib/ai');
const generate = require('./lib/generate');
const sanitize = require('./lib/sanitize');

const PORT = process.env.PORT || 3000;
const SECRET = crypto.randomBytes(32).toString('hex');
const MAX_PROJECTS = 200;      /* 저장소가 무한히 커지지 않게 */
const MAX_VERSIONS = 8;

/* ── HTTP 유틸 ─────────────────────────────────────────── */
const html = (res, body, code = 200) => {
  res.writeHead(code, { 'Content-Type': 'text/html; charset=utf-8' }); res.end(body);
};
const json = (res, obj, code = 200) => {
  res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8' }); res.end(JSON.stringify(obj));
};
const redirect = (res, to) => { res.writeHead(302, { Location: to }); res.end(); };

function readBody(req) {
  return new Promise((resolve) => {
    let raw = '';
    req.on('data', (c) => { raw += c; if (raw.length > 2e6) req.destroy(); });
    req.on('end', () => {
      const ct = req.headers['content-type'] || '';
      if (ct.includes('application/json')) { try { return resolve(JSON.parse(raw)); } catch { return resolve({}); } }
      resolve(Object.fromEntries(new URLSearchParams(raw)));
    });
  });
}
const cookies = (req) => Object.fromEntries((req.headers.cookie || '').split(';').map((c) => {
  const i = c.indexOf('='); return i < 0 ? ['', ''] : [c.slice(0, i).trim(), decodeURIComponent(c.slice(i + 1))];
}));
const sign = (v) => crypto.createHmac('sha256', SECRET).update(String(v)).digest('hex').slice(0, 24);
const isAdmin = (req) => { const c = cookies(req); return Boolean(c.sid) && c.sid === 'ok.' + sign('ok'); };

function checkPassword(input) {
  const s = db().settings;
  if (!s.admin_pw_hash) return false;
  const h = crypto.scryptSync(input, s.admin_pw_salt, 32).toString('hex');
  return crypto.timingSafeEqual(Buffer.from(h), Buffer.from(s.admin_pw_hash));
}

/* ── 방문자 식별 ────────────────────────────────────────
   쿠키로 센다. 쿠키는 지울 수 있으니 이것만으로는 한도가 새어 나간다.
   그래서 하루 전체 한도를 함께 둔다 — 그쪽이 크레딧을 실제로 지킨다. */
function visitorOf(req, res) {
  const c = cookies(req);
  if (c.vid && c.vid.includes('.')) {
    const [id, sig] = c.vid.split('.');
    if (sign(id) === sig) return id;
  }
  const id = crypto.randomBytes(8).toString('base64url');
  const prev = res.getHeader('Set-Cookie');
  const cookie = `vid=${id}.${sign(id)}; HttpOnly; SameSite=Lax; Path=/; Max-Age=7776000`;
  res.setHeader('Set-Cookie', prev ? [].concat(prev, cookie) : cookie);
  return id;
}

const today = () => new Date().toISOString().slice(0, 10);

/** 지금 만들 수 있나 */
function quota(vid) {
  const d = db(); const s = d.settings;
  const perVisitor = Math.max(0, Number(s.limit_per_visitor) || 0);
  const perDay = Math.max(0, Number(s.limit_daily_total) || 0);
  const used = (d.visitors || {})[vid] || 0;
  const usedToday = (d.usage || {})[today()] || 0;
  const left = perVisitor ? Math.max(0, perVisitor - used) : Infinity;
  const dayLeft = perDay ? Math.max(0, perDay - usedToday) : Infinity;
  return {
    perVisitor, perDay, used, usedToday,
    left, dayLeft,
    allowed: left > 0 && dayLeft > 0,
    reason: left <= 0 ? 'visitor' : dayLeft <= 0 ? 'daily' : null,
  };
}
function consume(vid) {
  const d = db();
  d.visitors = d.visitors || {}; d.usage = d.usage || {};
  d.visitors[vid] = (d.visitors[vid] || 0) + 1;
  d.usage[today()] = (d.usage[today()] || 0) + 1;
  /* 오래된 날짜는 버린다 — 저장소가 계속 커지지 않게 */
  const keep = Object.keys(d.usage).sort().slice(-60);
  d.usage = Object.fromEntries(keep.map((k) => [k, d.usage[k]]));
}

/* ── 화면 공통 ─────────────────────────────────────────── */
const NAV = [['/admin', '초안'], ['/admin/usage', '사용량'], ['/admin/brand', '브랜드'],
  ['/admin/limits', '한도'], ['/admin/ai', 'AI 설정']];
const adminPage = (t, b, a) => adminLayout(t, b, a, { nav: NAV, brand: db().settings.biz_name || '빌더', css: CSS });

/** 방문자용 스타일. 강조색만 설정에서 바꾼다 — 나머지는 고정이다. */
const skin = (s) => (s.brand_accent && /^#[0-9a-f]{3,8}$/i.test(s.brand_accent)
  ? `:root{--accent:${s.brand_accent}}` : '');

const CSS = `
/* SKIN main.section>.wrap 2열 그리드가 bench 페이지에 침투하지 않도록 차단 (specificity 0,0,2,2) */
main.section.section-bench>.wrap{display:block}
/* 시그니처 — 남은 횟수. 방문자가 가장 먼저 보는 숫자. */
.quota{display:flex;align-items:baseline;gap:var(--s2);padding:var(--s2) var(--s4);
  border-radius:var(--r-lg);background:var(--panel);border:1px solid var(--edge);
  font-size:var(--fs-sm);font-weight:var(--fw-semib);color:var(--accent)}
.quota b{font-size:var(--text-body-lg);font-weight:var(--w-bold);font-variant-numeric:tabular-nums}

.ask{background:var(--paper);border:1px solid var(--line);border-radius:var(--r-lg);
  padding:var(--s6);box-shadow:var(--shadow)}
.ask textarea{min-height:104px;font-size:var(--text-body);line-height:1.6}
.chips{display:flex;gap:var(--s2);flex-wrap:wrap;margin-top:var(--s3)}
.chip{display:inline-flex;align-items:center;min-height:38px;padding:0 var(--s4);
  border:1px solid var(--line);border-radius:var(--r-pill);background:var(--paper);
  font:inherit;font-size:var(--fs-sm);color:var(--ink-2);cursor:pointer}
.chip:hover{border-color:var(--edge);background:var(--wash);color:var(--accent)}

/* 초안 목록 */
.drafts{display:grid;grid-template-columns:repeat(auto-fill,minmax(260px,1fr));gap:var(--s5)}
.draft{display:block;background:var(--paper);border:1px solid var(--line);border-radius:var(--r);
  overflow:hidden;transition:border-color var(--duration-instant) var(--easing-in-out)}
.draft:hover{text-decoration:none;border-color:var(--edge)}
.draft-fig{aspect-ratio:16/10;background:var(--line-2);position:relative;overflow:hidden}
.draft-fig iframe{position:absolute;inset:0;width:200%;height:200%;border:0;
  transform:scale(.5);transform-origin:0 0;pointer-events:none}
.draft-info{padding:var(--s4) var(--s5) var(--s5)}
.draft-info h3{font-size:var(--fs-h3);font-weight:var(--fw-bold);color:var(--ink);margin-bottom:0}
.draft-meta{font-size:var(--fs-xs);color:var(--ink-3)}

/* 미리보기 — 액자처럼. 이 안이 생성물이라는 게 눈에 보여야 한다. */
.stage{background:var(--paper);border:1px solid var(--line);border-radius:var(--r-lg);overflow:hidden}
.stage-bar{display:flex;align-items:center;gap:var(--s3);padding:var(--s3) var(--s4);
  border-bottom:1px solid var(--line);background:var(--line-2);flex-wrap:wrap}
.dots{display:flex;gap:var(--s2)}
.dots i{width:9px;height:9px;border-radius:var(--r-pill);background:var(--line);display:block}
.stage-url{flex:1;min-width:120px;font-size:var(--fs-xs);color:var(--ink-3);
  background:var(--paper);border:1px solid var(--line);border-radius:var(--r-pill);padding:var(--s1) var(--s3);
  white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.stage-frame{width:100%;height:min(72vh,760px);border:0;display:block;background:var(--paper)}
.stage-frame.narrow{max-width:390px;margin:0 auto;border-left:1px solid var(--line);border-right:1px solid var(--line)}

.code{font-family:var(--mono);font-size:var(--fs-xs);
  line-height:1.7;background:var(--ink);color:var(--code-fg);border-radius:var(--r);padding:var(--s5);
  overflow:auto;max-height:520px;white-space:pre;tab-size:2}

/* 프롬프트 ↔ 미리보기 2분할 — 작업대 */
.bench-grid{display:grid;grid-template-columns:minmax(280px,360px) minmax(0,1fr);
  gap:var(--s5);align-items:start}
@media(max-width:920px){.bench-grid{grid-template-columns:1fr}.bench-main{order:-1}}
.bench-side .card+.card{margin-top:var(--s5)}

.vers{display:grid;gap:var(--s2)}
.ver{display:flex;align-items:center;gap:var(--s3);padding:var(--s3) var(--s4);
  border:1px solid var(--line);border-radius:var(--r);background:var(--paper);flex-wrap:wrap}
.ver.now{border-color:var(--edge);background:var(--wash)}
.ver-n{font-weight:var(--w-bold);font-variant-numeric:tabular-nums;min-width:26px}
.ver-p{flex:1;min-width:140px;font-size:var(--fs-sm);color:var(--ink-2)}
.ver-t{font-size:var(--fs-xs);color:var(--ink-3)}

/* 공개 레이아웃 프레임 */
.pub{min-height:100vh;display:flex;flex-direction:column}
body.pub .topbar{padding:var(--spacing-24) 0;border-bottom:1px solid var(--line);background:var(--bg)}
.skip{position:absolute;left:var(--s4);top:-60px;z-index:60;background:var(--paper);
  color:var(--ink);padding:0 var(--s4);border-radius:var(--r);font-size:var(--fs-sm);
  min-height:var(--touch-target-min);display:inline-flex;align-items:center}
.skip:focus{top:var(--s4);text-decoration:none}
.sitefoot{margin-top:auto;padding:var(--s6) 0 var(--s8);color:var(--ink-3);font-size:var(--fs-xs)}
.to-top{display:inline-block;margin-top:var(--spacing-8);font-size:var(--text-caption);
  color:var(--ink-3);font-weight:var(--w-bold)}
.to-top:hover{color:var(--ink);text-decoration:underline}

/* 글로우 링크 */
.ghostlink{display:inline-flex;align-items:center;gap:var(--s2);min-height:44px;
  padding:0 var(--s2);color:var(--ink-on-blue);font-size:var(--fs-sm);font-weight:var(--w-medium);letter-spacing:-.024em;background:none;border:0}
.ghostlink:hover{text-decoration:underline}

/* AI 상태 */
.statusline{margin-top:var(--s2);font-size:var(--fs-xs);color:var(--ink-3);letter-spacing:-.02em;display:block}
.statusline:empty{margin-top:0}

`;

/* ── 생성물 서빙 — 2겹 방어의 실제 차단선 ─────────────────
   CSP 의 sandbox 는 이 응답을 고유한 격리 출처로 취급한다. 스크립트가 남아
   있어도 실행되지 않고, 우리 쿠키에도 접근할 수 없다. default-src 'none' 으로
   외부 요청도 전부 막는다. iframe 안에서든 새 창에서든 같이 적용된다. */
function serveArtifact(res, htmlBody) {
  res.writeHead(200, {
    'Content-Type': 'text/html; charset=utf-8',
    'Content-Security-Policy': [
      'sandbox',
      "default-src 'none'",
      "style-src 'unsafe-inline'",
      "img-src data:",
      "font-src data:",
      "base-uri 'none'",
      "form-action 'none'",
      "frame-ancestors 'self'",
    ].join('; '),
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'no-referrer',
    'X-Robots-Tag': 'noindex, nofollow',
    'Cache-Control': 'no-store',
  });
  res.end(htmlBody);
}

/* ── 공개 화면: 첫 화면 ─────────────────────────────────── */
const EXAMPLES = [
  '동네 빵집 랜딩 페이지. 매일 아침 6시에 굽는다는 걸 강조하고 싶어.',
  '요가 스튜디오 첫 수업 신청 페이지',
  '2인 디자인 스튜디오 소개 페이지',
  '프리랜서 명함 페이지. 링크 네 개랑 연락처.',
];

function pageHome(req, res, msg, err) {
  const d = db(); const s = d.settings;
  const vid = visitorOf(req, res);
  const q = quota(vid);
  const mine = (d.projects || []).filter((p) => p.vid === vid || p.sample)
    .sort((a, b) => String(b.updatedAt).localeCompare(String(a.updatedAt))).slice(0, 6);

  return layout(`${s.service_name || '초안 만들기'} · ${s.biz_name || ''}`, `
<nav class="topbar" aria-label="주요"><div class="wrap">
  <p class="eyebrow">${esc(s.biz_name || '')}</p>
  <a class="ghostlink" href="#examples">예시 보기 →</a>
</div></nav>
<main id="main" class="section"><div class="wrap">
  <div class="hero-copy">
    <h1 class="vh-t rise">${esc(s.headline || '한 줄만 적으면 초안이 나옵니다')}</h1>
    <p class="lede vh-s rise" style="--i:1">${esc(s.sub || '')}</p>
    ${q.perVisitor ? `<p class="quota rise" style="--i:2">남은 만들기 <b>${q.left === Infinity ? '∞' : q.left}</b>회<svg class="pin" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M12 21s7-5.5 7-11a7 7 0 1 0-14 0c0 5.5 7 11 7 11Z"/><circle cx="12" cy="10" r="2.5"/></svg></p>` : ''}
  </div>
  ${msg ? `<div class="note note-ok" style="margin-top:var(--s5)">${esc(msg)}</div>` : ''}
  ${err ? `<div class="note note-stop" style="margin-top:var(--s5)">${esc(err)}</div>` : ''}
  <div class="ask rise" style="--i:3;margin-top:var(--s6)">
    ${q.allowed ? `<form method="POST" action="/build" id="f">
      <div class="field"><label for="q">무엇을 만들까요?</label>
        <textarea id="q" name="prompt" required maxlength="600" rows="3"
          placeholder="예: 동네 빵집 랜딩 페이지. 매일 아침 6시에 굽는다는 걸 강조하고 싶어."></textarea></div>
      <div class="chips">${EXAMPLES.map((x) =>
    `<button class="chip" type="button" aria-pressed="false" data-q="${esc(x)}">${esc(x.length > 24 ? x.slice(0, 24) + '…' : x)}</button>`).join('')}</div>
      <div class="row" style="margin-top:var(--s5)">
        <button class="btn btn-primary" type="submit" id="go">초안 만들기</button>
        <span class="hint">40초에서 1분쯤 걸립니다. 창을 닫지 말고 기다려 주세요.</span>
      </div>
      <p class="statusline" role="status" aria-live="polite" id="status"></p>
    </form>` : `<div class="note note-warn" style="margin:0">
      <strong>${q.reason === 'daily' ? '오늘 만들 수 있는 횟수를 다 썼습니다.' : esc(s.limit_msg || '체험 횟수를 다 썼습니다.')}</strong>
      ${q.reason === 'daily' ? ' 내일 다시 시도해 주세요.' : ''}
      ${s.contact ? `<br>문의: <a href="mailto:${esc(s.contact)}">${esc(s.contact)}</a>` : ''}
    </div>`}
  </div>
</div></main>
${mine.length ? `<section class="section" id="examples"><div class="wrap">
  <h2 class="card-title">${(d.projects || []).some((p) => p.vid === vid) ? '내가 만든 것' : '이런 걸 만들 수 있습니다'}</h2>
  <div class="drafts">${mine.map((p) => {
    const v = p.versions[p.versions.length - 1];
    return `<a class="draft" href="/p/${p.id}">
      <div class="draft-fig"><iframe src="/view/${p.id}/${v.v}" title="${esc(p.title)} 미리보기"
        sandbox loading="lazy" tabindex="-1" aria-hidden="true"></iframe></div>
      <div class="draft-info"><h3>${esc(p.title)}</h3>
        <div class="draft-meta">${esc(p.label || '초안')} · 버전 ${p.versions.length}개${p.sample ? ' · 예시' : ''}</div></div>
    </a>`;
  }).join('')}</div>
</div></section>` : ''}
<footer class="sitefoot"><div class="wrap">
  <p class="foot">${esc(s.footer_note || '')}
    ${s.contact ? ` · <a href="mailto:${esc(s.contact)}">${esc(s.contact)}</a>` : ''}</p>
  <a class="to-top" href="#main">맨 위로 ↑</a>
</div></footer>
<script>
/* 예시 칩을 누르면 입력창을 채운다. 없어도 직접 적으면 그대로 동작한다. */
(function(){
  var q=document.getElementById('q'),f=document.getElementById('f'),go=document.getElementById('go'),sl=document.getElementById('status');
  document.querySelectorAll('.chip').forEach(function(c){
    c.addEventListener('click',function(){
      document.querySelectorAll('.chip').forEach(function(o){o.setAttribute('aria-pressed','false');});
      c.setAttribute('aria-pressed','true');
      q.value=c.getAttribute('data-q');q.focus();
    });
  });
  if(f) f.addEventListener('submit',function(){
    go.disabled=true;go.textContent='만들고 있습니다…';
    if(sl) sl.textContent='초안을 만들고 있습니다. 잠시 기다려 주세요.';
  });
})();
</script>`, { css: CSS + skin(s), desc: s.sub || '' });
}

/* ── 공개 화면: 초안 하나 ───────────────────────────────── */
function pageProject(req, res, id, view, msg) {
  const d = db(); const s = d.settings;
  const p = (d.projects || []).find((x) => x.id === Number(id));
  if (!p) {
    return { notFound: true, body: layout('찾을 수 없음', `<main class="section"><div class="wrap" style="max-width:var(--wrap-narrow)">
      <div class="card">${empty('그 초안을 찾을 수 없습니다', '주소를 다시 확인해 주세요.')}
      <div class="row" style="justify-content:center"><a class="btn btn-ghost" href="/">처음으로</a></div></div>
    </div></main>`, { css: CSS + skin(s) }) };
  }
  const vid = visitorOf(req, res);
  const q = quota(vid);
  const wantV = Number(view) || p.versions[p.versions.length - 1].v;
  const cur = p.versions.find((x) => x.v === wantV) || p.versions[p.versions.length - 1];
  const isLatest = cur.v === p.versions[p.versions.length - 1].v;

  return layout(`${p.title} · ${s.biz_name || ''}`, `
<main class="section section-bench"><div class="wrap">
  <div class="row" style="justify-content:space-between;margin-bottom:var(--s4)">
    <a href="/">← ${esc(s.service_name || '처음으로')}</a>
    ${q.perVisitor ? `<span class="quota">남은 만들기 <b>${q.left === Infinity ? '∞' : q.left}</b>회</span>` : ''}
  </div>

  <h1 style="font-size:var(--text-h2);font-weight:var(--w-bold);letter-spacing:var(--tracking-tight);margin-bottom:var(--s2)">${esc(p.title)}</h1>
  <p class="muted" style="font-size:var(--fs-sm);margin:0 0 var(--s5)">
    ${esc(p.prompt)}${cur.model ? ` · ${esc(cur.model)}` : ''}</p>

  ${cur.removed && cur.removed.length ? `<div class="note note-warn" style="margin-bottom:var(--s5)">
    <strong>안전하게 만들려고 일부를 걷어냈습니다.</strong>
    ${esc(cur.removed.join(' · '))}<br>
    <span class="hint">이 도구는 자바스크립트와 외부 자원이 없는 한 장짜리 페이지만 만듭니다.</span></div>` : ''}

  <div class="bench-grid">
  <div class="bench-side">
  ${q.allowed ? `<div class="card">
    <h2 class="card-title">고칠 곳을 말해 주세요</h2>
    <form method="POST" action="/revise/${p.id}">
      <div class="field"><label for="i">어떻게 고칠까요?</label>
        <textarea id="i" name="instruction" required maxlength="400" rows="3"
          placeholder="예: 제목을 더 세게 바꿔줘 / 가격 부분을 없애줘 / 색을 초록으로"></textarea></div>
      <div class="row" style="margin-top:var(--s4)">
        <button class="btn btn-primary" type="submit">고쳐서 새 버전 만들기</button>
      </div>
      <p class="hint" style="margin-top:var(--s3)">이것도 만들기 횟수를 한 번 씁니다.</p>
    </form>
  </div>` : ''}

  ${p.versions.length > 1 ? `<div class="card" style="margin-top:var(--s5)">
    <h2 class="card-title">버전 ${p.versions.length}개</h2>
    <div class="vers">${[...p.versions].reverse().map((v) => `<a class="ver${v.v === cur.v ? ' now' : ''}"
      href="/p/${p.id}?v=${v.v}">
      <span class="ver-thumb" aria-hidden="true"></span>
      <span class="ver-txt"><b>v${v.v}${v.v === cur.v ? ' · 보는 중' : ''}</b>
        <span class="ver-p">${esc((v.prompt || '').slice(0, 42))}</span>
        <span class="ver-t">${esc(String(v.at).slice(5, 16).replace('T', ' '))}</span></span>
    </a>`).join('')}</div>
    <p class="hint" style="margin-top:var(--s3)">누르면 그 버전으로 되돌아가 봅니다 — 지워지는 버전은 없습니다.</p>
    ${!isLatest ? `<p class="hint" style="margin-top:var(--s4)">
      지난 버전을 보고 있습니다. <a href="/p/${p.id}">가장 최근 버전</a>으로 돌아가기.</p>` : ''}
  </div>` : ''}

  <div class="card" style="margin-top:var(--s5)">
    <h2 class="card-title">이 초안, 실제로 만들까요?</h2>
    ${msg ? `<div class="note note-ok" style="margin-bottom:var(--s4)">${esc(msg)}</div>` : ''}
    <p class="hint" style="margin:0 0 var(--s4)">연락처를 남기면 ${esc(s.biz_name || '저희')}가
      완성까지 도와드립니다.</p>
    <form method="POST" action="/p/${p.id}/lead">
      <div class="field"><label for="lc">이메일 또는 연락처</label>
        <input id="lc" name="contact" required maxlength="120" placeholder="hello@example.com"></div>
      <div class="row" style="margin-top:var(--s4)">
        <button class="btn btn-ghost" type="submit">상담 요청 남기기</button>
      </div>
    </form>
  </div>
  </div>

  <div class="bench-main"><div class="stage">
    <div class="stage-bar">
      <span class="dots"><i></i><i></i><i></i></span>
      <span class="stage-url">${esc(p.title)} — 버전 ${cur.v}</span>
      <a class="btn btn-sm btn-ghost" href="/view/${p.id}/${cur.v}" target="_blank" rel="noopener">새 창에서</a>
      <a class="btn btn-sm btn-ghost" href="/download/${p.id}/${cur.v}">HTML 받기</a>
    </div>
    <iframe class="stage-frame" src="/view/${p.id}/${cur.v}" title="${esc(p.title)}"
      sandbox referrerpolicy="no-referrer"></iframe>
    <div class="stage-foot">
      파일 1개 · ${(cur.html.length / 1024).toFixed(1)}KB · JS ${/<script/i.test(cur.html) ? 1 : 0}건 · 외부 요청 0건
      ${cur.removed && cur.removed.length ? '' : ' · <b>정화 결과 이상 없음</b>'}
    </div>
  </div></div>
  </div>

  <div class="card" style="margin-top:var(--s5)">
    <h2 class="card-title">코드</h2>
    <p class="hint" style="margin:0 0 var(--s4)">HTML 한 장입니다. 그대로 올리면 바로 동작합니다.
      자바스크립트도 외부 자원도 없습니다.</p>
    <div class="code">${esc(cur.html)}</div>
    <div class="row" style="margin-top:var(--s4)">
      <a class="btn btn-ghost" href="/download/${p.id}/${cur.v}">HTML 받기</a>
      <a class="btn btn-ghost" href="/export/${p.id}">어디에 올리나요?</a>
    </div>
  </div>

</div></main>
<footer class="sitefoot"><div class="wrap">
  <p class="foot">${esc(s.footer_note || '')}</p>
  <a class="to-top" href="#main">맨 위로 ↑</a>
</div></footer>`, { css: CSS + skin(s) });
}

/* ── 공개 화면: 내보내기 안내 ───────────────────────────── */
function pageExport(id) {
  const d = db(); const s = d.settings;
  const p = (d.projects || []).find((x) => x.id === Number(id));
  if (!p) return { notFound: true, body: layout('찾을 수 없음', `<main class="section"><div class="wrap" style="max-width:var(--wrap-narrow)">
    <div class="card">${empty('그 초안을 찾을 수 없습니다', '주소를 다시 확인해 주세요.')}</div></div></main>`,
  { css: CSS + skin(s) }) };
  const v = p.versions[p.versions.length - 1];

  return layout('어디에 올리나요', `<main class="section section-bench"><div class="wrap" style="max-width:var(--wrap-export)">
    <p><a href="/p/${p.id}">← ${esc(p.title)}</a></p>
    <h1 style="font-size:var(--text-h2);font-weight:var(--w-bold);letter-spacing:var(--tracking-tight);margin:var(--s3) 0 var(--s5)">
      만든 걸 실제로 띄우려면</h1>

    <div class="card">
      <h2 class="card-title">1. 파일 받기</h2>
      <p style="color:var(--ink-2)">HTML 한 장입니다. 이 파일만 있으면 됩니다.</p>
      <div class="row" style="margin-top:var(--s4)">
        <a class="btn btn-primary" href="/download/${p.id}/${v.v}">${esc(p.title)}.html 받기</a>
      </div>
    </div>

    <div class="card" style="margin-top:var(--s5)">
      <h2 class="card-title">2. 주소를 만들기</h2>
      <p style="color:var(--ink-2)">파일 하나를 올려 주소를 만드는 가장 빠른 길은
        <strong>카페24 AI SPACE</strong> 입니다. 받은 HTML 파일을 ZIP 으로 묶어 올리면
        바로 주소가 나옵니다. 파일 이름은 <code>index.html</code> 이어야 합니다.</p>
      <ol style="color:var(--ink-2);padding-left:1.3em;margin:var(--s4) 0 0">
        <li>받은 파일 이름을 <code>index.html</code> 로 바꿉니다</li>
        <li>그 파일 하나만 ZIP 으로 묶습니다</li>
        <li>AI SPACE 콘솔에서 "GitHub 없이 배포" 로 올립니다</li>
      </ol>
      <div class="row" style="margin-top:var(--s5)">
        <a class="btn btn-ghost" href="https://aispace.cafe24.com" target="_blank" rel="noopener">AI SPACE 알아보기</a>
      </div>
    </div>

    ${s.contact ? `<div class="card" style="margin-top:var(--s5)">
      <h2 class="card-title">3. 여기서 더 나아가려면</h2>
      <p style="color:var(--ink-2)">초안은 초안입니다. 실제로 파는 페이지로 만들려면
        글과 사진, 그리고 문의를 받는 장치가 필요합니다. 그건 ${esc(s.biz_name || '우리')}가 합니다.</p>
      <div class="row" style="margin-top:var(--s4)">
        <a class="btn btn-primary" href="mailto:${esc(s.contact)}?subject=${encodeURIComponent(p.title + ' 초안 문의')}">문의하기</a>
      </div>
    </div>` : ''}
  </div></main>
<footer class="sitefoot"><div class="wrap">
  <p class="foot">${esc(s.footer_note || '')}</p>
  <a class="to-top" href="#main">맨 위로 ↑</a>
</div></footer>`, { css: CSS + skin(s) });
}

/* ── 관리자 ─────────────────────────────────────────────── */
function pageAdmin() {
  const d = db();
  const list = [...(d.projects || [])].sort((a, b) => String(b.updatedAt).localeCompare(String(a.updatedAt)));
  const st = info();
  return adminPage('초안', `
  ${!st.persistent ? `<div class="note note-warn"><strong>임시 저장 중입니다.</strong>
     지금 만든 초안은 다시 배포하면 사라질 수 있습니다.</div>` : ''}
  <div class="card">
    <h2 class="card-title">만들어진 초안 <span class="muted num" style="font-weight:var(--fw-normal)">${list.length}</span></h2>
    ${list.length ? `<div class="tablewrap"><table>
      <caption class="sr-only">만들어진 초안</caption>
      <tr><th>제목</th><th>요청</th><th>버전</th><th>만든 사람</th><th>마지막</th><th></th></tr>
      ${list.map((p) => `<tr>
        <td><a class="lead-name" href="/p/${p.id}" target="_blank" rel="noopener">${esc(p.title)}</a>
          ${p.sample ? '<div class="lead-sub">예시</div>' : ''}</td>
        <td>${esc(String(p.prompt || '').slice(0, 44))}</td>
        <td class="num">${p.versions.length}</td>
        <td>${esc(p.sample ? '—' : String(p.vid).slice(0, 6))}</td>
        <td>${esc(String(p.updatedAt).slice(0, 16).replace('T', ' '))}</td>
        <td><form method="POST" action="/admin/delete/${p.id}"
          onsubmit="return confirm('이 초안을 지울까요? 되돌릴 수 없습니다.')">
          <button class="btn btn-sm btn-danger" type="submit">지우기</button></form></td>
      </tr>`).join('')}
    </table></div>` : empty('아직 만들어진 초안이 없습니다', '방문자가 만들면 여기에 쌓입니다.')}
  </div>`, '/admin');
}

function pageUsage() {
  const d = db();
  const usage = d.usage || {};
  const days = Object.keys(usage).sort().slice(-14);
  const max = Math.max(1, ...days.map((k) => usage[k]));
  const s = d.settings;
  const visitors = Object.entries(d.visitors || {}).sort((a, b) => b[1] - a[1]).slice(0, 10);
  const totalToday = usage[today()] || 0;
  const dayCap = Number(s.limit_daily_total) || 0;

  return adminPage('사용량', `
  <div class="kpis">
    <div class="kpi kpi-hot"><div class="kpi-n">${totalToday}${dayCap ? `<span class="muted" style="font-size:var(--text-body)"> /${dayCap}</span>` : ''}</div>
      <div class="kpi-l">오늘 만든 수</div></div>
    <div class="kpi"><div class="kpi-n">${Object.values(usage).reduce((a, b) => a + b, 0)}</div>
      <div class="kpi-l">전체 누적</div></div>
    <div class="kpi"><div class="kpi-n">${Object.keys(d.visitors || {}).length}</div>
      <div class="kpi-l">만들어 본 사람</div></div>
    <div class="kpi"><div class="kpi-n">${(d.projects || []).length}</div>
      <div class="kpi-l">저장된 초안</div></div>
    <div class="kpi"><div class="kpi-n">${Object.keys(d.visitors || {}).length
    ? (Object.values(d.usage || {}).reduce((a, b2) => a + b2, 0) / Object.keys(d.visitors).length).toFixed(1) : '0'}</div>
      <div class="kpi-l">1인당 생성 수</div></div>
  </div>

  <div class="card">
    <h2 class="card-title">최근 14일</h2>
    ${days.length ? days.map((k) => `<div class="bar">
      <span class="bar-k">${esc(k.slice(5))}</span>
      <div class="bar-track"><div class="bar-fill" style="width:${Math.round((usage[k] / max) * 100)}%"></div></div>
      <span class="bar-v">${usage[k]}</span></div>`).join('')
    : empty('아직 기록이 없습니다', '방문자가 초안을 만들면 여기에 쌓입니다.')}
  </div>

  <div class="card">
    <h2 class="card-title">많이 만든 사람</h2>
    <p class="hint" style="margin:0 0 var(--s4)">쿠키로 셉니다. 쿠키를 지우면 다시 셉니다 —
      그래서 하루 전체 한도를 함께 두는 것이 실제 방어선입니다.</p>
    ${visitors.length ? `<div class="tablewrap"><table>
      <caption class="sr-only">많이 만든 사람</caption>
      <tr><th>방문자</th><th>만든 수</th><th>남은 횟수</th></tr>
      ${visitors.map(([v, n]) => `<tr><td>${esc(v.slice(0, 8))}</td><td class="num">${n}</td>
        <td class="num">${Number(s.limit_per_visitor) ? Math.max(0, Number(s.limit_per_visitor) - n) : '∞'}</td></tr>`).join('')}
    </table></div>` : empty('아직 없습니다', '')}
    <form method="POST" action="/admin/reset-visitors" style="margin-top:var(--s5)"
      onsubmit="return confirm('모든 사람의 횟수를 0으로 돌릴까요?')">
      <button class="btn btn-sm btn-ghost" type="submit">횟수 전부 초기화</button>
      <span class="hint">행사나 시연 전에 씁니다.</span>
    </form>
  </div>

  <div class="card">
    <h2 class="card-title">남긴 연락처 <span class="muted num" style="font-weight:var(--fw-normal)">${(d.leads || []).length}</span></h2>
    <p class="hint" style="margin:0 0 var(--s4)">초안을 보고 "실제로 만들고 싶다"며 연락처를 남긴 사람들입니다.</p>
    ${(d.leads || []).length ? `<div class="tablewrap"><table>
      <caption class="sr-only">남긴 연락처</caption>
      <tr><th>연락처</th><th>본 초안</th><th>시각</th></tr>
      ${[...d.leads].reverse().slice(0, 30).map((l) => `<tr>
        <td class="lead-name">${esc(l.contact)}</td>
        <td><a href="/p/${l.projectId}" target="_blank" rel="noopener">${esc(l.title)}</a></td>
        <td>${esc(String(l.at).slice(0, 16).replace('T', ' '))}</td></tr>`).join('')}
    </table></div>` : empty('아직 없습니다', '초안 화면에 연락처 남기기 칸이 있습니다.')}
  </div>`, '/admin/usage');
}

function pageBrand(msg) {
  const s = db().settings;
  return adminPage('브랜드', `
  ${msg ? `<div class="note note-ok">${esc(msg)}</div>` : ''}
  <form method="POST" action="/admin/brand">
  <div class="card">
    <h2 class="card-title">내 서비스처럼 보이게</h2>
    <p class="hint" style="margin:0 0 var(--s5)">방문자가 보는 화면의 말과 색을 정합니다.
      이 도구가 우리 서비스로 보여야 합니다.</p>
    <div class="grid2">
      <div class="field"><label for="bn">우리 이름</label>
        <input id="bn" name="biz_name" value="${esc(s.biz_name || '')}" required></div>
      <div class="field"><label for="sn">이 도구의 이름</label>
        <input id="sn" name="service_name" value="${esc(s.service_name || '')}" placeholder="랜딩 초안 만들기"></div>
    </div>
    <div class="field"><label for="hl">첫 화면 제목</label>
      <input id="hl" name="headline" value="${esc(s.headline || '')}"></div>
    <div class="field"><label for="sb">그 아래 설명</label>
      <textarea id="sb" name="sub" rows="2">${esc(s.sub || '')}</textarea></div>
    <div class="grid2">
      <div class="field"><label for="ac">강조색</label>
        <input id="ac" name="brand_accent" value="${esc(s.brand_accent || '')}" placeholder="#2f5fe0">
        <p class="hint">이 색 하나만 바뀝니다. 나머지는 고정입니다.</p></div>
      <div class="field"><label for="ct">문의 받을 곳</label>
        <input id="ct" name="contact" value="${esc(s.contact || '')}" placeholder="hello@example.com"></div>
    </div>
    <div class="field"><label for="fn">맨 아래 문구</label>
      <input id="fn" name="footer_note" value="${esc(s.footer_note || '')}"></div>
  </div>

  <div class="card">
    <h2 class="card-title">만들어지는 것에 걸 규칙</h2>
    <p class="hint" style="margin:0 0 var(--s5)">방문자가 무엇을 적든 여기 규칙이 함께 적용됩니다.
      우리 결과물의 결을 지키는 장치입니다.</p>
    <div class="field"><label for="tn">분위기</label>
      <input id="tn" name="brand_tone" value="${esc(s.brand_tone || '')}" placeholder="차분하고 전문적인 / 밝고 캐주얼한 / 미니멀한"></div>
    <div class="field"><label for="br">그 밖의 지침</label>
      <textarea id="br" name="brand_rule" rows="3"
        placeholder="예: 둥근 모서리를 크게 쓴다 / 버튼은 하나만 둔다 / 이모지를 쓰지 않는다">${esc(s.brand_rule || '')}</textarea></div>
  </div>

  <div class="row"><button class="btn btn-primary" type="submit">저장</button></div>
  </form>`, '/admin/brand');
}

function pageLimits(msg) {
  const d = db(); const s = d.settings;
  const per = Number(s.limit_per_visitor) || 0;
  const day = Number(s.limit_daily_total) || 0;
  const usedToday = (d.usage || {})[today()] || 0;
  const visitors = Object.keys(d.visitors || {}).length;
  const totalGen = Object.values(d.usage || {}).reduce((a, b2) => a + b2, 0);
  const avg = visitors ? totalGen / visitors : 0;
  /* 소진 게이지 — 숫자를 바꾸기 전에 지금 얼마나 쓰는지가 먼저 보인다 */
  const meter = (label, used, cap, sub2) => `<div class="limit-meter">
    <div class="lm-t"><span>${label}</span><b class="num">${cap ? used + ' / ' + cap : '무제한'}</b></div>
    ${cap ? `<div class="lm-track"><i style="width:${Math.min(100, Math.round(used / cap * 100))}%"></i></div>` : ''}
    <span class="hint">${sub2}</span>
  </div>`;
  const meters = `<div class="card">
    <h2 class="card-title">지금 얼마나 쓰나</h2>
    ${meter('한 사람당', Number(avg.toFixed(1)), per, `쿠키 기준 · 방문자 평균 ${avg.toFixed(1)}회 사용`)}
    ${meter('하루 전체', usedToday, day, day ? `오늘 ${usedToday}회 · ${Math.round(usedToday / day * 100)}% 소진` : '꺼져 있습니다 — 켜 두는 것을 권합니다')}
  </div>`;
  return adminPage('한도', meters + `
  ${msg ? `<div class="note note-ok">${esc(msg)}</div>` : ''}
  <div class="note note-warn"><strong>한도는 장식이 아닙니다.</strong>
    이 화면은 로그인 없이 누구나 씁니다. 한도를 0(무제한)으로 두면
    한 사람이 크레딧을 다 태울 수 있습니다.</div>
  <form method="POST" action="/admin/limits">
  <div class="card">
    <h2 class="card-title">몇 번까지</h2>
    <div class="grid2">
      <div class="field"><label for="pv">한 사람당</label>
        <input id="pv" name="limit_per_visitor" type="number" min="0" max="100"
          value="${esc(s.limit_per_visitor || '3')}">
        <p class="hint">쿠키로 셉니다. 0이면 무제한.</p></div>
      <div class="field"><label for="dt">하루 전체</label>
        <input id="dt" name="limit_daily_total" type="number" min="0" max="10000"
          value="${esc(s.limit_daily_total || '50')}">
        <p class="hint">쿠키를 지워도 이건 못 넘습니다. <strong>실제 방어선입니다.</strong> 0이면 무제한.</p></div>
    </div>
    <div class="field"><label for="lm">다 썼을 때 보여줄 말</label>
      <input id="lm" name="limit_msg" value="${esc(s.limit_msg || '')}"></div>
  </div>
  <div class="row"><button class="btn btn-primary" type="submit">저장</button></div>
  </form>`, '/admin/limits');
}

function pageAi(msg, err) {
  const s = db().settings;
  const fromEnv = Boolean(process.env.LLM_API_KEY);
  return adminPage('AI 설정', `
  ${msg ? `<div class="note note-ok">${esc(msg)}</div>` : ''}
  ${err ? `<div class="note note-stop">${esc(err)}</div>` : ''}
  <form method="POST" action="/admin/ai">
  <div class="card">
    <h2 class="card-title">AI 연결</h2>
    <p class="hint" style="margin:0 0 var(--s5)">기본값은 카페24 LLM Router 입니다.
      OpenAI 호환 규격이라 주소를 바꾸면 다른 프로바이더도 그대로 씁니다.
      ${fromEnv ? '<strong>지금은 환경변수 LLM_API_KEY 가 우선 적용됩니다.</strong>' : ''}</p>
    <div class="field"><label for="ak">API 키</label>
      <input id="ak" name="llm_api_key" type="password" autocomplete="off"
        placeholder="${s.llm_api_key || fromEnv ? '설정됨 — 바꿀 때만 입력하세요' : 'sk-cafe24-...'}"></div>
    <div class="grid2">
      <div class="field"><label for="bu">API 주소</label>
        <input id="bu" name="llm_base_url" value="${esc(s.llm_base_url || '')}" placeholder="${esc(ai.DEFAULTS.baseUrl)}"></div>
      <div class="field"><label for="mb">만들 때 쓸 모델</label>
        <input id="mb" name="llm_model_build" value="${esc(s.llm_model_build || '')}" placeholder="${esc(ai.DEFAULTS.model)}">
        <p class="hint">비워 두면 기본 모델을 씁니다. LLM Router 는 접미사를 받습니다 —
          <code>:nitro</code> 는 빠른 경로, <code>:floor</code> 는 싼 경로입니다.
          기본 라우팅은 추론형 모델로 갈 때가 있어 <strong>한 장 만드는 데 40~60초</strong> 걸립니다.
          더 빠르게 하려면 <code>:nitro</code> 를 붙여 보세요.</p></div>
    </div>
    <div class="note note-warn" style="margin-top:var(--s5)">
      <strong>키가 없어도 이 앱은 돕니다.</strong> 준비된 예시 3종으로 흐름을 끝까지 볼 수 있습니다.
      다만 방문자가 적은 대로 만들어 주려면 키가 필요합니다.
    </div>
  </div>
  <div class="row">
    <button class="btn btn-primary" type="submit">저장</button>
    <a class="btn btn-ghost" href="/admin/ai/test">연결 테스트</a>
  </div>
  </form>

  <div class="card">
    <h2 class="card-title">비밀번호 바꾸기</h2>
    <form method="POST" action="/admin/password">
      <div class="grid2">
        <div class="field"><label for="p1">지금 비밀번호</label>
          <input id="p1" name="current" type="password" required autocomplete="current-password"></div>
        <div class="field"><label for="p2">새 비밀번호</label>
          <input id="p2" name="next" type="password" required minlength="8" autocomplete="new-password">
          <p class="hint">8자 이상</p></div>
      </div>
      <div style="margin-top:var(--s5)"><button class="btn btn-primary" type="submit">바꾸기</button></div>
    </form>
  </div>`, '/admin/ai');
}

function pageLogin(err) {
  const s = db().settings;
  const first = s.admin_pw_firstshow;
  return layout('관리자 로그인', `<main class="section section-bench section-form"><div class="wrap" style="max-width:var(--wrap-login)">
    <h1 class="card-title" style="text-align:center;font-size:var(--text-h2);margin-bottom:var(--s6)">관리자 로그인</h1>
    <div class="card">
      ${first ? `<div class="note note-warn" style="margin-bottom:var(--s5)">
        <strong>최초 접속 안내</strong><br>비밀번호 <strong class="num">${esc(first)}</strong><br>
        이 안내는 한 번만 표시됩니다.</div>` : ''}
      ${err ? `<div class="note note-stop" style="margin-bottom:var(--s5)">${esc(err)}</div>` : ''}
      <form method="POST" action="/admin/login">
        <div class="field"><label for="pw">비밀번호</label>
          <input id="pw" name="password" type="password" required autocomplete="current-password" autofocus></div>
        <div style="margin-top:var(--s6)"><button class="btn btn-primary btn-block" type="submit">들어가기</button></div>
      </form>
    </div>
  </div></main>`, { css: CSS + skin(s) });
}

/* ── 저장 도우미 ───────────────────────────────────────── */
function addProject(vid, prompt, out) {
  const d = db();
  d.projects = d.projects || [];
  const p = {
    id: nextId(d.projects), vid,
    title: out.title || prompt.slice(0, 40),
    label: '초안', prompt,
    createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(),
    versions: [{
      v: 1, html: out.html, at: new Date().toISOString(),
      prompt, model: out.model, removed: out.removed || [],
    }],
  };
  d.projects.push(p);
  /* 예시가 아닌 것부터 오래된 순으로 덜어낸다 — 저장소가 무한히 커지지 않게 */
  if (d.projects.length > MAX_PROJECTS) {
    const removable = d.projects.filter((x) => !x.sample)
      .sort((a, b) => String(a.updatedAt).localeCompare(String(b.updatedAt)));
    const cut = new Set(removable.slice(0, d.projects.length - MAX_PROJECTS).map((x) => x.id));
    d.projects = d.projects.filter((x) => !cut.has(x.id));
  }
  return p;
}

function addVersion(p, instruction, out) {
  const v = {
    v: p.versions[p.versions.length - 1].v + 1,
    html: out.html, at: new Date().toISOString(),
    prompt: instruction, model: out.model, removed: out.removed || [],
  };
  p.versions.push(v);
  if (p.versions.length > MAX_VERSIONS) p.versions = p.versions.slice(-MAX_VERSIONS);
  p.updatedAt = v.at;
  if (out.title) p.title = out.title;
  return v;
}

const fileName = (p) => (String(p.title || 'page').replace(/[^0-9A-Za-z가-힣 _-]/g, '').trim() || 'page') + '.html';

/* ── 라우팅 ────────────────────────────────────────────── */
let building = 0;

const server = http.createServer(async (req, res) => {
  const u = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
  const p = u.pathname.replace(/\/+$/, '') || '/';
  const m = req.method === 'HEAD' ? 'GET' : req.method;
  const d = db();

  try {
    if (p === '/health') return json(res, { ok: true, ...info(), projects: (d.projects || []).length });

    /* 생성물 서빙 — 2겹 방어. 여기서 CSP sandbox 가 붙는다. */
    if (p.startsWith('/view/')) {
      const [, , id, v] = p.split('/');
      const pr = (d.projects || []).find((x) => x.id === Number(id));
      const ver = pr && pr.versions.find((x) => x.v === Number(v));
      if (!ver) { res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' }); return res.end('없음'); }
      return serveArtifact(res, ver.html);
    }
    if (p.startsWith('/download/')) {
      const [, , id, v] = p.split('/');
      const pr = (d.projects || []).find((x) => x.id === Number(id));
      const ver = pr && pr.versions.find((x) => x.v === Number(v));
      if (!ver) {
        const r = pageProject(req, res, id);
        return html(res, r && r.notFound ? r.body : r, 404);
      }
      res.writeHead(200, {
        'Content-Type': 'text/html; charset=utf-8',
        'Content-Disposition': `attachment; filename*=UTF-8''${encodeURIComponent(fileName(pr))}`,
        'X-Content-Type-Options': 'nosniff',
      });
      return res.end(ver.html);
    }

    /* 관리자 로그인 */
    if (p === '/admin/login') {
      if (m === 'GET') return html(res, pageLogin());
      const b = await readBody(req);
      if (!checkPassword(String(b.password || ''))) return html(res, pageLogin('비밀번호가 맞지 않습니다.'), 401);
      if (d.settings.admin_pw_firstshow) { d.settings.admin_pw_firstshow = ''; save(); }
      res.writeHead(302, {
        Location: '/admin',
        'Set-Cookie': `sid=ok.${sign('ok')}; HttpOnly; SameSite=Lax; Path=/; Max-Age=43200`,
      });
      return res.end();
    }
    if (p === '/admin/logout') {
      res.writeHead(302, { Location: '/', 'Set-Cookie': 'sid=; Path=/; Max-Age=0' });
      return res.end();
    }

    /* 관리자 화면 */
    if (p.startsWith('/admin')) {
      if (!isAdmin(req)) return redirect(res, '/admin/login');

    /* 데이터 백업 — 재배포로 사라지기 전의 유일한 구제 수단 */
    if (p === '/admin/backup') {
      res.writeHead(200, {
        'Content-Type': 'application/json; charset=utf-8',
        'Content-Disposition': `attachment; filename="backup-vibe-${new Date().toISOString().slice(0, 10)}.json"`,
      });
      return res.end(JSON.stringify(db(), null, 2));
    }
      if (p === '/admin' && m === 'GET') return html(res, pageAdmin());
      if (p === '/admin/usage') return html(res, pageUsage());
      if (p === '/admin/brand' && m === 'GET') return html(res, pageBrand(u.searchParams.get('msg')));
      if (p === '/admin/limits' && m === 'GET') return html(res, pageLimits(u.searchParams.get('msg')));
      if (p === '/admin/ai' && m === 'GET') {
        return html(res, pageAi(u.searchParams.get('msg'), u.searchParams.get('err')));
      }
      if (p === '/admin/ai/test') {
        const t = await ai.testConnection(d.settings);
        return redirect(res, '/admin/ai?' + (t.ok ? 'msg=' : 'err=') + encodeURIComponent(t.message));
      }
      if (p === '/admin/brand' && m === 'POST') {
        const b = await readBody(req);
        for (const k of ['biz_name', 'service_name', 'headline', 'sub', 'brand_accent',
          'contact', 'footer_note', 'brand_tone', 'brand_rule']) {
          if (b[k] !== undefined) d.settings[k] = String(b[k]).trim();
        }
        save(); return redirect(res, '/admin/brand?msg=' + encodeURIComponent('저장했습니다.'));
      }
      if (p === '/admin/limits' && m === 'POST') {
        const b = await readBody(req);
        for (const k of ['limit_per_visitor', 'limit_daily_total', 'limit_msg']) {
          if (b[k] !== undefined) d.settings[k] = String(b[k]).trim();
        }
        save(); return redirect(res, '/admin/limits?msg=' + encodeURIComponent('저장했습니다.'));
      }
      if (p === '/admin/ai' && m === 'POST') {
        const b = await readBody(req);
        for (const k of ['llm_base_url', 'llm_model_build']) {
          if (b[k] !== undefined) d.settings[k] = String(b[k]).trim();
        }
        if (b.llm_api_key) d.settings.llm_api_key = String(b.llm_api_key).trim();
        save(); return redirect(res, '/admin/ai?msg=' + encodeURIComponent('저장했습니다.'));
      }
      if (p === '/admin/password' && m === 'POST') {
        const b = await readBody(req);
        if (!checkPassword(String(b.current || ''))) {
          return redirect(res, '/admin/ai?err=' + encodeURIComponent('지금 비밀번호가 맞지 않습니다.'));
        }
        if (String(b.next || '').length < 8) {
          return redirect(res, '/admin/ai?err=' + encodeURIComponent('새 비밀번호는 8자 이상이어야 합니다.'));
        }
        const { hashPw } = require('./lib/seed');
        const h = hashPw(String(b.next));
        d.settings.admin_pw_salt = h.salt; d.settings.admin_pw_hash = h.hash;
        d.settings.admin_pw_firstshow = ''; save();
        return redirect(res, '/admin/ai?msg=' + encodeURIComponent('비밀번호를 바꿨습니다.'));
      }
      if (p.startsWith('/admin/delete/') && m === 'POST') {
        const id = Number(p.split('/')[3]);
        d.projects = (d.projects || []).filter((x) => x.id !== id); save();
        return redirect(res, '/admin');
      }
      if (p === '/admin/reset-visitors' && m === 'POST') {
        d.visitors = {}; save();
        return redirect(res, '/admin/usage');
      }
      return html(res, adminPage('찾을 수 없음', `<div class="card">${empty('그런 화면은 없습니다', '위 메뉴에서 골라 주세요.')}</div>`, ''), 404);
    }

    /* 공개 화면 */
    if (p === '/' && m === 'GET') {
      return html(res, pageHome(req, res, u.searchParams.get('msg'), u.searchParams.get('err')));
    }
    if (m === 'GET' && p.startsWith('/p/')) {
      const r = pageProject(req, res, p.slice(3), u.searchParams.get('v'), u.searchParams.get('msg'));
      return r && r.notFound ? html(res, r.body, 404) : html(res, r);
    }
    if (p.startsWith('/export/')) {
      const r = pageExport(p.slice(8));
      return r && r.notFound ? html(res, r.body, 404) : html(res, r);
    }

    /* 만들기 */
    if (p === '/build' && m === 'POST') {
      const vid = visitorOf(req, res);
      const q = quota(vid);
      if (!q.allowed) {
        return redirect(res, '/?err=' + encodeURIComponent(
          q.reason === 'daily' ? '오늘 만들 수 있는 횟수를 다 썼습니다. 내일 다시 시도해 주세요.'
            : (d.settings.limit_msg || '체험 횟수를 다 썼습니다.')));
      }
      /* 동시에 몰리면 크레딧과 응답 시간이 함께 무너진다 */
      if (building >= 3) {
        return redirect(res, '/?err=' + encodeURIComponent('지금 만드는 사람이 많습니다. 30초쯤 뒤에 다시 눌러 주세요.'));
      }
      const b = await readBody(req);
      building += 1;
      try {
        const out = await generate.build(String(b.prompt || ''), d.settings);
        if (!out.ok) return redirect(res, '/?err=' + encodeURIComponent(out.error));
        consume(vid);
        const pr = addProject(vid, String(b.prompt || '').trim(), out);
        save();
        return redirect(res, `/p/${pr.id}${out.mocked ? '?v=1' : ''}`);
      } finally { building -= 1; }
    }

    /* 고치기 */
    /* 연락처 남기기 — 이 도구를 두는 이유. 누가 관심 있는지가 남는다. */
    if (/^\/p\/\d+\/lead$/.test(p) && m === 'POST') {
      const pr = (d.projects || []).find((x) => x.id === Number(p.split('/')[2]));
      if (!pr) return redirect(res, '/');
      const b = await readBody(req);
      const contact = String(b.contact || '').trim().slice(0, 120);
      if (contact.length < 4) return redirect(res, `/p/${pr.id}`);
      d.leads = d.leads || [];
      d.leads.push({ id: nextId(d.leads), projectId: pr.id, title: pr.title,
        contact, at: new Date().toISOString(), vid: visitorOf(req, res) });
      if (d.leads.length > 500) d.leads = d.leads.slice(-500);
      save();
      return redirect(res, `/p/${pr.id}?msg=` + encodeURIComponent('남겨 주셔서 감사합니다. 곧 연락드리겠습니다.'));
    }

    if (p.startsWith('/revise/') && m === 'POST') {
      const vid = visitorOf(req, res);
      const pr = (d.projects || []).find((x) => x.id === Number(p.split('/')[2]));
      if (!pr) return redirect(res, '/?err=' + encodeURIComponent('그 초안을 찾을 수 없습니다.'));
      const q = quota(vid);
      if (!q.allowed) {
        return redirect(res, `/p/${pr.id}`);
      }
      if (building >= 3) {
        return redirect(res, `/p/${pr.id}`);
      }
      const b = await readBody(req);
      const instruction = String(b.instruction || '').trim();
      if (!instruction) return redirect(res, `/p/${pr.id}`);
      building += 1;
      try {
        const base = pr.versions[pr.versions.length - 1].html;
        const out = await generate.build(instruction, d.settings, { base, instruction });
        if (!out.ok) return redirect(res, '/?err=' + encodeURIComponent(out.error));
        consume(vid);
        const v = addVersion(pr, instruction, out);
        save();
        return redirect(res, `/p/${pr.id}?v=${v.v}`);
      } finally { building -= 1; }
    }

    return html(res, layout('찾을 수 없음', `<main class="section"><div class="wrap" style="max-width:var(--wrap-narrow)">
      <div class="card">${empty('그런 페이지는 없습니다', '주소를 다시 확인해 주세요.')}
      <div class="row" style="justify-content:center"><a class="btn btn-ghost" href="/">처음으로</a></div></div>
    </div></main>`, { css: CSS + skin(d.settings) }), 404);
  } catch (e) {
    console.error('[vibe] 처리 실패:', e && e.stack ? e.stack : e);
    return html(res, layout('오류', `<main class="section"><div class="wrap" style="max-width:var(--wrap-narrow)">
      <div class="note note-stop"><strong>처리 중 문제가 생겼습니다.</strong> 잠시 뒤 다시 시도해 주세요.</div>
    </div></main>`, { css: CSS }), 500);
  }
});

server.listen(PORT, () => {
  const st = info();
  const s = db().settings;
  console.log(`[vibe] listening on ${PORT}`);
  console.log(`[vibe] storage=${st.mode} dir=${st.dir} boots=${st.boots} persistent=${st.persistent}`);
  if (s.admin_pw_firstshow) {
    console.log(`[vibe] 관리자 초기 비밀번호: ${s.admin_pw_firstshow}  (최초 로그인 후 사라집니다)`);
  }
  if (!ai.isConfigured(ai.resolveConfig(s))) {
    console.log('[vibe] AI 키가 없습니다 — 준비된 예시 3종으로 흐름은 그대로 동작합니다.');
  }
  console.log(`[vibe] 한도: 한 사람 ${s.limit_per_visitor || '무제한'}회 · 하루 전체 ${s.limit_daily_total || '무제한'}회`);
});
