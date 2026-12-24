/** 고객이 보는 화면: 첫 화면, 질문, 시안 고르기, 고치기, 보여 주기, 의뢰하기, 진행 상황. 처음 준비와 로그인도 여기에 있다 */
const { db } = require('./store');
const H = require('./html');
const drafts = require('./drafts');
const orders = require('./orders');
const { KINDS, layoutOf, nameOf } = require('./sections');
const { PALETTES, FONTS, LOOKS, MOODS } = require('./looks');
const { TRADES } = require('./trades');
const { MIDDLE, pick: pickLooks, cleanAnswers } = require('./compose');
const writer = require('./writer');
const seed = require('./seed');
const collect = require('./collect');
const { SAMPLE } = require('./privacy');

const { esc, nl2br, site, frame, icon, json, wire, josa } = H;
let privacy = null;
const use = (p) => {
  privacy = p;
};

const HONEY =
  '<div class="hp" aria-hidden="true"><label>비워 두세요 <input name="site_url" tabindex="-1" autocomplete="off"></label></div>';
const colors = (key) =>
  ['bg', 'alt', 'ac', 'deep'].map((k) => `<i style="background:${PALETTES[key][k]}"></i>`).join('');
const chips = (key) => `<span class="chips" aria-hidden="true">${colors(key)}</span>`;
/** PC 폭과 휴대전화 폭을 바꾸는 단추 */
/* read 는 읽거나 고치는 화면. 휴대전화로 열면 처음부터 휴대전화 폭으로 보인다 */
const widthSwitch = (target, read) =>
  `<div class="seg" role="group" aria-label="보는 폭" data-width="${target}"${read ? ' data-read' : ''}><button type="button" data-w="1280" aria-pressed="true">${icon('pc')}<span>PC</span></button><button type="button" data-w="390" aria-pressed="false">${icon('phone')}<span>휴대전화</span></button></div>`;

/* ── 첫 화면. 왼쪽에서 업종과 이름을 정하면 오른쪽 작업대의 시안이 바뀐다 ── */
const lookUrl = (trade, i, more = {}) =>
  `/v/look?${new URLSearchParams({ trade, mood: TRADES[trade].mood, sections: TRADES[trade].sections.join(','), i, ...more })}`;
function home(mine) {
  const s = db().site;
  const on = drafts.tradesOn();
  const first = on[0];
  const looks = pickLooks(cleanAnswers({ trade: first, mood: TRADES[first].mood }));
  const shot = (i, cls, width) =>
    `<figure class="${cls}">${frame(lookUrl(first, i), `${TRADES[first].sample} 시안 ${i + 1}`, { width })}<figcaption>${LOOKS[looks[i].look].name}</figcaption></figure>`;
  const names = Object.fromEntries(
    on.map((k) => [k, pickLooks(cleanAnswers({ trade: k, mood: TRADES[k].mood })).map((x) => LOOKS[x.look].name)]),
  );
  return site(
    s.service,
    `<div class="home"><div class="lead">
      <h1>${nl2br(s.headline)}</h1><p class="sub">${esc(s.sub)}</p>
      ${
        mine.length
          ? `<div class="again"><h2>이어서 고치기</h2>
        <ul>${mine.map((d) => `<li><a href="${d.picked ? '/edit/' : '/pick/'}${d.token}"><b>${esc(drafts.docOf(d).name)}</b><span>${esc(TRADES[d.answers.trade].name)}, ${H.ago(d.updated_at)}</span></a></li>`).join('')}</ul></div>`
          : ''
      }
      <form action="/make" method="GET" id="begin">
        <fieldset class="trades">
        <legend>${esc(ask('trade').q)}</legend>${on.map((k, i) => `<label><input type="radio" name="t" value="${k}"${i ? '' : ' checked'}><span>${esc(TRADES[k].name)}</span></label>`).join('')}</fieldset>
        <div class="field">
        <label for="nm">${esc(ask('name').q)}</label><input id="nm" name="name" maxlength="24" autocomplete="off" placeholder="${esc(TRADES[first].sample)}"></div>
        <button class="btn btn-primary btn-lg">다음 질문으로</button>
        <p class="hint">가입하지 않아도 됩니다. ${s.keep_days ? `만든 시안은 마지막으로 고친 날부터 ${drafts.keepDays()}일 동안 보관합니다.` : ''}</p>
      </form></div>
    <div class="desk" id="desk" aria-label="만들어지는 시안의 예">${shot(0, 'd1', 1280)}${shot(1, 'd2', 390)}${shot(2, 'd3', 1280)}</div></div>
    ${json('data', { names, trades: Object.fromEntries(on.map((k) => [k, { sample: TRADES[k].sample, url: [0, 1, 2].map((i) => lookUrl(k, i)) }])) })}`,
    { js: ['make.js'], cls: 'p-home' },
  );
}
const ask = (key) => db().questions.find((q) => q.key === key) || { q: '', hint: '' };

/* ── 질문. 스크립트가 없으면 한 장의 긴 양식으로 보인다 ── */
function make(a, { draft = null, err = '', mine = [], chosen = false } = {}) {
  const on = drafts.tradesOn();
  const list = drafts.questionsOn();
  const methods = drafts.methodsOf();
  const t = TRADES[a.trade];
  const focusList = (trade) => TRADES[trade].focus.map((f) => ({ label: f.label, title: f.a.replace('\n', ' ') }));
  const own = a.focus && !t.focus.some((f) => f.label === a.focus);
  const option = (name, value, label, hint, checked, type = 'radio', extra = '') =>
    `<label class="opt"><input type="${type}" name="${name}" value="${esc(value)}"${checked ? ' checked' : ''}>${extra}<span><b>${esc(label)}</b>${hint ? `<small>${esc(hint)}</small>` : ''}</span></label>`;
  const body = {
    trade: () =>
      `<div class="opts two">${on.map((k) => option('trade', k, TRADES[k].name, '', k === a.trade)).join('')}</div>`,
    name: () =>
      `<input name="name" maxlength="24" value="${esc(a.name)}" placeholder="${esc(t.sample)}" autocomplete="off" aria-label="${esc(ask('name').q)}">`,
    when: () =>
      `<input name="when" maxlength="50" value="${esc(a.when)}" placeholder="${esc((t.facts[0] || [])[1] || '')}" autocomplete="off" aria-label="${esc(ask('when').q)}">`,
    focus: () =>
      `<div class="opts" id="focus">${focusList(a.trade)
        .map((f, i) => option('focus', f.label, f.label, f.title, a.focus ? a.focus === f.label : !i))
        .join(
          '',
        )}${option('focus', '직접', '다른 것을 적겠습니다', '', own)}</div><input name="focus_own" maxlength="40" value="${own ? esc(a.focus) : ''}" placeholder="예: 새로 문 연 이층 자리" aria-label="보여 주고 싶은 것" autocomplete="off">`,
    mood: () =>
      `<div class="opts" id="moods">${Object.entries(MOODS)
        .map(([k, m]) =>
          option(
            'mood',
            k,
            m.name,
            m.hint,
            k === a.mood,
            'radio',
            `<i class="sw3" data-mood="${k}">${pickLooks({ ...a, mood: k })
              .map((x) => chips(x.palette))
              .join('')}</i>`,
          ),
        )
        .join('')}</div>`,
    sections: () =>
      `<div class="opts two" id="parts">${MIDDLE.map((k) => option('sections', k, nameOf(k, a.trade), '', a.sections.includes(k), 'checkbox', wire(KINDS[k].layouts[0].wire))).join('')}</div>`,
    contact: () =>
      `<div class="opts">${Object.entries(methods)
        .map(([k, m]) => option('method', k, m.name, m.hint, k === a.method))
        .join('')}</div>`,
  };
  const other = (q) =>
    q.type === 'select'
      ? `<div class="opts">${q.options.map((o) => option(q.key, o, o, '', a.extra[q.key] === o)).join('')}</div>`
      : `<input name="${q.key}" maxlength="200" value="${esc(a.extra[q.key])}" autocomplete="off" aria-label="${esc(q.q)}">`;
  /* 날짜는 이름과 한 화면에서 묻는다. 질문 수가 늘지 않게 하려는 것이다 */
  const when = list.find((q) => q.key === 'when');
  const also = when
    ? `<div class="also"><b>${esc(when.q)}</b>${when.hint ? `<p class="hint">${esc(when.hint)}</p>` : ''}${body.when()}</div>`
    : '';
  const steps = list
    .filter((q) => q !== when)
    .map(
      (q) =>
        `<fieldset class="step" data-key="${q.key}"${q.required ? ' data-need' : ''}>
          <legend>${esc(q.q)}</legend>${q.hint ? `<p class="hint">${esc(q.hint)}</p>` : ''}${body[q.key] ? body[q.key]() : other(q)}${q.key === 'name' ? also : ''}</fieldset>`,
    )
    .join('');
  const data = {
    chosen,
    draft: draft ? draft.token : '',
    trades: Object.fromEntries(
      on.map((k) => [
        k,
        {
          sample: TRADES[k].sample,
          nav: TRADES[k].nav,
          focus: focusList(k),
          sections: TRADES[k].sections,
          when: (TRADES[k].facts[0] || [])[1] || '',
          dated: Boolean(TRADES[k].dated),
          chips: Object.fromEntries(
            Object.keys(MOODS).map((m) => [
              m,
              pickLooks(cleanAnswers({ trade: k, mood: m })).map((x) =>
                ['bg', 'alt', 'ac', 'deep'].map((c) => PALETTES[x.palette][c]),
              ),
            ]),
          ),
        },
      ]),
    ),
  };
  return site(
    '시안 만들기',
    `<div class="split"><form class="asks" method="POST" action="/make" id="asks">
      ${draft ? `<input type="hidden" name="draft" value="${draft.token}">` : ''}
      <div class="prog" hidden><span id="count"></span><i><b id="bar"></b></i></div>
      ${H.say('', err)}${mine.length ? `<ul class="mine">${mine.map((d) => `<li><a href="${d.picked ? '/edit/' : '/pick/'}${d.token}">${esc(drafts.docOf(d).name)} 이어서 고치기</a></li>`).join('')}</ul>` : ''}
      <h1 class="sr">시안 만들기</h1>${steps}
      <div class="nav"><button type="button" class="btn" id="prev" hidden>이전</button><button type="button" class="btn btn-primary" id="next" hidden>다음</button><button class="btn btn-primary" id="done">시안 세 가지 보기</button></div>
    </form>
    <div class="desk one"><div class="look" id="look">${frame(`/v/look?${query(a)}`, '답에 맞춰 바뀌는 시안')}</div>
    <p class="cap">답을 바꾸면 시안이 바로 바뀝니다. 아직 저장하지 않았습니다.</p></div></div>${json('data', data)}`,
    { js: ['make.js'], cls: 'p-make', foot: false },
  );
}
const query = (a) =>
  new URLSearchParams({
    trade: a.trade,
    name: a.name,
    when: a.when,
    focus: a.focus,
    mood: a.mood,
    sections: a.sections.join(','),
    method: a.method,
  });

/* ── 시안 세 가지 ── */
function pick(d) {
  const looks = pickLooks(d.answers);
  const col = (x, i) => {
    const L = LOOKS[x.look];
    return `<article class="cand">${frame(`/v/${d.token}/${i}`, `시안 ${i + 1}, ${L.name}`, { live: true })}
      <div class="info"><h2>${L.name}</h2><p>${L.note}</p><p class="spec">${chips(x.palette)}<span>${PALETTES[x.palette].name} 색, ${FONTS[L.fonts].name}</span></p>
      <form method="POST" action="/pick/${d.token}"><button class="btn btn-primary" name="cur" value="${i}">이 시안 고치기</button><a class="btn" href="/v/${d.token}/${i}" target="_blank" rel="noopener">크게 보기</a></form></div></article>`;
  };
  return site(
    '시안 고르기',
    `<div class="picks"><div class="ph"><div><h1>${esc(drafts.docOf(d, 0).name)} 시안 세 가지입니다</h1><p>고른 뒤에도 색과 글꼴, 배치를 바꿀 수 있고 나머지 두 시안으로 돌아올 수도 있습니다.</p></div>
      <div class="pa">${widthSwitch('.cand .fit')}${d.picked ? '' : `<a class="btn" href="/make?d=${d.token}">답 바꾸기</a>`}</div></div>
      <div class="cands">${looks.map(col).join('')}</div></div>`,
    { cls: 'p-pick' },
  );
}

/* ── 고치기 ── */
/** 고치기 화면의 스크립트가 쓰는 목록: 구역과 배치, 색, 글꼴 */
function catalog(d) {
  const t = TRADES[d.answers.trade];
  const kinds = Object.fromEntries(
    Object.entries(KINDS).map(([k, x]) => [
      k,
      {
        name: nameOf(k, d.answers.trade),
        fixed: Boolean(x.fixed),
        many: x.many || 1,
        item: x.item
          ? {
              max: x.item.max,
              photo: Boolean(x.item.photo),
              keys: Object.keys(x.item).filter((f) => Array.isArray(x.item[f])),
              first: Object.keys(x.item).find((f) => Array.isArray(x.item[f])),
            }
          : null,
        layouts: x.layouts.map(({ key, name, wire: w }) => ({ key, name, wire: w })),
      },
    ]),
  );
  return {
    kinds,
    middle: MIDDLE,
    palettes: Object.entries(PALETTES).map(([key, p]) => ({ key, name: p.name, c: [p.bg, p.alt, p.ac, p.deep] })),
    fonts: Object.entries(FONTS).map(([key, f]) => ({ key, name: f.name, head: f.head, weight: f.weight })),
    looks: pickLooks(d.answers).map((x) => LOOKS[x.look].name),
    photos: t.photos,
    methods: Object.fromEntries(Object.entries(drafts.methodsOf()).map(([k, m]) => [k, m.name])),
  };
}
function edit(d, { host }) {
  const s = db().site;
  const o = d.order_id && orders.byId(d.order_id);
  const locked = o && (o.status === 'make' || o.status === 'done');
  const send = !o
    ? `<a class="btn btn-primary" href="/order/${d.token}" id="send">이대로 ${esc(s.word)}하기</a>`
    : locked
      ? `<a class="btn btn-primary" href="/o/${o.token}">진행 상황 보기</a>`
      : `<form method="POST" action="/order/${d.token}" id="send"><button class="btn btn-primary" name="again" value="1">고친 시안 다시 보내기</button></form>`;
  const body = `<div class="ed" id="ed"><header class="et"><a class="ibtn" href="/pick/${d.token}" aria-label="시안 세 가지로 돌아가기">${icon('left')}</a>
      <b class="nm" id="title">${esc(drafts.docOf(d).name)}</b><span class="sv" id="saved" role="status">저장했습니다</span>
      <div class="hist"><button type="button" class="ibtn" id="undo" aria-label="되돌리기" disabled>${icon('undo')}</button><button type="button" class="ibtn" id="redo" aria-label="다시 하기" disabled>${icon('redo')}</button></div>
      ${widthSwitch('#stage .fit', true)}
      <div class="acts"><button type="button" class="btn" id="share">보여 주기</button>${s.allow_file ? `<a class="btn" href="/edit/${d.token}/file" id="file">파일로 받기</a>` : ''}${send}</div></header>
    <aside class="pn" id="panel" aria-label="고치기">
    <div class="tabs" role="tablist"><button type="button" role="tab" data-tab="parts" aria-selected="true">구역</button><button type="button" role="tab" data-tab="style" aria-selected="false">색과 글꼴</button><button type="button" role="tab" data-tab="notes" aria-selected="false">의견 <em id="noteN">${d.comments.length || ''}</em></button></div>
    <div class="pb" id="pbody"></div></aside>
    <main class="stage" id="main"><div id="stage">
    <div class="fit" data-fit="1280"><iframe id="page" src="/frame" title="고치는 시안" sandbox="allow-scripts"></iframe></div></div>
    <p class="cap" id="tip">글을 누르면 바로 고칠 수 있습니다. 사진을 누르면 다른 사진으로 바꿉니다.</p></main>
    <nav class="mb" aria-label="고치기 도구"><button type="button" data-tab="parts">구역</button><button type="button" data-tab="style">색과 글꼴</button><button type="button" data-tab="notes">의견</button></nav></div>
    <dialog id="photos" class="dlg"></dialog><dialog id="sharing" class="dlg"></dialog>
    ${json('data', {
      token: d.token,
      rev: d.rev,
      cur: d.cur,
      uploads: d.uploads,
      maxUploads: drafts.MAX.uploads,
      comments: d.comments,
      shared: d.shared,
      url: d.shared ? `${host}/s/${d.share}` : '',
      ai: writer.on() ? 'on' : H.claimed() ? '' : 'demo',
      aiNotice: writer.on() ? '적은 내용은 AI 모델로 보냅니다. 이름, 전화번호 같은 개인정보는 적지 마세요.' : '',
      sample: drafts.docOf(d),
      ...catalog(d),
    })}`;
  return H.layout(`${drafts.docOf(d).name} 고치기, ${s.name}`, body, {
    js: ['edit.js'],
    cls: 'p-edit',
    head: FONT_NAMES,
  });
}
/** 글꼴 이름을 그 글꼴로 보여 주려고 이름에 쓰인 글자만 불러온다 */
const FONT_NAMES = `<link rel="stylesheet" href="${esc(
  `https://fonts.googleapis.com/css2?${Object.values(FONTS)
    .flatMap((f) =>
      (/family=([^&]+)/.exec(f.css.at(f.css.length > 1 ? 1 : 0)) || []).slice(1).map((x) => `family=${x}`),
    )
    .filter((x, i, l) => l.indexOf(x) === i)
    .join('&')}&text=${encodeURIComponent(
    [
      ...new Set(
        Object.values(FONTS)
          .map((f) => f.name)
          .join(''),
      ),
    ].join(''),
  )}&display=swap`,
)}">`;
/** 고치기 창 안쪽의 빈 문서. 내용은 frame.js 가 부모 창에서 받아 넣는다 */
const frameDoc = () => `<!DOCTYPE html>
<html lang="ko"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>시안</title><style id="css"></style><script src="/frame.js?v=${H.VER}" defer></script></head><body>
<div id="root"></div></body></html>`;

/* ── 보여 주기. 주소를 받은 사람이 시안을 보고 의견을 남긴다 ── */
function shared(d, { sent = false, err = '', b = {} } = {}) {
  const doc = drafts.docOf(d);
  const where = doc.sections.filter((x) => x.kind !== 'head' && x.kind !== 'foot');
  const spot = (x) => nameOf(x.kind, doc.trade);
  const views = drafts.VIEWS;
  return site(
    `${doc.name} 시안`,
    `<div class="share"><div class="view"><div class="ph"><div><h1>${esc(doc.name)} 시안</h1><p>글과 사진 일부는 아직 예시입니다.</p></div>
      <div class="pa">${widthSwitch('.view .fit', true)}</div></div>${frame(`/v/s/${d.share}`, `${doc.name} 시안`, { live: true })}</div>
    <aside class="notes" id="notes"><h2>의견 남기기</h2>${H.say(sent ? '의견을 전했습니다. 고맙습니다.' : '', err)}
      <form method="POST" action="/s/${d.share}">${HONEY}
        <div class="field">
        <label for="sec">어느 부분인가요</label><select id="sec" name="section"><option value="">전체</option>${where.map((x) => `<option value="${x.id}"${b.section === x.id ? ' selected' : ''}>${esc(spot(x))}</option>`).join('')}</select></div>
        <div class="field">
        <label for="tx">의견</label><textarea id="tx" name="text" rows="4" maxlength="500" required placeholder="무엇을 어떻게 바꾸면 좋을지 적어 주세요.">${esc(b.text)}</textarea>
        <p class="hint">이름과 연락처는 적지 마세요. 이 주소를 아는 사람이 모두 볼 수 있습니다.</p></div>
        <fieldset class="field"><legend>어떤 자리에서 보셨나요</legend>
        <div class="rad">${views.map((v, i) => `<label><input type="radio" name="view" value="${v}"${(b.view || views[0]) === v || (!b.view && !i) ? ' checked' : ''}><span>${v}</span></label>`).join('')}</div></fieldset>
        <button class="btn btn-primary">의견 보내기</button></form>
      ${d.comments.length ? `<h2>받은 의견 ${d.comments.length}</h2><ul class="cm">${[...d.comments].reverse().map(note).join('')}</ul>` : ''}</aside></div>`,
    { cls: 'p-share' },
  );
}
const note = (c) =>
  `<li${c.done ? ' class="done"' : ''}><p>${nl2br(c.text)}</p><span>${[c.view, c.where, H.ago(c.at), c.done ? '반영함' : ''].filter(Boolean).map(esc).join(', ')}</span></li>`;

/* ── 의뢰하기 ── */
function order(d, b, err = '') {
  const s = db().site;
  const doc = drafts.docOf(d);
  const demo = !H.claimed();
  const closed = !demo && !privacy.open('order');
  const input = (f) => {
    const v = esc(b[f.key]);
    const need = f.required ? ' required' : '';
    if (f.type === 'select')
      return `<select id="${f.key}" name="${f.key}"${need}><option value="">골라 주세요</option>${f.options.map((o) => `<option${b[f.key] === o ? ' selected' : ''}>${esc(o)}</option>`).join('')}</select>`;
    if (f.type === 'long')
      return `<textarea id="${f.key}" name="${f.key}" rows="3" maxlength="1000"${need}>${v}</textarea>`;
    return `<input id="${f.key}" name="${f.key}" maxlength="200" value="${v}"${need} autocomplete="off">`;
  };
  const field = (id, label, control, need, hint = '') =>
    `<div class="field"><label for="${id}">${esc(label)}${need ? '' : ' <small>선택</small>'}</label>${control}${hint ? `<p class="hint">${esc(hint)}</p>` : ''}</div>`;
  const button = `<button class="btn btn-primary btn-lg">${demo ? `예시로 ${esc(s.word)}해 보기` : `${esc(s.word)} 보내기`}</button>`;
  const fields = closed
    ? ''
    : `
      <div class="two">${field('name', '이름', demo ? '<input id="name" value="김예시" disabled>' : `<input id="name" name="name" maxlength="30" required autocomplete="name" value="${esc(b.name)}">`, true)}
      ${field('phone', '연락처', demo ? '<input id="phone" value="010-0000-0000" disabled>' : `<input id="phone" name="phone" type="tel" maxlength="20" required autocomplete="tel" value="${esc(b.phone)}">`, true)}</div>
      <div class="two">${field('date', '원하는 날', `<input id="date" name="date" type="date" min="${H.today()}" value="${esc(b.date)}">`, false)}${db()
        .asks.slice(0, 1)
        .map((f) => field(f.key, f.label, input(f), f.required))
        .join('')}</div>
      ${db()
        .asks.slice(1)
        .map((f) => field(f.key, f.label, input(f), f.required))
        .join('')}
      ${field('wish', '하고 싶은 말', `<textarea id="wish" name="wish" rows="4" maxlength="1500">${esc(b.wish)}</textarea>`, false, '꼭 지켜야 하는 것이나 걱정되는 것이 있으면 적어 주세요.')}`;
  return site(
    `이대로 ${s.word}하기`,
    `<div class="ask2"><div class="shot">${frame(`/v/${d.token}/${d.cur}`, `${doc.name} 시안`)}<p class="cap">지금 보이는 시안이 그대로 전달됩니다. 보낸 뒤에도 제작을 시작하기 전까지는 고쳐서 다시 보낼 수 있습니다.</p></div>
    <form method="POST" action="/order/${d.token}"><h1>이 시안으로 ${esc(s.word)}하기</h1><p class="sub">${esc(s.after)}</p>${H.say('', err)}
      ${demo ? `<div class="note"><b>예시로 해 보는 ${esc(s.word)}입니다.</b> 이름과 연락처는 받지 않고 미리 채워 둔 값을 씁니다. 하루 뒤에 지웁니다.</div>` : ''}${HONEY}${fields}
      ${demo ? button : privacy.box('order', button)}<p class="back"><a href="/edit/${d.token}">시안을 더 고치기</a></p></form></div>`,
    { cls: 'p-order' },
  );
}

/* ── 진행 상황. 의뢰한 분이 언제든 열어 보는 주소 ── */
function progress(o, { sent = false, draft = null } = {}) {
  const s = db().site;
  const at = orders.ORDER.indexOf(o.status);
  const locked = o.status === 'make' || o.status === 'done';
  const title = [
    `${josa(s.word, '을', '를')} 잘 받았습니다`,
    '살펴보고 있습니다',
    '만들고 있습니다',
    '모두 마쳤습니다',
  ][at];
  return site(
    `${o.doc.name} 진행 상황`,
    `<div class="ask2"><div class="shot">${frame(`/v/o/${o.token}`, `${o.doc.name} 시안`, { live: true })}
      <p class="cap">${H.when(o.created_at)}에 보내신 시안입니다. <a href="/v/o/${o.token}" target="_blank" rel="noopener">크게 보기</a></p></div>
    <div class="prg">
    <h1>${title}</h1>${sent ? `<div class="note note-ok" role="status">보내신 시안을 보관했습니다. 이 주소를 저장해 두시면 진행 상황을 볼 수 있습니다.<button type="button" class="btn btn-sm" data-copy-url>이 주소 복사</button></div>` : ''}
      ${o.vid ? `<div class="note"><b>예시로 해 본 ${esc(s.word)}입니다.</b> 관리 화면의 <a href="/admin">${esc(s.box)}</a>에서 받는 쪽 화면을 볼 수 있습니다.</div>` : ''}
      <ol class="st">${orders.ORDER.map((k, i) => `<li${i === at ? ' aria-current="step"' : ''} class="${i < at ? 'past' : i === at ? 'now' : ''}"><span>${esc(i ? orders.statusName(k) : '받음')}</span></li>`).join('')}</ol>
      ${o.say ? `<div class="said"><h2>${esc(s.name)}에서 남긴 말</h2><p>${nl2br(o.say)}</p></div>` : `<p class="sub">${esc(s.after)}</p>`}
      <dl class="kv">
      <div><dt>시안</dt><dd>${esc(o.doc.name)}, ${esc(TRADES[o.doc.trade].name)}</dd></div>${o.date ? `<div><dt>원하는 날</dt><dd>${H.dateText(o.date)}</dd></div>` : ''}${db()
        .asks.filter((f) => o.fields[f.key])
        .map((f) => `<div><dt>${esc(f.label)}</dt><dd>${esc(o.fields[f.key])}</dd></div>`)
        .join(
          '',
        )}${o.wish ? `<div><dt>하고 싶은 말</dt><dd>${nl2br(o.wish)}</dd></div>` : ''}${s.contact ? `<div><dt>문의</dt><dd>${H.contactLink(s.contact)}</dd></div>` : ''}</dl>
      ${draft && !locked ? `<p><a class="btn" href="/edit/${draft.token}">시안 고치러 가기</a></p>` : ''}</div></div>`,
    { cls: 'p-order' },
  );
}

/* ── 처음 준비와 로그인 ── */
const radio = (name, value, label, hint, checked, extra = '') =>
  `<label class="opt"><input type="radio" name="${name}" value="${value}"${checked ? ' checked' : ''}${extra}><span><b>${esc(label)}</b>${hint ? `<small>${esc(hint)}</small>` : ''}</span></label>`;
function start(b, err = '') {
  const s = db().site;
  const kind = seed.KINDS[b.kind] ? b.kind : s.kind;
  const K = seed.KINDS[kind];
  const known = H.claimed(); /* 배포할 때 비밀번호를 이미 정했다 */
  const own = Object.values(seed.KINDS).some((x) => x.site.name === s.name) ? '' : s.name;
  const contact = Object.values(seed.KINDS).some((x) => x.site.contact === s.contact) ? '' : s.contact;
  const body = `<div class="doc"><h1>내 것으로 시작하기</h1><p class="sub">이 화면만 채우면 예시가 지워지고 내 이름으로 열립니다. 모두 나중에 바꿀 수 있습니다.</p>${H.say('', err)}
    <form method="POST" action="/start" id="start">
      <fieldset class="field"><legend>누가 쓰나요</legend><div class="opts">${Object.entries(seed.KINDS)
        .map(([k, x]) =>
          radio(
            'kind',
            k,
            x.title,
            x.hint,
            k === kind,
            ` data-pal="${x.palette}" data-purpose="${esc(x.purpose)}" data-keep="${esc(x.keep)}" data-items="${esc(collect.text(collect.order(x.asks)))}"`,
          ),
        )
        .join('')}</div></fieldset>
      <div class="two"><div class="field">
      <label for="name">회사나 팀 이름</label><input id="name" name="name" maxlength="40" required value="${esc(b.name ?? own)}" autocomplete="organization"></div>
      <div class="field">
      <label for="contact">문의 받을 곳</label><input id="contact" name="contact" maxlength="120" value="${esc(b.contact ?? contact)}" placeholder="전화번호, 메일 주소, 상담 페이지 주소"></div></div>
      ${
        known
          ? ''
          : `<div class="two"><div class="field">
            <label for="password">관리자 비밀번호</label><input id="password" name="password" type="password" minlength="8" required autocomplete="new-password">
            <p class="hint">8자 이상으로 정해 주세요. 잊으면 찾을 수 없습니다.</p></div>
      <div class="field"><label for="again">한 번 더</label><input id="again" name="again" type="password" minlength="8" required autocomplete="new-password"></div></div>`
      }
      <fieldset class="field"><legend>관리 화면과 버튼 색</legend><div class="pals">${Object.entries(H.PALETTES)
        .map(
          ([k, p]) =>
            `<label><input type="radio" name="palette" value="${k}"${(b.palette || s.palette) === k ? ' checked' : ''}><i style="background:${p.accent}"></i><span>${p.name}</span></label>`,
        )
        .join('')}</div></fieldset>
      <fieldset class="field agree"><legend>개인정보 동의 문구</legend><p class="hint"><strong>${SAMPLE}</strong> 의뢰 화면에는 아래 내용이 함께 보입니다. 확인 칸을 비워 두면 의뢰는 닫힌 채로 시작하고, 나중에 설정에서 열 수 있습니다.</p>
        <div class="field"><b>수집 항목</b><p id="items">${esc(collect.text(collect.order(K.asks)))}</p></div>
        <div class="two"><div class="field">
        <label for="purpose">이용 목적</label><input id="purpose" name="purpose" maxlength="300" value="${esc(b.purpose || K.purpose)}"></div><div class="field">
        <label for="keep">보유 기간</label><input id="keep" name="keep" maxlength="200" value="${esc(b.keep || K.keep)}"></div></div>
        <label class="ck"><input type="checkbox" name="agree" value="1"${b.agree === '1' ? ' checked' : ''}><span>문구를 확인했습니다. 바로 의뢰를 받겠습니다</span></label></fieldset>
      <button class="btn btn-primary btn-lg">이대로 시작하기</button></form></div>`;
  return site('내 것으로 시작하기', body, { cls: 'p-start' });
}
const login = (err = '') =>
  site(
    '로그인',
    `<div class="doc narrow"><h1>관리자 로그인</h1>${H.say('', err)}<form method="POST" action="/admin/login"><div class="field">
      <label for="password">비밀번호</label><input id="password" name="password" type="password" required autocomplete="current-password" autofocus></div><button class="btn btn-primary btn-lg">들어가기</button></form></div>`,
    { cls: 'p-start' },
  );
const lost = (title, text = '주소가 바뀌었거나 잘못 적혔습니다.') =>
  site(
    title,
    `<div class="doc narrow"><h1>${esc(title)}</h1><p class="sub">${esc(text)}</p><a class="btn btn-primary" href="/">처음으로 가기</a></div>`,
    { cls: 'p-start' },
  );

module.exports = {
  use,
  home,
  make,
  pick,
  edit,
  frame: frameDoc,
  shared,
  order,
  progress,
  start,
  login,
  lost,
  note,
  chips,
  widthSwitch,
};
