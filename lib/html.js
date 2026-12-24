/** 앱 화면의 뼈대. 모양은 public/app.css 에 있고, 고른 색만 여기서 넣는다. 시안의 모양은 lib/render.js 가 따로 그린다 */
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { db } = require('./store');

const PALETTES = {
  coal: { name: '먹', accent: '#1f2528' },
  ink: { name: '잉크 남색', accent: '#25478f' },
  pine: { name: '솔잎', accent: '#1d6048' },
  sea: { name: '바다', accent: '#0c5f73' },
  rust: { name: '벽돌', accent: '#9c3a1c' },
};
const esc = (s) =>
  String(s ?? '').replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
  );
const nl2br = (s) => esc(s).replace(/\r?\n/g, '<br>');

/* 파일이 바뀌면 주소도 바뀌게 해서 옛 화면이 남지 않게 한다 */
const PUBLIC = path.join(__dirname, '..', 'public');
const VER = crypto
  .createHash('sha1')
  .update(
    ['app.css', 'common.js', 'make.js', 'edit.js', 'frame.js']
      .map((f) => {
        try {
          return fs.readFileSync(path.join(PUBLIC, f));
        } catch {
          return '';
        }
      })
      .join(''),
  )
  .digest('hex')
  .slice(0, 8);
const asset = (name) => `/${name}?v=${VER}`;

const FONT =
  'https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css';
const claimed = () => Boolean(db().settings.admin_pw_hash);

/** HTML 한 장. js 에 넣은 파일만 불러온다. 인라인 스크립트는 쓰지 않는다 */
function layout(title, body, { css = '', cls = '', js = [], head = '' } = {}) {
  const p = PALETTES[db().site.palette] || PALETTES.coal;
  const icon = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect width="32" height="32" rx="6" fill="${p.accent}"/><path d="M7 8h18v6H7zM7 18h8v6H7zM19 18h6v6h-6z" fill="#fff"/></svg>`;
  return `<!DOCTYPE html>
<html lang="ko"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title><link rel="icon" href="data:image/svg+xml,${encodeURIComponent(icon)}">
<link rel="preconnect" href="https://cdn.jsdelivr.net" crossorigin><link rel="stylesheet" href="${FONT}">${head}
<link rel="stylesheet" href="${asset('app.css')}"><style>:root{--accent:${p.accent}}${css}</style></head>
<body class="${cls}">${body}${['common.js', ...js].map((f) => `<script src="${asset(f)}" defer></script>`).join('')}</body></html>`;
}

const ICONS = {
  inbox: '<path d="M4 13.5 6.5 5h11L20 13.5V19H4zM4 13.5h4.5l1.2 2.5h4.6l1.2-2.5H20"/>',
  draft: '<path d="M4 4.5h16v15H4zM4 9h16M9.5 9v10.5"/>',
  cog: '<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>',
  menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
  undo: '<path d="M9 6 4.5 10.5 9 15M5 10.5h8.5a5 5 0 0 1 0 10H11"/>',
  redo: '<path d="m15 6 4.5 4.5L15 15M19 10.5h-8.5a5 5 0 0 0 0 10H13"/>',
  pc: '<path d="M3.5 5h17v11h-17zM9 20h6M12 16v4"/>',
  phone: '<path d="M7.5 3h9v18h-9zM11 18h2"/>',
  up: '<path d="m6 14.5 6-6 6 6"/>',
  down: '<path d="m6 9.5 6 6 6-6"/>',
  left: '<path d="m14.5 6-6 6 6 6"/>',
  close: '<path d="M6 6l12 12M18 6 6 18"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  site: '<path d="M4 5h16v14H4zM4 9h16"/>',
};
const icon = (n) => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">${ICONS[n]}</svg>`;

/** 연락처를 누를 수 있게 만든다. 전화번호, 메일, 주소가 아니면 글로만 둔다 */
function contactLink(text) {
  const v = String(text || '').trim();
  if (!v) return '';
  if (/^https?:\/\/[^\s"'<>]+$/i.test(v))
    return `<a href="${esc(v)}" target="_blank" rel="noopener noreferrer">${esc(v.replace(/^https?:\/\//i, '').replace(/\/$/, ''))}</a>`;
  if (/^[^\s@"'<>]+@[^\s@"'<>]+\.[a-z]{2,}$/i.test(v)) return `<a href="mailto:${esc(v)}">${esc(v)}</a>`;
  if (/^[0-9+][0-9 ()-]{6,20}$/.test(v)) return `<a href="tel:${esc(v.replace(/[^0-9+]/g, ''))}">${esc(v)}</a>`;
  return esc(v);
}

/** 관리자를 정하기 전에만 보이는 띠 */
const demoBar = (where = 'site') =>
  claimed()
    ? ''
    : `<div class="demo" role="note">
      <p><b>예시로 채운 화면입니다.</b> ${where === 'admin' ? '여기서 바꾼 것은 저장되지 않습니다.' : '시안은 끝까지 만들어 보실 수 있습니다.'}</p><span>${where === 'admin' ? '<a href="/">시안 만드는 화면 보기</a>' : `<a href="/admin">${esc(db().site.box)} 보기</a>`}<a class="btn" href="/start">내 것으로 시작하기</a></span></div>`;

/** 고객이 보는 화면의 틀 */
function site(title, body, { js = [], cls = '', head = '', foot = true, css = '' } = {}) {
  const s = db().site;
  return layout(
    `${title}, ${s.name}`,
    `<a class="skip" href="#main">본문으로 건너뛰기</a>${demoBar()}
<header class="top"><a class="org" href="/">${esc(s.name)}</a><span class="svc">${esc(s.service)}</span><span class="ask">${s.contact ? `문의 ${contactLink(s.contact)}` : ''}</span></header>
<main id="main">${body}</main>
${foot ? `<footer class="site-foot"><span>${esc(s.name)}</span><a href="/privacy">개인정보 처리방침</a><a href="/admin">관리자</a></footer>` : ''}`,
    { js, cls: `site ${cls}`, head, css },
  );
}

const MENU = [
  ['/admin', '의뢰함', 'inbox'],
  ['/admin/drafts', '시안', 'draft'],
  ['/admin/settings', '설정', 'cog'],
];
const SETTINGS = [
  ['/admin/settings', '회사와 화면'],
  ['/admin/trades', '업종'],
  ['/admin/questions', '묻는 것'],
  ['/admin/privacy', '개인정보'],
  ['/admin/ai', 'AI 연결'],
  ['/admin/data', '백업과 비밀번호'],
];
/** 관리 화면의 틀. 설정에 속한 화면이면 위에 탭을 함께 보인다 */
function shell(title, body, { active = '/admin', js = [], wide = false, call = null } = {}) {
  const d = db();
  const waiting = call ?? d.orders.filter((o) => o.need && !o.vid).length; /* 연락할 것의 수 */
  const labels = { '/admin': d.site.box };
  return layout(
    `${title}, ${d.site.name}`,
    `<a class="skip" href="#main">본문으로 건너뛰기</a>
<div class="app">
<header class="bar"><button class="ibtn" id="menu" type="button" aria-label="목록 열기" aria-expanded="false">${icon('menu')}</button><b>${esc(d.site.name)}</b></header>
<aside class="side" id="side"><a class="org" href="/admin">${esc(d.site.name)}</a>
<nav aria-label="관리 메뉴">${MENU.map(([href, label, ic]) => `<a class="s-l" href="${href}"${active === href ? ' aria-current="page"' : ''}>${icon(ic)}<span>${esc(labels[href] || label)}</span>${href === '/admin' && waiting ? `<em>${waiting}</em>` : ''}</a>`).join('')}</nav>
<div class="s-b"><a class="s-l" href="/" target="_blank" rel="noopener">${icon('site')}<span>시안 만드는 화면 열기</span></a>${claimed() ? '<form method="POST" action="/admin/logout"><button class="linkish">로그아웃</button></form>' : ''}</div></aside>
<div class="shade" id="shade"></div><main id="main" tabindex="-1"${claimed() ? '' : ' data-demo'}>${demoBar('admin')}
<div class="page${wide ? ' wide' : ''}">${body}</div></main></div>`,
    { js, cls: 'has-app' },
  );
}
function admin(title, body, active = '/admin/settings') {
  return shell(
    title,
    `<h1>설정</h1>
      <nav class="tabs" aria-label="설정">${SETTINGS.map(([h, l]) => `<a href="${h}"${h === active ? ' aria-current="page"' : ''}>${esc(h === '/admin/trades' ? db().site.sort : l)}</a>`).join('')}</nav>
      <div class="stack">${body}</div>`,
    { active: '/admin/settings' },
  );
}

const say = (msg, err) =>
  `${msg ? `<div class="note note-ok" role="status">${esc(msg)}</div>` : ''}${err ? `<div class="note note-stop" role="alert">${esc(err)}</div>` : ''}`;
const empty = (t, m) => `<div class="empty"><b>${esc(t)}</b><p>${esc(m)}</p></div>`;
/** 시안을 줄여서 보여 주는 틀. 코드가 돌지 않게 sandbox 를 건다 */
const frame = (src, label, { width = 1280, cls = '', live = false } = {}) =>
  `<div class="fit ${cls}" data-fit="${width}"><iframe src="${esc(src)}" title="${esc(label)}" sandbox="" loading="lazy"${live ? '' : ' tabindex="-1" aria-hidden="true"'}></iframe></div>`;
/** 화면의 스크립트가 읽을 값. 실행되는 코드가 아니라 글자로만 넣는다 */
const json = (id, o) => `<div id="${id}" hidden data-json="${esc(JSON.stringify(o))}"></div>`;
/** 배치의 작은 그림. lib/sections.js 의 wire 를 SVG 로 그린다 */
const wire = (text) =>
  `<svg class="wire" viewBox="0 0 48 32" aria-hidden="true">${text
    .split(' ')
    .map((x) => {
      const [, k, v] = /^([a-z])(.+)$/.exec(x);
      const [l, t, w, h] = v.split(',');
      return `<rect class="w-${k}" x="${l}" y="${t}" width="${w}" height="${h}"/>`;
    })
    .join('')}</svg>`;

/** 한글 받침에 맞춰 조사를 붙인다. josa('의뢰', '을', '를') 는 '의뢰를' */
function josa(word, withEnd, without) {
  const c = String(word).charCodeAt(String(word).length - 1) - 0xac00;
  return `${word}${c >= 0 && c < 11172 && c % 28 ? withEnd : without}`;
}

/* ── 날짜. 서버의 시간대와 상관없이 한국 시각으로 적는다 ── */
const kst = (iso) => new Date((iso ? Date.parse(iso) : Date.now()) + 9 * 3600000);
const today = () => kst().toISOString().slice(0, 10);
const WEEK = ['일', '월', '화', '수', '목', '금', '토'];
const dateText = (day) => {
  const t = new Date(`${day}T00:00:00Z`);
  return Number.isNaN(t.getTime()) ? '' : `${t.getUTCMonth() + 1}월 ${t.getUTCDate()}일 (${WEEK[t.getUTCDay()]})`;
};
const when = (iso) => {
  const t = kst(iso).toISOString();
  return `${Number(t.slice(5, 7))}월 ${Number(t.slice(8, 10))}일 ${t.slice(11, 16)}`;
};
function ago(iso) {
  const m = Math.floor((Date.now() - Date.parse(iso)) / 60000);
  return m < 1
    ? '방금'
    : m < 60
      ? `${m}분 전`
      : m < 1440
        ? `${Math.floor(m / 60)}시간 전`
        : m < 43200
          ? `${Math.floor(m / 1440)}일 전`
          : when(iso).replace(/ [\d:]+$/, '');
}

module.exports = {
  PALETTES,
  FONT,
  VER,
  esc,
  nl2br,
  layout,
  site,
  shell,
  admin,
  icon,
  say,
  empty,
  frame,
  json,
  wire,
  contactLink,
  claimed,
  today,
  dateText,
  josa,
  when,
  ago,
};
