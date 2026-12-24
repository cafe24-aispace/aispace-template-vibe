/** 손님에게 받는 항목. 개인정보 동의 문구와 처음 준비 화면이 같은 목록을 쓴다 */
const must = (label) => ({ label, required: true });
const own = (list) => list.map((f) => ({ label: f.label, required: f.required }));
const order = (asks) => [
  must('이름'),
  must('연락처'),
  ...own(asks),
  { label: '원하는 날' },
  { label: '하고 싶은 말' },
  must('시안에 적은 글과 올린 사진'),
];

/** "필수: 이름, 연락처 / 선택: 원하는 날" */
const text = (items) =>
  [
    ['필수', items.filter((x) => x.required)],
    ['선택', items.filter((x) => !x.required)],
  ]
    .filter(([, list]) => list.length)
    .map(([name, list]) => `${name}: ${list.map((x) => x.label).join(', ')}`)
    .join(' / ');

module.exports = { order, text };
