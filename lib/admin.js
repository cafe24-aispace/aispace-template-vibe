/** 관리 화면: 의뢰함, 의뢰 하나, 시안, 설정(회사와 화면, 업종, 묻는 것, AI, 백업). 요청 처리는 lib/manage.js 에 있다 */
const { db } = require('./store');
const H = require('./html');
const drafts = require('./drafts');
const orders = require('./orders');
const message = require('./message');
const qr = require('./qr');
const ai = require('./ai');
const { sortTexts } = require('./brief');
const { widthSwitch, chips, note } = require('./pages');
const { PALETTES, FONTS, LOOKS } = require('./looks');
const { TRADES } = require('./trades');

const { esc, nl2br, shell, admin, frame, say, empty, josa } = H;
let privacy = null;
const use = (p) => {
  privacy = p;
};

/** 예시 화면에서는 예시와 내가 해 본 것만, 시작한 뒤에는 실제로 받은 것만 보인다 */
const visible = (list, vid) =>
  H.claimed() ? list.filter((o) => !o.vid || !('need' in o)) : list.filter((o) => o.sample || (vid && o.vid === vid));
const pill = (o) => (o.need ? '<span class="pill pill-pending">연락 필요</span>' : '');
const day = (o) => (o.date ? H.dateText(o.date) : '날짜 미정');

/* ── 의뢰함 ── */
function box(vid) {
  const s = db().site;
  const list = visible(db().orders, vid).sort((a, b) => b.created_at.localeCompare(a.created_at));
  const card = (o) => {
    const mark = o.vid ? '<span class="pill">해 본 것</span>' : o.sample ? '<span class="pill">예시</span>' : '';
    return `<li><a class="oc" href="/admin/order/${o.id}">${frame(`/v/o/${o.token}`, `${o.doc.name} 시안`, { cls: 'thumb' })}
      <span class="ot"><b>${esc(o.doc.name)}</b>${mark}${pill(o)}</span>
      <span class="om">${esc(o.name)}, ${esc(TRADES[o.doc.trade].name)}</span><span class="om">${day(o)}${o.date ? '까지' : ''}, ${H.ago(o.created_at)}</span></a></li>`;
  };
  const col = (k) => {
    const mine = list.filter((o) => o.status === k);
    const show = k === 'done' ? mine.slice(0, 8) : mine;
    const none = k === 'new' ? `새로 온 ${josa(s.word, '이', '가')} 없습니다` : '없습니다';
    const rest = mine.length - show.length;
    return `<section class="col"><h2>${esc(orders.statusName(k))} <em>${mine.length}</em></h2>
      ${show.length ? `<ul>${show.map(card).join('')}</ul>` : `<p class="none">${none}</p>`}
      ${rest ? `<p class="none">나머지 ${rest}건은 <a href="/admin/data">CSV</a>로 볼 수 있습니다.</p>` : ''}</section>`;
  };
  const call = list.filter((o) => o.need).length;
  const soon = list.filter(
    (o) =>
      o.status !== 'done' &&
      o.date &&
      o.date <= new Date(Date.now() + 9 * 3600000 + 7 * 86400000).toISOString().slice(0, 10),
  ).length;
  const sum = [call ? `연락할 ${josa(s.word, '이', '가')} ${call}건` : '', soon ? `이레 안에 끝낼 것이 ${soon}건` : '']
    .filter(Boolean)
    .join(', ');
  const left =
    H.claimed() && !db().settings.started
      ? '<div class="note note-warn"><b>아직 예시가 들어 있습니다.</b> 한 화면만 채우면 내 이름으로 열립니다. <a href="/start">내 것으로 시작하기</a></div>'
      : '';
  return shell(
    s.box,
    `<div class="hd"><div><h1>${esc(s.box)}</h1><p class="muted">${sum ? `${sum} 있습니다.` : `받은 ${s.word} ${list.length}건`}</p></div></div>
    ${left}${H.claimed() ? privacy.alert() : ''}
    ${list.length ? `<div class="board">${orders.ORDER.map(col).join('')}</div>` : first()}`,
    { active: '/admin', wide: true, call },
  );
}
/** 아직 받은 것이 없을 때. 고객에게 알려 줄 주소와 QR 을 보인다 */
function first() {
  const s = db().site;
  const url = db().settings.base_url || '';
  return `<div class="first"><div>${empty(`아직 받은 ${josa(s.word, '이', '가')} 없습니다`, `아래 주소를 홈페이지나 명함, 채팅 상담에 넣어 두세요. ${josa(s.who, '이', '가')} 시안을 만들어 보내면 여기에 쌓입니다.`)}
    <div class="copy"><input id="addr" value="${esc(url)}/" readonly aria-label="알려 줄 주소"><button type="button" class="btn" data-copy="addr">주소 복사</button></div>
    <p><a class="btn btn-primary" href="/" target="_blank" rel="noopener">시안 직접 만들어 보기</a></p></div>
    ${url ? `<div class="qr">${qr.svg(`${url}/`)}<p class="hint">인쇄물에 넣을 QR</p></div>` : ''}</div>`;
}

/* ── 의뢰 하나. 왼쪽에 받은 시안, 오른쪽에 내용 ── */
function order(o, { msg = '', err = '', old = 0 } = {}) {
  const s = db().site;
  const kept = o.before || [];
  const rows = (list) =>
    `<dl class="kv">${list.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${v}</dd></div>`).join('')}</dl>`;
  const text = message.text(o, o.need || o.status);
  const { own, ask } = sortTexts(o);
  const src = `/v/o/${o.token}${old ? `?old=${old}` : ''}`;
  const told = Object.entries(o.told || {});
  const tag = o.sample ? '<span class="pill">예시</span>' : o.vid ? '<span class="pill">해 본 것</span>' : '';
  const stages = orders.ORDER.map(
    (k) => `<button name="status" value="${k}" aria-pressed="${k === o.status}">${esc(orders.statusName(k))}</button>`,
  ).join('');
  /* 고쳐서 다시 보냈으면 앞에 보낸 시안도 볼 수 있다 */
  const version = (n, label) =>
    `<a href="/admin/order/${o.id}${n ? `?old=${n}` : ''}"${old === n ? ' aria-current="true"' : ''}>${label}</a>`;
  const versions = kept.length
    ? `<span class="vers">${version(0, '마지막에 보낸 시안')}${kept.map((x, i) => version(i + 1, `${H.when(x.at)} 이전`)).join('')}</span>`
    : '';
  const contacts = [
    ['이름', esc(o.name)],
    ['연락처', H.contactLink(o.phone)],
  ];
  const calls = told.map(([k, at]) => `${esc(orders.statusName(k))} 안내, ${H.when(at)}`);
  if (calls.length) contacts.push(['연락한 때', calls.join('<br>')]);
  const asked = [
    ['원하는 날', day(o)],
    ...db().asks.map((f) => [f.label, esc(o.fields[f.key] || '적지 않음')]),
    ['하고 싶은 말', nl2br(o.wish || '없습니다')],
  ];
  const answered = drafts
    .answersText(o.answers)
    .filter((x) => x.key !== 'name')
    .map((x) => [x.q, esc(x.a)]);
  const edited = own.slice(0, 12).map((x) => `<li><span>${esc(x.label)}</span>${esc(x.text)}</li>`);
  const editedText = own.length
    ? `<ul class="own">${edited.join('')}</ul>${own.length > 12 ? '<p class="hint">나머지는 제작 지시서에 있습니다.</p>' : ''}`
    : '<p class="muted">글은 예시 그대로입니다.</p>';
  return shell(
    o.doc.name,
    `<p class="crumb"><a href="/admin">${esc(s.box)}</a></p>
    <div class="hd"><div><h1>${esc(o.doc.name)} ${tag}</h1><p class="muted">${esc(TRADES[o.doc.trade].name)}, ${H.when(o.created_at)}에 받았습니다.</p></div>
      <form method="POST" action="/admin/order/${o.id}/status" class="seg" role="group" aria-label="진행 단계">${stages}</form></div>
    ${say(msg, err)}
    <div class="deal"><div class="left">
    <div class="lh">${widthSwitch('.left .fit')}<a class="btn btn-sm" href="${src}" target="_blank" rel="noopener">새 창에서 보기</a>${versions}</div>
      ${frame(src, `${o.doc.name} 시안`, { live: true, cls: 'tall' })}
      <p class="hint">${chips(o.doc.palette)} ${PALETTES[o.doc.palette].name} 색, ${FONTS[o.doc.fonts].name}, "${LOOKS[o.doc.look].name}" 시안에서 시작했습니다.</p></div>
    <div class="right">
      <section><h2>연락</h2>
        ${rows(contacts)}
        <div class="field">
        <label for="msg">보낼 문구${o.need ? ' <span class="pill pill-pending">아직 연락하지 않음</span>' : ''}</label><textarea id="msg" rows="4">${esc(text)}</textarea>
        <p class="hint">이 앱이 대신 보내지 않습니다. 문자 앱으로 열거나 복사해서 보낸 뒤 "연락함"을 눌러 주세요.</p></div>
        <div class="row"><a class="btn" href="${esc(message.sms(o, text))}" data-sms="msg">문자 앱으로 열기</a><button type="button" class="btn" data-copy="msg">문구 복사</button>
        <form method="POST" action="/admin/order/${o.id}/told"><button class="btn${o.need ? ' btn-primary' : ''}"${o.need ? '' : ' disabled'}>연락함</button></form></div></section>
      <section><h2>${esc(s.word)} 내용</h2>${rows(asked)}</section>
      <section><h2>질문에 답한 내용</h2>${rows(answered)}</section>
      <section><h2>직접 고친 글 ${own.length}곳</h2>${editedText}
        ${ask.length ? `<p class="hint">가격, 시간, 주소처럼 실제 값을 받아야 하는 곳이 ${ask.length}군데 남았습니다. 제작 지시서에 목록이 있습니다.</p>` : ''}</section>
      ${o.comments.length ? `<section><h2>함께 본 분들의 의견 ${o.comments.length}</h2><ul class="cm">${o.comments.map(note).join('')}</ul></section>` : ''}
      <section><h2>적어 두기</h2><form method="POST" action="/admin/order/${o.id}/memo">
        <div class="field"><label for="memo">우리끼리 보는 메모</label><textarea id="memo" name="memo" rows="3" maxlength="2000">${esc(o.memo)}</textarea></div>
        <div class="field"><label for="saying">${esc(db().site.who)}에게 보이는 말</label><textarea id="saying" name="say" rows="2" maxlength="500">${esc(o.say)}</textarea>
        <p class="hint">${esc(josa(db().site.who, '이', '가'))} 여는 <a href="/o/${o.token}" target="_blank" rel="noopener">진행 상황 화면</a>에 바로 나옵니다.</p></div>
        <button class="btn btn-primary">저장</button></form></section>
      <section><h2>내려받기</h2>
      <div class="row"><a class="btn" href="/admin/order/${o.id}/brief">제작 지시서 받기</a><a class="btn" href="/admin/order/${o.id}/file">시안 HTML 받기</a></div>
      <p class="hint">지시서는 마크다운(.md) 파일입니다. ${esc(db().site.word)} 내용, 고친 글, 받아야 할 값, 구역 순서가 들어 있습니다.</p></section>
      <section><h2>지나온 일</h2><ul class="log">${(o.history || []).map((x) => `<li><span>${H.when(x.at)}</span>${esc(x.what)}</li>`).join('')}</ul>
        ${o.sample || o.vid ? '' : `<p class="hint">${esc(privacy.agreedText(o))}</p><div class="row end">${privacy.dropButton('order', o.id, '/admin')}</div>`}</section>
    </div></div>`,
    { active: '/admin', wide: true },
  );
}

/* ── 의뢰하지 않은 시안 ── */
function draftList(vid, msg = '') {
  const s = db().site;
  const list = visible(db().drafts, vid)
    .filter((d) => !d.order_id)
    .sort((a, b) => b.updated_at.localeCompare(a.updated_at));
  const by = Object.entries(
    list.reduce((n, d) => ({ ...n, [d.answers.trade]: (n[d.answers.trade] || 0) + 1 }), {}),
  ).sort((a, b) => b[1] - a[1]);
  const top = Math.max(5, by.length ? by[0][1] : 0); /* 한두 개일 때 막대가 꽉 차 보이지 않게 */
  const card = (d) => {
    const { name, look } = drafts.docOf(d);
    return `<li class="dc">${frame(`/admin/draft/${d.id}`, `${name} 시안`, { cls: 'thumb' })}<b>${esc(d.answers.name || '이름을 적지 않음')}</b>
    <span class="om">${esc(TRADES[d.answers.trade].name)}, ${H.ago(d.updated_at)}</span>
    <span class="om">${d.picked ? `"${LOOKS[look].name}" 시안을 고치는 중` : '세 가지를 보고 고르지 않음'}</span></li>`;
  };
  return shell(
    '시안',
    `<div class="hd"><div><h1>아직 ${josa(s.word, '이', '가')} 아닌 시안 ${list.length}개</h1><p class="muted">만들어 보기만 한 시안입니다. 연락처를 받지 않으므로 누가 만들었는지는 알 수 없습니다.</p></div></div>${say(msg)}
    ${
      list.length
        ? `<div class="stat"><h2>${esc(s.sort)}</h2>
          <dl>${by.map(([k, n]) => `<div><dt>${esc(TRADES[k].name)}</dt><dd><i style="width:${Math.round((n / top) * 100)}%"></i><span>${n}</span></dd></div>`).join('')}</dl></div>
    <ul class="dl">${list.slice(0, 24).map(card).join('')}</ul>${list.length > 24 ? `<p class="hint">가장 최근 24개만 보입니다.</p>` : ''}`
        : empty('만들다 만 시안이 없습니다', `${josa(s.who, '이', '가')} 시안을 만들면 여기에 보입니다.`)
    }
    <p class="muted keep">마지막으로 고친 날부터 ${drafts.keepDays()}일이 지나면 시안과 올린 사진을 함께 지웁니다. ${esc(josa(s.word, '으로', '로'))} 받은 시안은 지우지 않습니다. <a href="/admin/settings#keep">기간 바꾸기</a></p>`,
    { active: '/admin/drafts', wide: true },
  );
}

/* ── 설정 ── */
const text = (key, label, value, max, hint = '', area = false) =>
  `<div class="field">
    <label for="${key}">${label}</label>${area ? `<textarea id="${key}" name="${key}" rows="${area}" maxlength="${max}">${esc(value)}</textarea>` : `<input id="${key}" name="${key}" maxlength="${max}" value="${esc(value)}">`}${hint ? `<p class="hint">${hint}</p>` : ''}</div>`;
function settings(msg, err) {
  const s = db().site;
  return admin(
    '설정',
    `${say(msg, err)}<form method="POST" action="/admin/settings" class="stack"><div class="card"><h2 class="card-title">회사와 첫 화면</h2>
      <div class="two">${text('name', '회사나 팀 이름', s.name, 40)}${text('service', '서비스 이름', s.service, 40)}</div>
      ${text('headline', '첫 화면 문구', s.headline, 80, '줄을 바꾸면 화면에서도 바뀝니다.', 2)}${text('sub', '문구 아래 설명', s.sub, 200, '', 2)}
      <div class="two">${text('contact', '문의 받을 곳', s.contact, 120, '전화번호, 메일 주소, 상담 페이지 주소를 적으면 누를 수 있게 됩니다.')}${text('after', `${esc(josa(s.word, '을', '를'))} 받은 뒤 안내`, s.after, 200, `${s.word} 화면과 진행 상황 화면에 보입니다.`)}</div>
      <fieldset class="field"><legend>색</legend><div class="pals">${Object.entries(H.PALETTES)
        .map(
          ([k, p]) =>
            `<label><input type="radio" name="palette" value="${k}"${s.palette === k ? ' checked' : ''}><i style="background:${p.accent}"></i><span>${p.name}</span></label>`,
        )
        .join('')}</div></fieldset></div>
      <div class="card" id="keep"><h2 class="card-title">시안</h2><div class="two">
        <div class="field"><label for="limit">한 사람이 만들 수 있는 시안</label><input id="limit" name="limit" type="number" min="1" max="50" value="${drafts.limit()}">
        <p class="hint">1개부터 50개까지. 쿠키로 구분하므로 다른 기기에서는 다시 만들 수 있습니다.</p></div>
        <div class="field">
        <label for="keep_days">${esc(s.word)}하지 않은 시안을 두는 날</label><input id="keep_days" name="keep_days" type="number" min="3" max="365" value="${drafts.keepDays()}">
        <p class="hint">마지막으로 고친 날부터 셉니다. 3일부터 365일까지.</p></div></div>
        <label class="ck"><input type="checkbox" name="allow_file" value="1"${s.allow_file ? ' checked' : ''}><span>${esc(josa(s.who, '이', '가'))} 시안을 HTML 파일로 받을 수 있습니다</span></label></div>
      <div><button class="btn btn-primary">저장</button></div></form>`,
    '/admin/settings',
  );
}
function trades(msg, err) {
  const s = db().site;
  const on = s.trades;
  return admin(
    s.sort,
    `${say(msg, err)}<form method="POST" action="/admin/trades" class="stack"><div class="card"><h2 class="card-title">시안을 만들 때 고를 수 있는 ${esc(s.sort)}</h2>
      <p class="muted">고른 순서가 아니라 아래에 놓인 순서대로 보입니다. 종류마다 글과 사진, 필요한 구역이 다릅니다.</p>
      <ul class="tl">${Object.entries(TRADES)
        .sort(([a], [b]) => on.includes(b) - on.includes(a)) /* 지금 쓰는 것을 앞에 */
        .map(
          ([k, t]) =>
            `<li><label>${frame(`/v/t/${k}/0`, `${t.name} 시안 예`, { cls: 'thumb' })}<span class="ck"><input type="checkbox" name="trades" value="${k}"${on.includes(k) ? ' checked' : ''}><span>${esc(t.name)}</span></span></label></li>`,
        )
        .join('')}</ul></div>
      <div><button class="btn btn-primary">저장</button></div></form>`,
    '/admin/trades',
  );
}

/** 물어볼 항목 한 줄. 이름을 비우면 지워진다 */
function row(key, x, types) {
  const options = Object.entries(types).map(
    ([k, n]) => `<option value="${k}"${x.type === k ? ' selected' : ''}>${n}</option>`,
  );
  return `<li class="qrow">
  <div class="field"><label for="l_${key}">묻는 말</label><input id="l_${key}" name="l_${key}" maxlength="80" value="${esc(x.q ?? x.label)}"></div>
  <div class="field"><label for="t_${key}">답하는 방법</label><select id="t_${key}" name="t_${key}">${options.join('')}</select></div>
  <div class="field"><label for="o_${key}">고를 수 있는 답</label><input id="o_${key}" name="o_${key}" maxlength="600"
    value="${esc((x.options || []).join(' / '))}" placeholder="고르기일 때만, 빗금(/)으로 나눕니다"></div>
  <label class="ck"><input type="checkbox" name="r_${key}" value="1"${x.required ? ' checked' : ''}><span>꼭 답해야 합니다</span></label></li>`;
}
/** 처음부터 있는 질문 한 줄. 업종과 이름은 끌 수 없다 */
function baseRow(q) {
  const must = q.key === 'trade' || q.key === 'name';
  return `<li>
  <label class="ck"><input type="checkbox" name="on_${q.key}" value="1"${q.on ? ' checked' : ''}${must ? ' disabled' : ''}><span class="sr">${esc(q.q)} 묻기</span></label>
  <div class="field"><label class="sr" for="q_${q.key}">묻는 말</label><input id="q_${q.key}" name="q_${q.key}" maxlength="80" value="${esc(q.q)}"></div>
  <div class="field"><label class="sr" for="h_${q.key}">설명</label><input id="h_${q.key}" name="h_${q.key}" maxlength="140" value="${esc(q.hint)}" placeholder="설명 없음"></div>
  ${must ? '<small>늘 묻습니다</small>' : ''}</li>`;
}
function questions(msg, err) {
  const d = db();
  const base = d.questions.filter((q) => drafts.BASE.includes(q.key));
  const more = d.questions.filter((q) => !drafts.BASE.includes(q.key));
  const types = { text: '한 줄', select: '고르기' };
  return admin(
    '묻는 것',
    `${say(msg, err)}<form method="POST" action="/admin/questions" class="stack">
      <div class="card"><h2 class="card-title">시안을 만들 때 묻는 것</h2><p class="muted">끄면 그 질문을 건너뛰고 ${esc(db().site.sort)}에 맞는 답을 대신 씁니다.</p>
        <ul class="ql">${base.map(baseRow).join('')}</ul></div>
      <div class="card"><h2 class="card-title">더 묻는 것</h2><p class="muted">시안에는 쓰지 않고 답만 받아 둡니다. 묻는 말을 비우고 저장하면 지워집니다.</p>
      <ul class="qr2">${more.map((q) => row(q.key, q, types)).join('')}${more.length < 5 ? row('xnew', { q: '', type: 'select' }, types) : ''}</ul></div>
      <div class="card"><h2 class="card-title">${esc(d.site.word)}할 때 묻는 것</h2>
      <p class="muted">이름, 연락처, 원하는 날, 하고 싶은 말은 늘 묻습니다. 항목을 바꾸면 개인정보 동의 문구의 수집 항목도 함께 바뀝니다.</p>
      <ul class="qr2">${d.asks.map((f) => row(f.key, f, orders.TYPES)).join('')}${d.asks.length < 10 ? row('anew', { label: '', type: 'text' }, orders.TYPES) : ''}</ul></div>
      <div><button class="btn btn-primary">저장</button></div></form>`,
    '/admin/questions',
  );
}
function aiPage(msg, err) {
  const d = db();
  const c = d.settings;
  const env = Boolean(process.env.LLM_API_KEY);
  const on = ai.isConfigured(ai.resolveConfig(c));
  return admin(
    'AI 연결',
    `${say(msg, err)}<div class="card"><h2 class="card-title">AI로 글 다시 쓰기</h2><p class="muted">연결하면 ${esc(josa(db().site.who, '이', '가'))} 고치기 화면에서 한두 문장을 적고 그 구역의 글을 다시 쓸 수 있습니다. 연결하지 않아도 시안 만들기와 ${esc(josa(db().site.word, '은', '는'))} 모두 됩니다.</p>
      <p>${on ? '<span class="pill pill-confirmed">연결됨</span>' : '<span class="pill">연결하지 않음</span>'}${env ? ' <span class="muted">환경변수 LLM_API_KEY 를 쓰고 있습니다. 아래 칸보다 먼저 쓰입니다.</span>' : ''}</p>
      <form method="POST" action="/admin/ai" class="mt"><div class="field">
      <label for="llm_api_key">API 키</label><input id="llm_api_key" name="llm_api_key" type="password" maxlength="300" autocomplete="off" placeholder="${c.llm_api_key ? '저장되어 있습니다. 바꿀 때만 적어 주세요' : '카페24 LLM Router 에서 만든 키'}">
      <p class="hint">키는 <a href="https://llm-router.cafe24.com/keys" target="_blank" rel="noopener">카페24 LLM Router</a>에서 만들 수 있습니다. 저장한 키는 화면과 백업에 나오지 않습니다.</p></div>
        <div class="two">${text('llm_base_url', '주소', c.llm_base_url, 200, `비워 두면 ${esc(ai.DEFAULTS.baseUrl)} 를 씁니다. 주소를 바꾸면 저장한 키를 지웁니다.`)}${text('llm_model', '모델', c.llm_model, 100, `비워 두면 ${esc(ai.DEFAULTS.model)} 를 씁니다.`)}</div>
        <div class="field short">
        <label for="ai_daily">하루에 쓸 수 있는 수</label><input id="ai_daily" name="ai_daily" type="number" min="0" max="5000" value="${Number(d.site.ai_daily) || 0}">
        <p class="hint">모든 사람을 합한 수입니다. 시안 하나에는 ${drafts.MAX.ai}번까지 됩니다.</p></div>
        <div class="row"><button class="btn btn-primary">저장</button><button class="btn" formaction="/admin/ai/test">저장하고 연결 확인</button></div></form></div>
      <div class="card"><h2 class="card-title">AI로 보내는 것</h2>
      <p class="muted">고른 구역의 글과 그 자리에서 적은 설명만 보냅니다. 가격, 시간, 주소, 연락처와 ${esc(db().site.word)}할 때 적은 이름은 보내지 않습니다. AI가 돌려준 글은 정해진 칸에 글자로만 들어갑니다.</p></div>`,
    '/admin/ai',
  );
}
function data(msg, err) {
  const samples = db().orders.some((o) => o.sample) || db().drafts.some((x) => x.sample);
  return admin(
    '백업과 비밀번호',
    `${say(msg, err)}<div class="card"><h2 class="card-title">내려받기</h2>
      <p class="muted">백업에는 설정, 시안, ${esc(josa(db().site.word, '이', '가'))} 모두 들어갑니다. 비밀번호와 AI 키는 넣지 않습니다. 올린 사진은 파일에 들어가지 않습니다.</p>
      <div class="row"><a class="btn" href="/admin/backup">백업 받기</a><a class="btn" href="/admin/orders.csv">${esc(db().site.word)} 목록 CSV 받기</a></div></div>
    <div class="card"><h2 class="card-title">비밀번호 바꾸기</h2><p class="muted">바꾸면 전에 로그인한 기기에서 모두 로그아웃됩니다.</p>
    <form method="POST" action="/admin/password" class="mt"><div class="field short">
    <label for="now">지금 비밀번호</label><input id="now" name="now" type="password" required autocomplete="current-password"></div><div class="field short">
    <label for="password">새 비밀번호</label><input id="password" name="password" type="password" minlength="8" required autocomplete="new-password">
    <p class="hint">8자 이상</p></div><button class="btn btn-primary">비밀번호 바꾸기</button></form></div>
    ${samples && H.claimed() ? '<div class="card"><h2 class="card-title">예시</h2><p class="muted">처음부터 들어 있던 예시를 지웁니다. 실제로 받은 것은 지우지 않습니다.</p><form method="POST" action="/admin/samples" data-ask="예시를 모두 지울까요?"><button class="btn">예시 지우기</button></form></div>' : ''}`,
    '/admin/data',
  );
}
const lost = (title = '없는 화면입니다') =>
  message2(title, '왼쪽 목록에서 다시 골라 주세요.', '/admin', `${db().site.box}으로 가기`);
const message2 = (title, body, href, label) =>
  shell(
    title,
    `<h1>${esc(title)}</h1><p class="muted mt">${esc(body)}</p><p class="mt"><a class="btn btn-primary" href="${href}">${esc(label)}</a></p>`,
    {},
  );

module.exports = {
  use,
  visible,
  box,
  order,
  drafts: draftList,
  settings,
  trades,
  questions,
  aiPage,
  data,
  lost,
  message: message2,
};
