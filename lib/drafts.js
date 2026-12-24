/** 고객이 만드는 시안의 규칙: 만들기, 저장, 보여 주기, 의견, 만들 수 있는 수, 오래된 시안 지우기 */
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { db, save, nextId, info } = require('./store');
const { compose, cleanAnswers, fill, sectionFor, MIDDLE } = require('./compose');
const { clean, line, photosIn, nameOf, KINDS } = require('./sections');
const { LOOKS } = require('./looks');
const { TRADES } = require('./trades');

const MAX = { drafts: 3000, uploads: 12, comments: 60, ai: 12 };
const token = () => crypto.randomBytes(12).toString('hex');
const DAY = 86400000;

/* ── 업종과 묻는 것 ── */
const tradesOn = () => {
  const on = db().site.trades.filter((k) => Object.hasOwn(TRADES, k));
  return on.length ? on : ['cafe'];
};
const questionsOn = () => db().questions.filter((q) => q.on);
const BASE = ['trade', 'name', 'when', 'focus', 'mood', 'sections', 'contact'];

/* ── 찾기 ── */
const byToken = (t) => (/^[0-9a-f]{24}$/.test(t || '') ? db().drafts.find((x) => x.token === t && !x.sample) : null);
const byShare = (t) => (/^[0-9a-f]{24}$/.test(t || '') ? db().drafts.find((x) => x.share === t && x.shared) : null);
const mine = (vid) =>
  vid
    ? db()
        .drafts.filter((x) => x.vid === vid)
        .sort((a, b) => b.updated_at.localeCompare(a.updated_at))
    : [];

/** 고친 시안이 있으면 그것을, 없으면 답으로 다시 만든다 */
const docOf = (d, i = d.cur) => (d.docs || {})[i] || compose(d.answers, i);

/* ── 만들기 ── */
const limit = () => Math.max(1, Math.min(50, Math.round(Number(db().site.limit)) || 3));
const left = (vid) => Math.max(0, limit() - mine(vid).length);
/** 답이 물은 것과 맞는지 본다. 맞으면 다듬은 답을 돌려준다 */
function readAnswers(input) {
  const answers = cleanAnswers(input);
  if (!tradesOn().includes(answers.trade))
    return { error: '고를 수 없는 답이 있습니다. 첫 질문부터 다시 골라 주세요.' };
  const extra = {};
  for (const q of questionsOn().filter((x) => !BASE.includes(x.key))) {
    const v = answers.extra[q.key] || '';
    const okay = q.type !== 'select' || !v || q.options.includes(v);
    if (!okay || (q.required && !v)) return { error: `"${q.q}"에 답해 주세요.` };
    if (v) extra[q.key] = v;
  }
  answers.extra = extra;
  /* 구역을 묻지 않으면 업종에 맞는 구역을 넣는다. 물었는데 하나도 고르지 않은 것과 구분한다 */
  if (!questionsOn().some((q) => q.key === 'sections')) answers.sections = [...TRADES[answers.trade].sections];
  return { answers };
}
/** 시안을 만든다. 만든 것은 주소를 아는 사람만 열 수 있다 */
function create(vid, input) {
  if (!left(vid))
    return {
      error: `한 분이 만들 수 있는 시안은 ${limit()}개까지입니다. 이미 만드신 시안을 고쳐 쓰거나 문의해 주세요.`,
      full: true,
    };
  if (db().drafts.length >= MAX.drafts)
    return { error: '지금은 새 시안을 만들 수 없습니다. 잠시 뒤에 다시 해 주세요.' };
  const r = readAnswers(input);
  if (r.error) return r;
  const now = new Date().toISOString();
  const d = {
    id: nextId(db().drafts),
    token: token(),
    share: '',
    shared: false,
    vid,
    answers: r.answers,
    picked: false,
    cur: 0,
    docs: {},
    rev: 1,
    uploads: 0,
    ai: 0,
    comments: [],
    created_at: now,
    updated_at: now,
  };
  db().drafts.push(d);
  save();
  return { draft: d };
}
/** 시안을 고르기 전이면 답을 바꿔 세 가지를 새로 만든다 */
function answer(d, input) {
  const r = readAnswers(input);
  if (r.error) return r;
  d.answers = r.answers;
  d.docs = {};
  touch(d);
  return { draft: d };
}
/** 세 시안 가운데 하나를 고른다 */
function choose(d, i) {
  d.cur = i;
  d.picked = true;
  touch(d);
}

/** 화면에 적을 답. 물은 말과 답을 나란히 돌려준다 */
function answersText(answers) {
  const { MOODS } = require('./looks');
  const t = TRADES[answers.trade] || TRADES.cafe;
  const methods = methodsOf();
  const value = {
    trade: t.name,
    name: answers.name || '적지 않음',
    when: answers.when || '적지 않음',
    focus: answers.focus || '고르지 않음',
    mood: (MOODS[answers.mood] || MOODS.calm).name,
    sections: answers.sections.map((k) => nameOf(k, answers.trade)).join(', ') || '첫 화면과 문의만',
    contact: (methods[answers.method] || methods.phone).name,
  };
  return db()
    .questions.filter((q) => q.on || (answers.extra || {})[q.key])
    .map((q) => ({
      key: q.key,
      q: q.q,
      a: BASE.includes(q.key) ? value[q.key] : (answers.extra || {})[q.key] || '적지 않음',
    }));
}
function methodsOf() {
  const { KINDS: SITES } = require('./seed');
  return (SITES[db().site.kind] || SITES.studio).methods;
}

/* ── 고치기 ── */
/**
 * 고친 시안을 저장한다. 다른 창에서 먼저 고쳤으면(rev 가 다르면) 저장하지 않고 지금 것을 돌려준다.
 *   add: 새 구역 {kind, after}, fix: 배치를 바꿔 사진을 채워야 하는 구역 번호들, cur: 세 시안 중 다른 것으로
 */
function update(d, b) {
  if (b.cur !== undefined && Number(b.cur) !== d.cur) {
    const i = Number(b.cur);
    if (![0, 1, 2].includes(i)) return { error: '없는 시안입니다.' };
    d.cur = i;
    d.picked = true;
    touch(d);
    return { doc: docOf(d) };
  }
  if (Number(b.rev) !== d.rev) return { stale: true, doc: docOf(d) };
  let doc = clean(b.doc);
  if (!doc) return { error: '시안을 읽지 못했습니다. 새로고침한 뒤 다시 해 주세요.' };
  doc.trade = d.answers.trade;
  let added = '';
  if (b.add && MIDDLE.includes(b.add.kind)) {
    const same = doc.sections.filter((s) => s.kind === b.add.kind).length;
    if (same >= (KINDS[b.add.kind].many || 1)) return { error: '이 구역은 더 넣을 수 없습니다.' };
    if (doc.sections.length >= 18) return { error: '구역은 열네 개까지 넣을 수 있습니다.' };
    const layout = LOOKS[doc.look].layout[b.add.kind];
    const pool = TRADES[doc.trade].photos;
    const s = sectionFor(b.add.kind, layout, d.answers, pool);
    const at = doc.sections.findIndex((x) => x.id === b.add.after);
    const ids = doc.sections.map((x) => Number(x.id.slice(1)));
    s.id = added = `s${Math.max(...ids) + 1}`;
    doc.sections.splice(
      at > 0 && at < doc.sections.length - 2 ? at + 1 : doc.sections.length - 2,
      0,
      fill(s, d.answers),
    );
    doc = clean(doc);
  }
  for (const id of Array.isArray(b.fix) ? b.fix.slice(0, 4) : []) {
    const s = doc.sections.find((x) => x.id === id);
    if (s) fill(s, d.answers);
  }
  d.docs = { ...d.docs, [d.cur]: doc };
  d.picked = true;
  touch(d);
  return { doc, added };
}
function touch(d) {
  d.rev += 1;
  d.updated_at = new Date().toISOString();
  save();
}

/** 보여 주기 주소를 열거나 닫는다. 다시 열면 새 주소가 된다 */
function share(d, on) {
  if (on && !d.shared) d.share = token();
  d.shared = Boolean(on);
  save();
  return d;
}

/* ── 의견. 이름을 묻지 않고 어떤 처지에서 보았는지만 고른다 ── */
const VIEWS = ['함께 일하는 사람', '결정하는 사람', '손님 입장', '그 밖'];
function comment(d, b) {
  const text = line(b.text, 500, true);
  if (!text) return { error: '의견을 적어 주세요.' };
  if (d.comments.length >= MAX.comments) return { error: '의견이 가득 찼습니다. 시안을 만든 분께 직접 알려 주세요.' };
  const doc = docOf(d);
  const s = doc.sections.find((x) => x.id === b.section);
  d.comments.push({
    id: nextId(d.comments),
    text,
    view: VIEWS.includes(b.view) ? b.view : VIEWS[3],
    where: s ? nameOf(s.kind, doc.trade) : '',
    section: s ? s.id : '',
    done: false,
    at: new Date().toISOString(),
  });
  save();
  return { ok: true };
}

/** 받은 의견을 반영했다고 표시하거나 지운다 */
function settle(d, b) {
  const c = d.comments.find((x) => x.id === Number(b.id));
  if (c && b.drop === true) d.comments = d.comments.filter((x) => x !== c);
  else if (c) c.done = b.done === true;
  if (c) save();
  return d.comments;
}

/* ── 오래된 시안과 쓰지 않는 사진 지우기 ── */
const keepDays = () => Math.max(3, Math.min(365, Math.round(Number(db().site.keep_days)) || 30));
function sweep() {
  const d = db();
  const days = d.settings.admin_pw_hash ? keepDays() : 1;
  const old = Date.now() - days * DAY;
  const before = d.drafts.length;
  d.drafts = d.drafts.filter((x) => x.sample || Date.parse(x.updated_at) > old);
  if (!d.settings.admin_pw_hash)
    d.orders = d.orders.filter(
      (o) => !o.vid || Date.parse(o.created_at) > old,
    ); /* 예시 화면에서 해 본 의뢰는 하루만 둔다 */
  const gone = before - d.drafts.length;
  if (gone) save();
  const used = new Set([
    ...d.drafts.flatMap((x) => Object.values(x.docs || {}).flatMap(photosIn)),
    ...d.orders.flatMap((o) => [o.doc, ...(o.before || []).map((x) => x.doc)].filter(Boolean).flatMap(photosIn)),
  ]);
  try {
    const dir = path.join(info().dir, 'uploads');
    for (const f of fs.readdirSync(dir))
      if (!used.has(`/uploads/${f}`) && fs.statSync(path.join(dir, f)).mtimeMs < Date.now() - DAY)
        fs.unlinkSync(path.join(dir, f));
  } catch {
    /* 올린 사진이 아직 없다 */
  }
  return gone;
}

module.exports = {
  MAX,
  VIEWS,
  BASE,
  tradesOn,
  questionsOn,
  byToken,
  byShare,
  mine,
  docOf,
  limit,
  left,
  create,
  answer,
  choose,
  settle,
  answersText,
  methodsOf,
  update,
  touch,
  share,
  comment,
  keepDays,
  sweep,
  token,
};
