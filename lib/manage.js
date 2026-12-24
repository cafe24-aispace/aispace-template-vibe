/** 관리 요청 처리. 로그인과 요청 출처는 server.js 가 먼저 확인하고 넘긴다. 화면은 lib/admin.js 에 있다 */
const { db, save } = require('./store');
const adm = require('./admin');
const ai = require('./ai');
const drafts = require('./drafts');
const orders = require('./orders');
const { brief } = require('./brief');
const { line } = require('./sections');
const { TRADES } = require('./trades');
const { KINDS, content } = require('./seed');
const { PALETTES, today, when } = require('./html');

const num = (v, min, max, or) => {
  const n = Math.round(Number(v));
  return v !== '' && v != null && Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : or;
};
/* 엑셀이 수식으로 읽지 않게 앞에 작은따옴표를 붙인다 */
const cell = (v) => {
  const s = String(v ?? '');
  return `"${(/^[=+\-@\t\r]/.test(s) ? `'${s}` : s).replace(/"/g, '""')}"`;
};
const attach = (res, type, name, body) => {
  res.writeHead(200, {
    'Content-Type': `${type}; charset=utf-8`,
    'Content-Disposition': `attachment; filename="${/^[\x20-\x7e]+$/.test(name) ? name : 'file'}"; filename*=UTF-8''${encodeURIComponent(name)}`,
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
  });
  res.end(body);
};
const safeName = (s) => s.replace(/[\\/:*?"<>|]/g, '').trim() || '시안';

/** 처음 준비. 고른 구성으로 바꾸고 예시와 연습한 것을 지운다. 잘못이 있으면 이유를 돌려준다 */
function begin(b) {
  const d = db();
  const kind = KINDS[b.kind] ? b.kind : '';
  const name = line(b.name, 40);
  if (!kind) return '누가 쓰는지 골라 주세요.';
  if (!name) return '회사나 팀 이름을 적어 주세요.';
  if (b.agree === '1' && (!line(b.purpose, 300) || !line(b.keep, 200)))
    return '개인정보 이용 목적과 보유 기간을 적어 주세요.';
  const old = d.site;
  const next = content(kind);
  /* 배포할 때 미리 적어 둔 문구는 지킨다 */
  const plain = (v) => String(v).replace(/\s+/g, ' ').trim();
  for (const k of ['service', 'headline']) {
    const samples = Object.values(KINDS).map((x) => plain(x.site[k]));
    if (old[k] && !samples.includes(plain(old[k]))) next.site[k] = line(old[k], 80, true);
  }
  if (Number(old.limit) && Number(old.limit) !== 3) next.site.limit = num(old.limit, 1, 50, 3);
  Object.assign(d, next);
  Object.assign(d.site, {
    name,
    contact: line(b.contact, 120),
    palette: PALETTES[b.palette] ? b.palette : d.site.palette,
  });
  d.orders = [];
  d.drafts = [];
  save();
  return '';
}

/** 설정에서 고친 질문을 읽는다. 묻는 말을 비운 것은 지운다 */
function readRow(b, key) {
  const label = line(b[`l_${key}`], 80);
  if (!label) return null;
  const options = [
    ...new Set(
      String(b[`o_${key}`] || '')
        .split('/')
        .map((x) => line(x, 60))
        .filter(Boolean),
    ),
  ].slice(0, 12);
  const type = ['text', 'long', 'select'].includes(b[`t_${key}`]) ? b[`t_${key}`] : 'text';
  return {
    label,
    type: type === 'select' && options.length < 2 ? 'bad' : type,
    options: type === 'select' ? options : [],
    required: b[`r_${key}`] === '1',
  };
}
const newKey = (list, head) =>
  `${head}${list.reduce((n, x) => Math.max(n, Number(String(x.key).replace(/\D/g, '')) || 0), 0) + 1}`;
function saveQuestions(b) {
  const d = db();
  const bad = (r) => `"${r.label}"은 고르기인데 답이 두 개보다 적습니다. 빗금(/)으로 나눠 적어 주세요.`;
  const base = d.questions
    .filter((q) => drafts.BASE.includes(q.key))
    .map((q) => ({
      ...q,
      q: line(b[`q_${q.key}`], 80) || q.q,
      hint: line(b[`h_${q.key}`], 140),
      on: q.key === 'trade' || q.key === 'name' || b[`on_${q.key}`] === '1',
    }));
  const more = [];
  for (const q of d.questions.filter((x) => !drafts.BASE.includes(x.key))) {
    const r = readRow(b, q.key);
    if (r && r.type === 'bad') return bad(r);
    if (r)
      more.push({
        key: q.key,
        q: r.label,
        hint: q.hint,
        on: true,
        type: r.type,
        options: r.options,
        required: r.required,
      });
  }
  const x = readRow(b, 'xnew');
  if (x && x.type === 'bad') return bad(x);
  if (x)
    more.push({
      key: newKey(d.questions, 'x'),
      q: x.label,
      hint: '',
      on: true,
      type: x.type,
      options: x.options,
      required: x.required,
    });
  const asks = [];
  for (const f of d.asks) {
    const r = readRow(b, f.key);
    if (r && r.type === 'bad') return bad(r);
    if (r) asks.push({ key: f.key, ...r });
  }
  const a = readRow(b, 'anew');
  if (a && a.type === 'bad') return bad(a);
  if (a) asks.push({ key: newKey(d.asks, 'a'), ...a });
  d.questions = [...base, ...more.slice(0, 5)];
  d.asks = asks.slice(0, 10);
  save();
  return '';
}

/** 주소를 바꾸면 전에 넣은 키를 지운다. 키가 다른 곳으로 가지 않게 하기 위해서다 */
function keepAi(b) {
  const s = db().settings;
  const url = line(b.llm_base_url, 200).replace(/\/+$/, '');
  if (url && !/^https:\/\//.test(url)) return '주소는 https:// 로 시작해야 합니다.';
  const key = line(b.llm_api_key, 300);
  if (url !== (s.llm_base_url || '') && !key) s.llm_api_key = '';
  if (key) s.llm_api_key = key;
  s.llm_base_url = url;
  s.llm_model = line(b.llm_model, 100);
  db().site.ai_daily = num(b.ai_daily, 0, 5000, 100);
  save();
  return '';
}

function exportCsv(res) {
  const d = db();
  const head = [
    '번호',
    '받은 때',
    '이름',
    '연락처',
    '시안',
    d.site.sort,
    '단계',
    '원하는 날',
    ...d.asks.map((f) => f.label),
    '하고 싶은 말',
    '메모',
  ];
  const rows = d.orders
    .filter((o) => !o.sample && !o.vid)
    .map((o) => [
      o.id,
      when(o.created_at),
      o.name,
      o.phone,
      o.doc.name,
      TRADES[o.doc.trade].name,
      orders.statusName(o.status),
      o.date,
      ...d.asks.map((f) => o.fields[f.key]),
      o.wish,
      o.memo,
    ]);
  attach(
    res,
    'text/csv',
    `orders-${today()}.csv`,
    `\ufeff${[head, ...rows].map((r) => r.map(cell).join(',')).join('\r\n')}`,
  );
}
function backup(res) {
  const d = db();
  /* 키와 비밀번호, 로그인 비밀값은 백업 파일에 넣지 않는다 */
  const { llm_api_key, secret, admin_pw_hash, admin_pw_salt, ...settings } = d.settings;
  attach(res, 'application/json', `vibe-${today()}.json`, JSON.stringify({ ...d, settings }, null, 2));
}

async function handle({
  res,
  m,
  p,
  qs,
  b,
  vid,
  html,
  go,
  lost,
  view,
  download,
  privacy,
  setPassword,
  checkPassword,
  sid,
}) {
  const d = db();
  const s = d.site;
  const claimed = Boolean(d.settings.admin_pw_hash);
  if (p === '/admin/privacy' || p.startsWith('/admin/privacy/')) {
    const out = privacy.handle(m, p, b);
    if (out) return out.to ? go(res, out.to) : html(res, out);
  }

  if (m === 'GET') {
    const screen = {
      '/admin': () => adm.box(vid),
      '/admin/drafts': () => adm.drafts(vid),
      '/admin/settings': adm.settings,
      '/admin/trades': adm.trades,
      '/admin/questions': adm.questions,
      '/admin/ai': adm.aiPage,
      '/admin/data': adm.data,
    }[p];
    if (screen) return html(res, screen());
    if (p === '/admin/backup' || p === '/admin/orders.csv') {
      if (!claimed)
        return html(
          res,
          adm.message(
            '예시 화면입니다',
            '내려받기는 관리자를 정한 뒤에 할 수 있습니다.',
            '/start',
            '내 것으로 시작하기',
          ),
          403,
        );
      return p === '/admin/backup' ? backup(res) : exportCsv(res);
    }
    const draft = /^\/admin\/draft\/(\d+)$/.exec(p);
    if (draft) {
      const x = adm.visible(d.drafts, vid).find((v) => v.id === Number(draft[1]));
      return x ? view(res, drafts.docOf(x)) : lost(res);
    }
  }

  const one = /^\/admin\/order\/(\d+)(?:\/([a-z]+))?$/.exec(p);
  if (one) {
    const o = adm.visible(d.orders, vid).find((x) => x.id === Number(one[1]));
    if (!o) return html(res, adm.lost('지운 것이거나 없는 번호입니다'), 404);
    if (m === 'GET') {
      if (!one[2]) return html(res, adm.order(o, { old: Math.min(o.before.length, num(qs.get('old'), 0, 3, 0)) }));
      if (one[2] === 'brief') return attach(res, 'text/markdown', `${safeName(o.doc.name)} 제작 지시서.md`, brief(o));
      if (one[2] === 'file') return download(res, o.doc);
    } else {
      if (one[2] === 'status') {
        const okay = orders.setStatus(o, String(b.status));
        return okay
          ? go(res, `/admin/order/${o.id}`)
          : html(res, adm.order(o, { err: '이미 그 단계이거나 없는 단계입니다.' }), 400);
      }
      if (one[2] === 'told') {
        if (o.need) orders.told(o);
        return go(res, `/admin/order/${o.id}`);
      }
      if (one[2] === 'memo') {
        o.memo = line(b.memo, 2000, true);
        o.say = line(b.say, 500, true);
        save();
        return html(res, adm.order(o, { msg: '저장했습니다.' }));
      }
    }
  }
  if (m !== 'POST') return html(res, adm.lost(), 404);

  const act = {
    '/admin/settings': () => {
      const name = line(b.name, 40);
      const service = line(b.service, 40);
      const headline = line(b.headline, 80, true);
      if (!name || !service || !headline)
        return html(res, adm.settings('', '회사 이름과 서비스 이름, 첫 화면 문구를 모두 적어 주세요.'), 400);
      Object.assign(s, {
        name,
        service,
        headline,
        sub: line(b.sub, 200, true),
        contact: line(b.contact, 120),
        after: line(b.after, 200),
        palette: PALETTES[b.palette] ? b.palette : s.palette,
        limit: num(b.limit, 1, 50, 3),
        keep_days: num(b.keep_days, 3, 365, 30),
        allow_file: b.allow_file === '1',
      });
      save();
      return html(res, adm.settings('저장했습니다.'));
    },
    '/admin/trades': () => {
      const on = Object.keys(TRADES).filter((k) => b.$.getAll('trades').includes(k));
      if (!on.length) return html(res, adm.trades('', '하나 이상 골라 주세요.'), 400);
      s.trades = on;
      save();
      return html(res, adm.trades('저장했습니다. 이미 만든 시안은 그대로 있습니다.'));
    },
    '/admin/questions': () => {
      const err = saveQuestions(b);
      return html(res, err ? adm.questions('', err) : adm.questions('저장했습니다.'), err ? 400 : 200);
    },
    '/admin/ai': () => {
      const err = keepAi(b);
      return html(res, adm.aiPage(err ? '' : '저장했습니다.', err), err ? 400 : 200);
    },
    '/admin/ai/test': async () => {
      const err = keepAi(b);
      if (err) return html(res, adm.aiPage('', err), 400);
      const r = await ai.testConnection(d.settings);
      return html(res, r.ok ? adm.aiPage(r.message) : adm.aiPage('', r.message));
    },
    '/admin/password': () => {
      if (!checkPassword(String(b.now || ''))) return html(res, adm.data('', '지금 비밀번호가 맞지 않습니다.'), 400);
      if (String(b.password || '').length < 8)
        return html(res, adm.data('', '새 비밀번호는 8자 이상으로 정해 주세요.'), 400);
      setPassword(String(b.password));
      save();
      return html(res, adm.data('비밀번호를 바꿨습니다. 다른 기기에서는 다시 로그인해야 합니다.'), 200, {
        'Set-Cookie': sid(),
      });
    },
    '/admin/samples': () => {
      d.orders = d.orders.filter((o) => !o.sample);
      d.drafts = d.drafts.filter((x) => !x.sample);
      save();
      return html(res, adm.data('예시를 지웠습니다.'));
    },
  }[p];
  return act ? act() : html(res, adm.lost(), 404);
}

module.exports = { begin, handle, keepAi, cell };
