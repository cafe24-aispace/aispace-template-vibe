/**
 * 업종 모음. 업종을 하나 더하려면 옆의 파일을 복사해 고치고 아래 목록에 이름을 넣는다.
 * 관리 화면의 "업종"에서 보여 줄 것을 고른다.
 */
const NAMES = [
  'cafe',
  'beauty',
  'clinic',
  'academy',
  'interior',
  'stay',
  'shop',
  'event',
  'popup',
  'exhibit',
  'seminar',
  'guide',
  'recruit',
  'training',
  'gathering',
];
const INFO = '상호, 대표자, 사업자등록번호를 넣는 자리입니다.';
const REVIEWS = [
  '여기에 실제 후기를 넣습니다. 받은 글을 그대로 옮기면 됩니다.',
  '두 번째 후기가 들어갈 자리입니다.',
  '세 번째 후기가 들어갈 자리입니다.',
];
const BY = '남긴 분';
const PHONE = '010-0000-0000';

const TRADES = {};
for (const key of NAMES) {
  const t = require(`./${key}`);
  const files = Object.keys(t.photos);
  TRADES[key] = {
    ...t,
    key,
    info: t.info || INFO,
    stepsNav: t.steps.nav,
    visitNav: t.visit.nav,
    photos: files.map((f) => `/img/${f}.webp`),
    pics: t.pics.map((f) => `/img/${f}.webp`),
  };
}
/** 사진 주소마다 설명 한 줄. 화면을 읽어 주는 프로그램이 쓴다 */
const ALT = Object.fromEntries(
  NAMES.flatMap((k) => Object.entries(require(`./${k}`).photos).map(([f, alt]) => [`/img/${f}.webp`, alt])),
);

/* ── 예시로 넣은 글인지 알아본다. 고객이 고친 글만 가려 제작 지시서에 적을 때 쓴다 ── */
const SAMPLES = new Set([INFO, BY, PHONE, ...REVIEWS, ...Object.values(ALT)]);
(function collect(v) {
  if (typeof v === 'string') SAMPLES.add(v);
  else if (v && typeof v === 'object') Object.values(v).forEach(collect);
})(TRADES);
const isSample = (text) => SAMPLES.has(String(text));

module.exports = { TRADES, ALT, REVIEWS, BY, PHONE, isSample };
