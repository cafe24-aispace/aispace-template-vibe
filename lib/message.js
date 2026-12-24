/**
 * 의뢰한 분께 알릴 말. 이 앱이 직접 보내지는 않는다.
 * 문구를 채워 두고, 운영자 휴대전화의 문자 앱을 열거나 복사해서 보낸다. "연락함"을 누르기 전에는 연락했다고 적지 않는다.
 */
const { db } = require('./store');
const { josa } = require('./html');

const digits = (v) => String(v || '').replace(/[^0-9+]/g, '');
const base = () => String(db().settings.base_url || ''); /* 관리자가 로그인할 때 적어 둔 우리 주소 */
const link = (o) => (base() ? `\n진행 상황: ${base()}/o/${o.token}` : '');
const what = (o) => `${o.doc.name} ${db().site.thing} 시안`;

const TEXT = {
  new: (o, s) =>
    `[${s.name}] ${o.name} 님, ${what(o)} ${josa(s.word, '을', '를')} 잘 받았습니다. 살펴보고 궁금한 점을 여쭙겠습니다.${link(o)}`,
  talk: (o, s) =>
    `[${s.name}] ${o.name} 님, 보내 주신 ${what(o)}을 살펴보았습니다. 이야기 나누기 편한 때를 알려 주세요.${link(o)}`,
  make: (o, s) => `[${s.name}] ${o.name} 님, ${what(o)}으로 제작을 시작했습니다.${link(o)}`,
  done: (o, s) =>
    `[${s.name}] ${o.name} 님, ${o.doc.name} ${s.thing} 제작을 마쳤습니다. 확인해 보시고 고칠 곳이 있으면 알려 주세요.${link(o)}`,
};
const text = (o, status = o.status) => (TEXT[status] || TEXT.new)(o, db().site);
/** 휴대전화에서 누르면 문자 앱이 받는 번호와 문구를 채운 채 열린다 */
const sms = (o, body = text(o)) => `sms:${digits(o.phone)}?&body=${encodeURIComponent(body)}`;

module.exports = { TEXT, digits, text, sms };
