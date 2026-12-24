/** 제작 지시서. 의뢰 내용과 시안의 구성, 고객이 직접 고친 글을 마크다운 한 장으로 적는다 */
const { db } = require('./store');
const { layoutOf, nameOf, texts, photosIn } = require('./sections');
const { PALETTES, FONTS, LOOKS } = require('./looks');
const { isSample } = require('./trades');
const { answersText } = require('./drafts');
const { statusName } = require('./orders');
const { when } = require('./html');

/* 고객이 적은 글이 제목이나 표, 링크로 바뀌지 않게 한다 */
const plain = (v) =>
  String(v || '')
    .replace(/[\\`*_[\]<>#|]/g, (c) => `\\${c}`)
    .replace(/\s*\n\s*/g, ' / ');
const table = (rows) => rows.map(([a, b]) => `| ${plain(a)} | ${plain(b)} |`).join('\n');

/** 고객이 고친 글, 아직 예시 그대로라 실제 값을 받아야 하는 글로 나눈다. 질문에 답한 말은 이미 따로 적으므로 고친 글에서 뺀다 */
function sortTexts({ doc, answers }) {
  const list = texts(doc);
  const said = new Set([doc.name, answers.name, answers.when, answers.focus]);
  return {
    own: list.filter((x) => !isSample(x.text) && !said.has(x.text)),
    ask: list.filter((x) => x.fact && isSample(x.text)),
  };
}

function brief(o) {
  const s = db().site;
  const doc = o.doc;
  const p = PALETTES[doc.palette];
  const f = FONTS[doc.fonts];
  const { own, ask } = sortTexts(o);
  const url = s.name && db().settings.base_url ? `${db().settings.base_url}/v/o/${o.token}` : '';
  const out = [
    `# ${plain(doc.name)} 제작 지시서`,
    '',
    `${s.name}, ${when(o.created_at)}에 받은 ${s.word}입니다. 지금 상태는 "${statusName(o.status)}"입니다.${url ? ` 시안: ${url}` : ''}`,
    '',
    `## ${s.word}한 분`,
    '',
    '| 항목 | 내용 |',
    '|---|---|',
    table([
      ['이름', o.name],
      ['연락처', o.phone],
      ['원하는 날', o.date || '정하지 않음'],
      ...db().asks.map((a) => [a.label, o.fields[a.key] || '적지 않음']),
    ]),
    '',
    ...(o.wish ? ['하고 싶은 말:', '', ...o.wish.split('\n').map((x) => `> ${plain(x)}`), ''] : []),
    '## 답한 내용',
    '',
    '| 물은 것 | 답 |',
    '|---|---|',
    table(answersText(o.answers).map((x) => [x.q, x.a])),
    '',
    '## 모양',
    '',
    '| 항목 | 값 |',
    '|---|---|',
    table([
      ['바탕이 된 시안', LOOKS[doc.look].name],
      ['색', `${p.name}: 바탕 ${p.bg}, 글자 ${p.ink}, 강조 ${p.ac}, 짙은 바탕 ${p.deep}`],
      ['글꼴', f.name],
    ]),
    '',
    '## 직접 고친 글',
    '',
    ...(own.length
      ? own.map((x) => `- ${x.label}: ${plain(x.text)}`)
      : ['고친 글이 없습니다. 모두 예시로 넣은 글입니다.']),
    '',
    '## 실제 내용을 받아야 하는 곳',
    '',
    ...(ask.length
      ? [
          `아래는 아직 예시 그대로입니다. ${db().site.who}에게 확인해 주세요.`,
          '',
          ...ask.map((x) => `- [ ] ${x.label}: ${plain(x.text)}`),
        ]
      : ['모두 채웠습니다.']),
    '',
    '## 구역과 순서',
    '',
    ...doc.sections.map((x, i) => `${i + 1}. ${nameOf(x.kind, doc.trade)}, 배치: ${layoutOf(x.kind, x.layout).name}`),
    '',
    '## 넣을 글',
    '',
    ...doc.sections.flatMap((x) => {
      const list = texts({ trade: doc.trade, sections: [x] });
      return list.length
        ? [
            `### ${nameOf(x.kind, doc.trade)}`,
            '',
            ...list.map((y) => `- ${y.label.split(', ').at(-1)}: ${plain(y.text)}`),
            '',
          ]
        : [];
    }),
    '## 사진',
    '',
    ...photosIn(doc).map((u) => `- ${u.startsWith('/uploads/') ? '고객이 올린 사진' : '예시 사진'}: ${u}`),
    '',
    ...(o.comments.length
      ? [
          '## 함께 본 분들의 의견',
          '',
          ...o.comments.map(
            (c) => `- ${c.view}${c.where ? `, ${c.where}` : ''}${c.done ? ' (반영함)' : ''}: ${plain(c.text)}`,
          ),
          '',
        ]
      : []),
    ...(o.memo ? ['## 우리끼리 적은 메모', '', ...o.memo.split('\n').map((x) => `> ${plain(x)}`), ''] : []),
  ];
  return out.join('\n');
}

module.exports = { brief, sortTexts };
