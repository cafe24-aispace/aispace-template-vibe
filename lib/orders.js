/** 의뢰의 규칙: 받기, 상태 바꾸기, 연락 기록, 물어볼 항목 */
const { db, save, nextId } = require('./store');
const { line, clean } = require('./sections');
const { docOf, token } = require('./drafts');
const { digits } = require('./message');
const { today, josa } = require('./html');

const ORDER = ['new', 'talk', 'make', 'done'];
const statusName = (key) => db().site.status[key] || key;
const byToken = (t) => (/^[0-9a-f]{24}$/.test(t || '') ? db().orders.find((o) => o.token === t) : null);
const byId = (id) => db().orders.find((o) => o.id === Number(id));
const isDay = (v) => /^\d{4}-\d{2}-\d{2}$/.test(v || '') && !Number.isNaN(Date.parse(v));
const log = (o, what, who) => {
  o.history = o.history || [];
  o.history.unshift({ at: new Date().toISOString(), what, who });
  o.history.length = Math.min(o.history.length, 80);
};

/** 물은 항목에 대한 답을 확인한다. 고르는 항목은 있는 것만 받는다 */
function readFields(b) {
  const out = {};
  for (const f of db().asks) {
    const v = line(b[f.key], f.type === 'long' ? 1000 : 200, f.type === 'long');
    if (f.required && !v) return { error: `"${f.label}"을 채워 주세요.` };
    if (f.type === 'select' && v && !f.options.includes(v)) return { error: `"${f.label}"을 다시 골라 주세요.` };
    if (v) out[f.key] = v;
  }
  return { fields: out };
}

/** 지금 시안을 그대로 떠서 의뢰로 받는다. 같은 시안으로는 한 번만 받는다 */
function create(d, b, extra = {}) {
  if (d.order_id && byId(d.order_id)) return { order: byId(d.order_id), again: true };
  const name = line(b.name, 30);
  const phone = line(b.phone, 20);
  const wish = line(b.wish, 1500, true);
  if (!name) return { error: '이름을 적어 주세요.' };
  if (digits(phone).length < 9) return { error: '연락처를 숫자로 적어 주세요.' };
  if (b.date && (!isDay(b.date) || b.date < today())) return { error: '원하는 날은 오늘이나 그 뒤로 골라 주세요.' };
  const r = readFields(b);
  if (r.error) return r;
  const now = new Date().toISOString();
  const o = {
    id: nextId(db().orders),
    token: token(),
    draft_id: d.id,
    name,
    phone,
    date: b.date || '',
    fields: r.fields,
    wish,
    status: 'new',
    need: 'new',
    told: {},
    memo: '',
    say: '',
    answers: structuredClone(d.answers),
    doc: clean(structuredClone(docOf(d))),
    comments: structuredClone(d.comments),
    before: [],
    history: [],
    created_at: now,
    ...extra,
  };
  log(o, `${josa(db().site.word, '을', '를')} 받았습니다`, '고객');
  db().orders.push(o);
  d.order_id = o.id;
  save();
  return { order: o };
}
/** 의뢰한 뒤에 고친 시안을 다시 보낸다. 앞에 보낸 것도 세 번까지 남긴다 */
function resend(o, d) {
  if (o.status === 'make' || o.status === 'done')
    return { error: '제작이 시작되어 시안을 바꿀 수 없습니다. 바꿀 내용은 직접 알려 주세요.' };
  o.before = [{ at: new Date().toISOString(), doc: o.doc }, ...(o.before || [])].slice(0, 3);
  o.doc = clean(structuredClone(docOf(d)));
  o.comments = structuredClone(d.comments);
  o.need = o.need || 'new';
  log(o, '시안을 고쳐 다시 보냈습니다', '고객');
  save();
  return { order: o };
}

/** 앞말의 받침에 맞춰 "로"나 "으로"를 고른다 */
const toward = (word) => {
  const c = String(word).charCodeAt(String(word).length - 1) - 0xac00;
  const end = c >= 0 && c < 11172 ? c % 28 : 0;
  return end === 0 || end === 8 ? '로' : '으로';
};
function setStatus(o, status) {
  if (!ORDER.includes(status) || status === o.status) return false;
  const to = statusName(status);
  log(o, `${statusName(o.status)}에서 ${to}${toward(to)} 옮겼습니다`, '관리자');
  o.status = status;
  o.need = status;
  save();
  return true;
}
/** 연락했다고 표시한다. 이 단추를 누르기 전에는 어디에도 연락했다고 적지 않는다 */
function told(o) {
  const kind = o.need || o.status;
  o.told = { ...o.told, [kind]: new Date().toISOString() };
  o.need = '';
  log(o, `연락함 (${statusName(kind)} 안내)`, '관리자');
  save();
}

/** 의뢰를 지운다. 시안을 만든 분이 고치던 것은 남는다. 지운 수를 돌려준다 */
function drop(test) {
  const d = db();
  const gone = d.orders.filter((o) => test(o));
  d.orders = d.orders.filter((o) => !gone.includes(o));
  for (const o of gone) {
    const x = d.drafts.find((v) => v.order_id === o.id);
    if (x) delete x.order_id;
  }
  return gone.length;
}

const TYPES = { text: '한 줄', long: '여러 줄', select: '고르기' };
module.exports = { ORDER, TYPES, statusName, byToken, byId, create, resend, setStatus, told, log, isDay, drop };
