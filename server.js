/**
 * 미니 빌더. 카페24 AI SPACE 템플릿이다. 고객이 홈페이지 시안을 직접 만들어 보고 그대로 의뢰한다.
 *
 *   lib/compose.js   답을 시안 세 가지로 바꾸는 엔진      lib/trades/      업종별 글과 사진
 *   lib/looks.js     색, 글꼴, 생김새                    lib/sections.js  구역과 배치, 값 다듬기
 *   lib/render.js    시안을 HTML 로 그리기(모양은 render-css.js)
 *   lib/drafts.js    시안 만들기, 저장, 의견             lib/orders.js    의뢰의 규칙
 *   lib/pages.js     고객 화면                          lib/admin.js     관리 화면
 *   lib/manage.js    관리 요청 처리                     lib/seed.js      예시와 세 가지 구성
 *   public/          make.js 질문, edit.js 고치기, frame.js 고치기 창 안, common.js 함께 쓰는 동작
 *
 * Node 20 내장 모듈만 쓰고, 반드시 넣어야 하는 환경변수는 없다. 데이터는 /app/user_data 아래 파일 하나에 저장한다.
 */
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { db, save, info } = require('./lib/store');
const tour = require('./lib/tour');
const drafts = require('./lib/drafts');
const orders = require('./lib/orders');
const pages = require('./lib/pages');
const adm = require('./lib/admin');
const manage = require('./lib/manage');
const writer = require('./lib/writer');
const upload = require('./lib/upload');
const { render, page } = require('./lib/render');
const { compose, cleanAnswers } = require('./lib/compose');
const { photosIn } = require('./lib/sections');
const { TRADES } = require('./lib/trades');
const { KINDS } = require('./lib/seed');
const H = require('./lib/html');

const PORT = process.env.PORT || 3000;
const conf = () => db().settings;
if (!conf().secret) {
  conf().secret = crypto.randomBytes(32).toString('hex');
  save();
} /* 다시 켜져도 로그인이 풀리지 않게 저장해 둔다 */

const kindOf = () => KINDS[db().site.kind] || KINDS.studio;

/* ── 개인정보: 의뢰할 때만 이름과 연락처를 받는다 ── */
const privacy = require('./lib/privacy').create({
  admin: (title, body, active) => H.admin(title, body, active),
  forms: [
    {
      id: 'order',
      name: '시안 의뢰',
      where: '시안을 고친 뒤 여는 의뢰 화면',
      consent: true,
      at: 'created_at',
      items: () => [
        { label: '이름', required: true },
        { label: '연락처', required: true },
        ...db().asks.map((f) => ({ label: f.label, required: f.required })),
        { label: '원하는 날' },
        { label: '하고 싶은 말' },
        { label: '시안에 적은 글과 올린 사진', required: true },
      ],
      get purpose() {
        return kindOf().purpose;
      },
      get keep() {
        return kindOf().keep;
      },
      get refuse() {
        return `시안은 만들 수 있지만 ${H.josa(db().site.word, '은', '는')} 할 수 없습니다`;
      },
      rows: () => db().orders.filter((o) => !o.sample),
      drop: orders.drop,
    },
  ],
  ai: {
    on: writer.on,
    model: writer.model,
    router: writer.router,
    visitor: true,
    sends: '고객이 [AI로 다시 쓰기]를 누르면 그 구역의 글과 고객이 적은 설명이',
  },
  facts: [
    '시안과 의뢰는 이 앱이 올라간 AI SPACE 공간의 데이터 파일에 저장합니다. 올린 사진도 같은 곳에 둡니다.',
    '시안을 만들면 만든 시안을 이어서 고칠 수 있게 쿠키 하나(v)를 1년 동안 둡니다. 이 값으로 누구인지 알 수는 없습니다.',
    '한 곳에서 지나치게 많이 만드는 것을 막으려고 접속 주소(IP)로 횟수를 셉니다. 이 횟수는 파일에 적지 않고 앱이 다시 켜지면 사라집니다.',
    '글꼴은 jsDelivr 와 Google Fonts 에서 불러옵니다. 이때 방문자의 접속 정보가 그 서비스에 전달됩니다.',
    'AI 로 다시 쓰기에는 그 구역의 글과 고객이 적은 설명만 보냅니다. 의뢰할 때 적는 이름과 연락처는 보내지 않습니다.',
  ],
});
pages.use(privacy);
adm.use(privacy);

/* ── 응답 ── */
/* 이 앱의 파일에서 온 스크립트만 실행한다. 글에 태그가 섞여 들어와도 움직이지 않는다 */
const FONTS = 'https://cdn.jsdelivr.net https://fonts.gstatic.com';
const STYLES = "'unsafe-inline' https://cdn.jsdelivr.net https://fonts.googleapis.com";
const CSP = `default-src 'self'; script-src 'self'; style-src 'self' ${STYLES}; font-src ${FONTS}; img-src 'self' data: blob:; frame-src 'self'; frame-ancestors 'self'; base-uri 'none'; form-action 'self'`;
/* 시안을 보여 주는 문서. 스크립트를 하나도 허용하지 않고, 이 앱의 쿠키와 저장소에 닿지 못하게 한다 */
const CSP_VIEW = `sandbox allow-popups allow-popups-to-escape-sandbox; default-src 'none'; style-src ${STYLES}; font-src ${FONTS}; img-src 'self' data:; base-uri 'none'; form-action 'none'; frame-ancestors 'self'`;
/* 고치기 창 안쪽. frame.js 하나만 돌고, 여기서도 이 앱의 쿠키와 저장소에는 닿지 못한다 */
const CSP_FRAME = `sandbox allow-scripts; default-src 'none'; script-src 'self'; style-src ${STYLES}; font-src ${FONTS}; img-src 'self' data:; base-uri 'none'; form-action 'none'; frame-ancestors 'self'`;
const html = (res, body, code = 200, more = {}) => {
  res.writeHead(code, {
    'Content-Type': 'text/html; charset=utf-8',
    'X-Content-Type-Options': 'nosniff',
    'X-Frame-Options': 'SAMEORIGIN',
    'Content-Security-Policy': CSP,
    'Referrer-Policy': 'same-origin',
    'Cache-Control': 'no-store',
    ...more,
  });
  res.end(body);
};
const view = (res, doc) => html(res, page(doc), 200, { 'Content-Security-Policy': CSP_VIEW });
const json = (res, o, code = 200) => {
  res.writeHead(code, {
    'Content-Type': 'application/json; charset=utf-8',
    'X-Content-Type-Options': 'nosniff',
    'Cache-Control': 'no-store',
  });
  res.end(JSON.stringify(o));
};
const go = (res, to, headers = {}) => {
  res.writeHead(303, { Location: to, ...headers });
  res.end();
};
const lost = (res, title = '없는 화면입니다', text) => html(res, pages.lost(title, text), 404);

/* ── 요청 ── */
const readRaw = (req, max) =>
  new Promise((resolve, reject) => {
    let raw = '';
    req.setEncoding('utf8');
    req.on('data', (c) => {
      raw += c;
      if (raw.length > max) {
        req.destroy();
        reject(new Error('요청이 너무 큽니다'));
      }
    });
    req.on('end', () => resolve(raw));
    req.on('error', reject);
  });
/** 양식 하나. 같은 이름이 여러 번 오는 칸은 $ 에서 모두 꺼낸다 */
async function readForm(req) {
  const p = new URLSearchParams(await readRaw(req, 2e5));
  return Object.assign(Object.fromEntries(p), { $: p });
}
async function readJson(req) {
  try {
    const o = JSON.parse(await readRaw(req, 4e5));
    return o && typeof o === 'object' ? o : {};
  } catch {
    return {};
  }
}
const cookies = (req) =>
  Object.fromEntries(
    (req.headers.cookie || '').split(';').map((c) => {
      const i = c.indexOf('=');
      return i < 0 ? ['', ''] : [c.slice(0, i).trim(), c.slice(i + 1)];
    }),
  );
const host = (req) => String(req.headers['x-forwarded-host'] || req.headers.host || '');
/* 다른 사이트에서 요청을 대신 보내지 못하게 출처가 정확히 같은지 본다 */
const sameOrigin = (req) => {
  try {
    return new URL(req.headers.origin).host === host(req);
  } catch {
    return false;
  }
};
const secure = (req) =>
  String(req.headers['x-forwarded-proto'] || '')
    .split(',')[0]
    .trim() === 'https';
const origin = (req) => `${secure(req) ? 'https' : 'http'}://${host(req)}`;
const ipOf = (req) =>
  String(
    req.headers['x-real-ip'] ||
      String(req.headers['x-forwarded-for'] || '')
        .split(',')
        .pop() ||
      req.socket.remoteAddress ||
      '',
  ).trim();

/** 같은 곳에서 정해진 시간 안에 너무 많이 보내면 참 */
const hits = new Map();
const often = (key, max, ms) => {
  const now = Date.now();
  if (hits.size > 20000) hits.clear();
  const list = (hits.get(key) || []).filter((t) => t > now - ms);
  list.push(now);
  hits.set(key, list.slice(-max - 1));
  return list.length > max;
};
const MINUTE = 60000;

/* ── 로그인 ── */
const hash = (pw, salt) => crypto.scryptSync(pw, salt, 32).toString('hex');
const same = (a, b) => {
  const x = Buffer.from(String(a));
  const y = Buffer.from(String(b));
  return x.length === y.length && crypto.timingSafeEqual(x, y);
};
/* 서명에 비밀번호 해시를 섞는다. 비밀번호를 바꾸면 전에 로그인한 곳이 모두 풀린다 */
const sign = (v) => crypto.createHmac('sha256', conf().secret).update(`${v}.${conf().admin_pw_hash}`).digest('hex');
const isAdmin = (req) => {
  const [exp, mac] = String(cookies(req).sid || '').split('.');
  return Boolean(conf().admin_pw_hash && exp && mac && same(sign(exp), mac) && Number(exp) > Date.now());
};
const sidCookie = (req) => {
  const exp = String(Date.now() + 14 * 86400000);
  return `sid=${exp}.${sign(exp)}; HttpOnly; SameSite=Lax; Path=/; Max-Age=1209600${secure(req) ? '; Secure' : ''}`;
};
/** 관리자가 들어온 주소를 적어 둔다. 고객에게 보낼 문구에 진행 상황 주소를 넣을 때 쓴다 */
const remember = (req) => {
  if (conf().base_url !== origin(req)) {
    conf().base_url = origin(req);
    save();
  }
};
const setPassword = (pw) => {
  conf().admin_pw_salt = crypto.randomBytes(16).toString('hex');
  conf().admin_pw_hash = hash(pw, conf().admin_pw_salt);
};
const tries = new Map(); /* 다섯 번 틀리면 10분 막는다 */
function login(req, res, b) {
  const ip = ipOf(req);
  const t = tries.get(ip) || { n: 0, until: 0 };
  if (t.until > Date.now())
    return html(res, pages.login('여러 번 틀려서 잠시 막았습니다. 10분 뒤에 다시 해 주세요.'), 429);
  if (!same(hash(String(b.password || ''), conf().admin_pw_salt), conf().admin_pw_hash)) {
    t.n += 1;
    if (t.n >= 5) Object.assign(t, { until: Date.now() + 10 * MINUTE, n: 0 });
    if (tries.size > 5000) tries.clear();
    tries.set(ip, t);
    return html(res, pages.login('비밀번호가 맞지 않습니다.'), 401);
  }
  tries.delete(ip);
  remember(req);
  return go(res, conf().started ? '/admin' : '/start', { 'Set-Cookie': sidCookie(req) });
}
/** 처음 준비. 비밀번호는 먼저 정한 한 사람 것만 남는다 */
function start(req, res, b) {
  const s = conf();
  if (s.started) return go(res, '/admin');
  if (s.admin_pw_hash && !isAdmin(req)) return go(res, '/admin/login');
  if (!s.admin_pw_hash) {
    const pw = String(b.password || '');
    if (pw.length < 8) return html(res, pages.start(b, '비밀번호는 8자 이상으로 정해 주세요.'), 400);
    if (pw !== b.again) return html(res, pages.start(b, '두 번 넣은 비밀번호가 서로 다릅니다.'), 400);
  }
  const err = manage.begin(b);
  if (err) return html(res, pages.start(b, err), 400);
  if (!s.admin_pw_hash) setPassword(String(b.password));
  if (b.agree === '1')
    privacy.handle('POST', '/admin/privacy/apply', { form: 'order', purpose: b.purpose, keep: b.keep });
  conf().started = new Date().toISOString();
  save();
  remember(req);
  return go(res, '/admin', { 'Set-Cookie': sidCookie(req) });
}

/* ── 이 앱의 파일 ── */
const PUBLIC = path.join(__dirname, 'public');
const TYPE = { css: 'text/css; charset=utf-8', js: 'text/javascript; charset=utf-8', webp: 'image/webp' };
function file(res, p) {
  if (!/^\/(?:img\/)?[a-z0-9-]+\.(?:css|js|webp)$/.test(p)) return false;
  const f = path.join(PUBLIC, p.slice(1));
  if (!fs.existsSync(f)) return false;
  res.writeHead(200, {
    'Content-Type': TYPE[p.split('.').pop()],
    'Cache-Control': 'public, max-age=604800',
    'X-Content-Type-Options': 'nosniff',
  });
  fs.createReadStream(f).pipe(res);
  return true;
}
/** 사진을 글자로 바꿔 HTML 안에 넣는다. 내려받은 파일 하나만으로 열리게 하기 위해서다 */
function inline(url) {
  const up = url.startsWith('/uploads/');
  const f = up ? path.join(info().dir, url.slice(1)) : path.join(PUBLIC, url.slice(1));
  const type = { png: 'image/png', jpg: 'image/jpeg', gif: 'image/gif', webp: 'image/webp' }[url.split('.').pop()];
  try {
    return `data:${type};base64,${fs.readFileSync(f).toString('base64')}`;
  } catch {
    return '';
  }
}
function download(res, doc) {
  const seen = new Map(photosIn(doc).map((u) => [u, inline(u)]));
  const name = encodeURIComponent(`${doc.name.replace(/[\\/:*?"<>|]/g, '').trim() || '시안'}.html`);
  res.writeHead(200, {
    'Content-Type': 'text/html; charset=utf-8',
    'Content-Disposition': `attachment; filename="draft.html"; filename*=UTF-8''${name}`,
    'Content-Security-Policy': CSP_VIEW,
    'X-Content-Type-Options': 'nosniff',
    'Cache-Control': 'no-store',
  });
  res.end(page(doc, { file: true, photo: (u) => seen.get(u) || '' }));
}

/* ── 고객 ── */
const visitorOf = (req) => (/^[0-9a-f]{32}$/.test(cookies(req).v || '') ? cookies(req).v : '');
/** 고치기 화면이 받는 것: 지금 시안과 그것을 그린 조각 */
const state = (d, doc, more = {}) => ({
  ok: true,
  rev: d.rev,
  cur: d.cur,
  doc,
  view: render(doc, { edit: true }),
  ...more,
});

/** 시안을 보여 주는 문서들. 모두 스크립트가 없는 HTML 이다 */
function viewer(req, res, p, qs) {
  const at = /^\/v\/([0-9a-f]{24})\/([0-2])$/.exec(p);
  if (at) {
    const d = drafts.byToken(at[1]);
    return d ? view(res, drafts.docOf(d, Number(at[2]))) : lost(res);
  }
  const made = /^\/v\/([so])\/([0-9a-f]{24})$/.exec(p);
  if (made) {
    const found = made[1] === 's' ? drafts.byShare(made[2]) : orders.byToken(made[2]);
    if (!found) return lost(res);
    if (made[1] === 's') return view(res, drafts.docOf(found));
    const old = Number(qs.get('old')) || 0;
    const kept = old ? found.before[old - 1] : found;
    return kept ? view(res, kept.doc) : lost(res);
  }
  const trade = /^\/v\/t\/([a-z]+)\/([0-2])$/.exec(p);
  if (trade && Object.hasOwn(TRADES, trade[1]))
    return view(res, compose({ trade: trade[1], mood: TRADES[trade[1]].mood }, Number(trade[2])));
  if (p === '/v/look') {
    /* 질문에 답하는 동안 옆에 보이는 시안. 답은 주소로만 오고 저장하지 않는다 */
    const extra = { sections: (qs.get('sections') || '').split(',') };
    return view(res, compose({ ...Object.fromEntries(qs), ...extra }, Number(qs.get('i')) || 0));
  }
  return lost(res);
}

async function make(req, res) {
  const b = await readForm(req);
  let vid = visitorOf(req);
  const input = {
    ...b,
    sections: b.$.getAll('sections'),
    extra: Object.fromEntries([...b.$].filter(([k]) => /^x\d+$/.test(k))),
  };
  if (b.focus === '직접') input.focus = b.focus_own;
  const again = drafts.byToken(b.draft);
  if (again && !again.picked) {
    const r = drafts.answer(again, input);
    return r.error
      ? html(res, pages.make(cleanAnswers(input), { err: r.error, draft: again }), 400)
      : go(res, `/pick/${again.token}`);
  }
  if (often(`make ${ipOf(req)}`, 40, 24 * 60 * MINUTE))
    return html(
      res,
      pages.make(cleanAnswers(input), {
        err: '오늘은 여기서 더 만들 수 없습니다. 내일 다시 해 주시거나 문의해 주세요.',
      }),
      429,
    );
  if (!vid) vid = crypto.randomBytes(16).toString('hex');
  const r = drafts.create(vid, input);
  if (r.error)
    return html(
      res,
      pages.make(cleanAnswers(input), { err: r.error, mine: r.full ? drafts.mine(vid) : [] }),
      r.full ? 409 : 400,
    );
  return go(res, `/pick/${r.draft.token}`, {
    'Set-Cookie': `v=${vid}; HttpOnly; SameSite=Lax; Path=/; Max-Age=31536000${secure(req) ? '; Secure' : ''}`,
  });
}

/** 고치기 화면이 부르는 요청. 주소의 토큰을 아는 사람만 고칠 수 있다 */
async function editApi(req, res, d, what) {
  if (what === 'photo') {
    if (d.uploads >= drafts.MAX.uploads)
      return json(res, { error: `사진은 시안 하나에 ${drafts.MAX.uploads}장까지 올릴 수 있습니다.` }, 409);
    if (often(`photo ${ipOf(req)}`, 60, 60 * MINUTE))
      return json(res, { error: '사진을 너무 자주 올렸습니다. 잠시 뒤에 다시 해 주세요.' }, 429);
    const r = await upload.save(req);
    if (!r.ok) return json(res, { error: r.error }, 400);
    d.uploads += 1;
    save();
    return json(res, { ok: true, url: r.url });
  }
  const b = await readJson(req);
  if (what === 'share') {
    drafts.share(d, b.on === true);
    return json(res, { ok: true, shared: d.shared, url: d.shared ? `${origin(req)}/s/${d.share}` : '' });
  }
  if (what === 'note') return json(res, { ok: true, comments: drafts.settle(d, b) });
  if (what === 'ai') {
    if (often(`ai ${ipOf(req)}`, 20, 10 * MINUTE)) return json(res, { error: '잠시 뒤에 다시 해 주세요.' }, 429);
    const r = await writer.rewrite(d, b);
    return r.error ? json(res, r, r.stale ? 409 : 400) : json(res, state(d, r.doc, { left: r.left }));
  }
  const r = drafts.update(d, b);
  if (r.error) return json(res, { error: r.error }, 400);
  return json(res, state(d, r.doc, { stale: Boolean(r.stale), added: r.added || '' }), r.stale ? 409 : 200);
}

async function order(req, res, d) {
  const b = await readForm(req);
  const demo = !H.claimed();
  if (d.order_id && orders.byId(d.order_id)) {
    const o = orders.byId(d.order_id);
    if (b.again !== '1') return go(res, `/o/${o.token}`);
    const r = orders.resend(o, d);
    return r.error ? html(res, pages.order(d, b, r.error), 409) : go(res, `/o/${o.token}?sent=1`);
  }
  if (b.site_url) return go(res, `/edit/${d.token}`); /* 사람 눈에 보이지 않는 칸이 채워져 있으면 자동 프로그램이다 */
  const no = demo ? '' : privacy.refuse('order', b);
  if (no) return html(res, pages.order(d, b, no), 400);
  if (often(`order ${ipOf(req)}`, 12, 60 * MINUTE))
    return html(res, pages.order(d, b, '잠시 뒤에 다시 보내 주세요.'), 429);
  /* 예시 화면에서는 이름과 연락처를 받지 않는다. 해 본 사람에게만 보이고 하루 뒤에 지운다 */
  const r = demo
    ? orders.create(d, { ...b, name: '김예시', phone: '010-0000-0000' }, { vid: d.vid })
    : orders.create(d, b, privacy.stamp('order'));
  return r.error ? html(res, pages.order(d, b, r.error), 400) : go(res, `/o/${r.order.token}?sent=1`);
}

async function customer(req, res, m, p, qs) {
  if (m === 'GET') {
    if (p.startsWith('/uploads/')) return upload.serve(res, p.slice(9));
    if (p.startsWith('/v/')) return viewer(req, res, p, qs);
    if (p === '/frame') return html(res, pages.frame(), 200, { 'Content-Security-Policy': CSP_FRAME });
    if (p === '/') return html(res, pages.home(drafts.mine(visitorOf(req))));
    if (p === '/privacy') return html(res, privacy.pagePolicy());
    if (p === '/make') {
      const d = drafts.byToken(qs.get('d'));
      if (d && d.picked) return go(res, `/edit/${d.token}`);
      return html(
        res,
        pages.make(
          d
            ? d.answers
            : cleanAnswers({
                trade: drafts.tradesOn().includes(qs.get('t')) ? qs.get('t') : drafts.tradesOn()[0],
                name: qs.get('name'),
              }),
          { draft: d, chosen: Boolean(qs.get('t')) },
        ),
      );
    }
    if (file(res, p)) return undefined;
  }
  if (m === 'POST' && p === '/make') return make(req, res);

  const shared = /^\/s\/([0-9a-f]{24})$/.exec(p);
  if (shared) {
    const d = drafts.byShare(shared[1]);
    if (!d) return lost(res, '열 수 없는 시안입니다', '시안을 만든 분이 보여 주기를 멈췄거나 지웠습니다.');
    if (m === 'GET') return html(res, pages.shared(d, { sent: qs.get('sent') === '1' }));
    const b = await readForm(req);
    if (b.site_url) return go(res, `/s/${d.share}`);
    if (often(`note ${ipOf(req)}`, 12, 10 * MINUTE))
      return html(res, pages.shared(d, { err: '의견을 너무 자주 남겼습니다. 잠시 뒤에 다시 해 주세요.', b }), 429);
    const r = drafts.comment(d, b);
    return r.error ? html(res, pages.shared(d, { err: r.error, b }), 400) : go(res, `/s/${d.share}?sent=1#notes`);
  }
  const progress = /^\/o\/([0-9a-f]{24})$/.exec(p);
  if (progress && m === 'GET') {
    const o = orders.byToken(progress[1]);
    const d = o && drafts.mine(visitorOf(req)).find((x) => x.order_id === o.id);
    return o ? html(res, pages.progress(o, { sent: qs.get('sent') === '1', draft: d })) : lost(res);
  }
  const one = /^\/(pick|edit|order|api\/d)\/([0-9a-f]{24})(?:\/([a-z]+))?$/.exec(p);
  const d = one && drafts.byToken(one[2]);
  if (!d)
    return one && one[1] === 'api/d'
      ? json(res, { error: '시안을 찾지 못했습니다. 오래 쓰지 않아 지워졌을 수 있습니다.' }, 404)
      : lost(
          res,
          one ? '시안을 찾지 못했습니다' : undefined,
          one ? '오래 쓰지 않은 시안은 지웁니다. 처음부터 다시 만들어 주세요.' : undefined,
        );
  if (one[1] === 'api/d') return m === 'POST' ? editApi(req, res, d, one[3]) : json(res, state(d, drafts.docOf(d)));
  if (one[1] === 'pick' && !one[3]) {
    if (m === 'GET') return html(res, pages.pick(d));
    const i = Number((await readForm(req)).cur);
    if (![0, 1, 2].includes(i)) return html(res, pages.pick(d), 400);
    drafts.choose(d, i);
    return go(res, `/edit/${d.token}`);
  }
  if (one[1] === 'edit' && m === 'GET') {
    if (!one[3]) return html(res, pages.edit(d, { host: origin(req) }));
    if (one[3] === 'file')
      return db().site.allow_file
        ? download(res, drafts.docOf(d))
        : lost(res, '내려받을 수 없습니다', '파일로 드리는 것은 운영자가 꺼 두었습니다.');
  }
  if (one[1] === 'order' && !one[3]) return m === 'GET' ? html(res, pages.order(d, {})) : order(req, res, d);
  return lost(res);
}

/* ── 관리 ── */
async function office(req, res, m, p, qs) {
  if (p === '/admin/login') {
    if (!H.claimed()) return go(res, '/start');
    if (m === 'POST') return login(req, res, await readForm(req));
    return isAdmin(req) ? go(res, '/admin') : html(res, pages.login());
  }
  if (p === '/admin/logout' && m === 'POST') return go(res, '/', { 'Set-Cookie': 'sid=; Max-Age=0; Path=/' });
  if (H.claimed() && !isAdmin(req)) return go(res, '/admin/login');
  if (!H.claimed() && m !== 'GET')
    return html(
      res,
      adm.message(
        '예시 화면입니다',
        '예시에서는 저장하지 않습니다. 비밀번호를 정하면 이 화면을 그대로 쓸 수 있습니다.',
        '/start',
        '내 것으로 시작하기',
      ),
      403,
    );
  return manage.handle({
    res,
    m,
    p,
    qs,
    b: m === 'POST' ? await readForm(req) : {},
    vid: visitorOf(req),
    html,
    go,
    lost,
    view,
    download,
    privacy,
    setPassword,
    checkPassword: (pw) => same(hash(pw, conf().admin_pw_salt), conf().admin_pw_hash),
    sid: () => sidCookie(req),
  });
}

async function route(req, res) {
  const u = new URL(req.url, 'http://x');
  const p = u.pathname;
  const m = req.method === 'HEAD' ? 'GET' : req.method;
  if (p === '/health') {
    res.writeHead(200, { 'Content-Type': 'text/plain' });
    return res.end('ok');
  }
  if (tour.closed(req, res, p)) return undefined;
  if (m !== 'GET' && m !== 'POST') return html(res, pages.lost('없는 화면입니다'), 405);
  if (m === 'POST' && !sameOrigin(req)) {
    const text = '요청이 온 곳을 확인하지 못했습니다. 새로고침한 뒤 다시 해 주세요.';
    return p.startsWith('/api/')
      ? json(res, { error: text }, 403)
      : html(res, pages.lost('다시 시도해 주세요', text), 403);
  }
  if (p === '/start') {
    if (m === 'POST') return start(req, res, await readForm(req));
    if (conf().started) return go(res, '/admin');
    return H.claimed() && !isAdmin(req) ? go(res, '/admin/login') : html(res, pages.start({}));
  }
  if (p === '/admin' || p.startsWith('/admin/')) return office(req, res, m, p, u.searchParams);
  return customer(req, res, m, p, u.searchParams);
}

http
  .createServer((req, res) => {
    route(req, res).catch((e) => {
      console.error('[vibe] 오류:', e);
      if (!res.headersSent) {
        res.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' });
        res.end('문제가 생겼습니다. 잠시 뒤 다시 해 주세요.');
      }
    });
  })
  .listen(PORT, () => {
    const st = info();
    console.log(`[vibe] listening on ${PORT}`);
    console.log(`[vibe] storage=${st.mode} dir=${st.dir} boots=${st.boots} persistent=${st.persistent}`);
    if (!H.claimed())
      console.log('[vibe] 관리자를 아직 정하지 않았습니다. 첫 화면의 "내 것으로 시작하기"에서 정해 주세요.');
  });
/* 오래된 시안과 쓰지 않는 사진은 켤 때와 여섯 시간마다 지운다 */
drafts.sweep();
setInterval(drafts.sweep, 6 * 3600000).unref();
