/**
 * 시안(정해진 모양의 데이터)을 화면으로 그린다. 글은 모두 esc() 를 거쳐 글자로만 들어간다.
 * 모양은 lib/render-css.js 에 있고, 배치 이름(예: hero 의 full)이 양쪽에서 같다.
 *
 *   render(doc, {edit})  고치기 화면이 받는 조각 {body, css, fonts}
 *   page(doc, opts)      그 자체로 열리는 HTML 한 장
 */
const { esc } = require('./html');
const { KINDS, texts } = require('./sections');
const { FONTS, LOOKS, PALETTES, colorVars } = require('./looks');
const CSS = require('./render-css');
const { TRADES, ALT, isSample } = require('./trades');

const br = (s) => esc(s).replace(/\n/g, '<br>');

/** 큰 이름을 화면 너비에 맞추려고 글자 너비를 어림한다. 한글 한 글자를 1로 본다 */
function widthOf(text) {
  let n = 0;
  for (const c of String(text))
    n += /[가-힣ㄱ-ㅎ一-龥ぁ-んァ-ン]/.test(c) ? 1 : c === ' ' ? 0.32 : /[A-Z0-9&]/.test(c) ? 0.68 : 0.56;
  return Math.max(2.2, Math.round(n * 100) / 100);
}

/** 휴대전화에서 제목 한 줄이 어중간하게 꺾이지 않을 만큼만 줄인다. 아주 긴 줄은 줄이지 않고 꺾는다 */
function lineOf(text) {
  const w = Math.max(...String(text).split('\n').map(widthOf));
  return w <= 13 ? w : 1;
}

/** 길 몇 개를 그은 그림. 실제 지도를 넣을 자리임을 글로 함께 적는다 */
const MAP = `<svg viewBox="0 0 560 420" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><g fill="none" stroke="var(--bg)" stroke-linecap="square"><path stroke-width="26" d="M-10 300 180 250 330 262 580 190M210 -10 238 180 226 440"/><path stroke-width="12" d="M-10 90 120 110 226 96M238 180 420 150 580 60M330 262 352 440M60 -10 92 270M420 150 446 225M-10 380 100 352 228 372"/></g><path d="M300 150c-20 0-35 15-35 34 0 26 35 58 35 58s35-32 35-58c0-19-15-34-35-34z" fill="var(--ac)"/><circle cx="300" cy="184" r="12" fill="var(--on)"/></svg>`;

function render(doc, { edit = false, photo = (u) => u } = {}) {
  const trade = TRADES[doc.trade] || TRADES.cafe;
  const look = LOOKS[doc.look] || LOOKS.wide;
  const mark = new Map(
    texts(doc)
      .filter((x) => x.fact && isSample(x.text))
      .map((x) => [x.path, true]),
  );

  /* ── 글과 사진 한 조각. 고칠 때만 자리 표시(data-t, data-p)를 붙인다 ── */
  function T(s, key, tag = 'p', cls = '', i = -1) {
    const def = KINDS[s.kind];
    const spec = i < 0 ? def.text[key] : def.item[key];
    const value = i < 0 ? s.t[key] : (s.items[i] || {})[key];
    if (!value && !edit) return '';
    const path = i < 0 ? `${s.id}.t.${key}` : `${s.id}.i.${i}.${key}`;
    const at = edit
      ? ` data-t="${path}" data-max="${spec[1]}"${spec[2] || key === 'p' ? ' data-multi' : ''}${mark.has(path) ? ' data-fact' : ''} data-ph="${esc(spec[0])}"`
      : '';
    return `<${tag}${cls ? ` class="${cls}"` : ''}${at}>${br(value)}</${tag}>`;
  }
  function img(path, url, cls = '') {
    const at = edit ? ` data-p="${path}" tabindex="0" role="button" aria-label="사진 바꾸기"` : '';
    if (!url) return `<span class="slot ${cls}"${at}><i>사진 자리</i></span>`;
    return `<span class="im ${cls}"${at}><img src="${esc(photo(url))}" alt="${esc(ALT[url] || '')}" loading="${cls.includes('now') || edit ? 'eager' : 'lazy'}"></span>`;
  }
  const P = (s, n, cls) => img(`${s.id}.photos.${n}`, (s.photos || [])[n], cls);
  const IP = (s, i, cls) => img(`${s.id}.i.${i}.photo`, s.items[i].photo, cls);
  const each = (s, fn) => (s.items || []).map((x, i) => fn(x, i)).join('');

  /* ── 링크 ── */
  const contact = doc.sections.find((s) => s.kind === 'contact');
  const digits = (contact.t.value || '').replace(/[^0-9+*#]/g, '');
  const reach =
    contact.method === 'phone'
      ? digits.length > 2
        ? `tel:${digits}`
        : '#contact'
      : contact.method === 'link'
        ? contact.link || '#contact'
        : '#form';
  const away = /^https?:/.test(reach) ? ' target="_blank" rel="noopener noreferrer"' : '';
  const ids = new Map();
  for (const s of doc.sections) if (!ids.has(s.kind)) ids.set(s.kind, s.id);
  const anchor = (s) => (ids.get(s.kind) === s.id ? ` id="${s.kind}"` : '');
  const NAV = {
    about: '소개',
    menu: trade.nav,
    steps: trade.stepsNav || '진행 순서',
    photos: '사진',
    reviews: '후기',
    faq: '자주 묻는 것',
    visit: trade.visitNav || '오시는 길',
  };
  const links = doc.sections
    .filter((s) => NAV[s.kind] && ids.get(s.kind) === s.id && s.kind !== 'reviews')
    .slice(0, 5)
    .map((s) => `<a href="#${s.kind}">${esc(NAV[s.kind])}</a>`)
    .join('');

  /* ── 구역마다의 배치 ── */
  const facts = (s, cls) =>
    s.items && s.items.length
      ? `<dl class="${cls}">${each(s, (x, i) => `<div>${T(s, 'k', 'dt', '', i)}${T(s, 'v', 'dd', '', i)}</div>`)}</dl>`
      : '';
  const buttons = (s) =>
    `<div class="bs"><a class="b" href="#contact">${T(s, 'cta', 'span')}</a>${s.t.more || edit ? `<a class="b b2" href="#${ids.has('menu') ? 'menu' : 'about'}">${T(s, 'more', 'span')}</a>` : ''}</div>`;
  const hero = {
    full: (s) =>
      `${P(s, 0, 'bg now')}<div class="sc"></div><div class="w">${T(s, 'title', 'h1')}${T(s, 'sub', 'p', 'ld')}${buttons(s)}${facts(s, 'fr')}</div>`,
    cover: (s) =>
      `<div class="w tp">${T(s, 'title', 'h1')}<div class="sd">${T(s, 'sub', 'p', 'ld')}${buttons(s)}</div></div>${P(s, 0, 'wide now')}${facts(s, 'fr w')}`,
    poster: (s) =>
      `<div class="w">${T(s, 'big', 'h1', 'big')}<div class="g">${P(s, 0, 'now')}
        <div class="tx">${T(s, 'title', 'p', 'hf tt')}${T(s, 'sub', 'p', 'ld')}${facts(s, 'fr')}${buttons(s)}</div></div></div>`,
    arch: (s) =>
      `<div class="w"><div class="tx">${T(s, 'title', 'h1')}${T(s, 'sub', 'p', 'ld')}${buttons(s)}${facts(s, 'fr')}</div>
        <div class="ps">${P(s, 0, 'a now')}${P(s, 1, 'c now')}</div></div>`,
    facts: (s) =>
      `<div class="w"><div class="tx">${T(s, 'title', 'h1')}${T(s, 'sub', 'p', 'ld')}${buttons(s)}</div>${facts(s, 'tb')}</div><div class="w">${P(s, 0, 'wide now')}</div>`,
    stage: (s) =>
      `${P(s, 0, 'tall now')}<div class="tx">${T(s, 'title', 'h1')}<div class="lo">${T(s, 'sub', 'p', 'ld')}${buttons(s)}${facts(s, 'fr')}</div></div>`,
    collage: (s) =>
      `<div class="w">${P(s, 0, 'p1 now')}
        <div class="tx">${T(s, 'title', 'h1')}${T(s, 'sub', 'p', 'ld')}${buttons(s)}${facts(s, 'fr')}</div>${P(s, 1, 'p2 now')}${P(s, 2, 'p3 now')}</div>`,
    shelf: (s) =>
      `<div class="w"><div class="tx">${T(s, 'title', 'h1')}<div>${T(s, 'sub', 'p', 'ld')}${buttons(s)}</div></div>${facts(s, 'fr')}
        <div class="g">${[0, 1, 2, 3].map((n) => P(s, n, `p${n} now`)).join('')}</div></div>`,
  };
  const points = (s) =>
    s.items.length
      ? `<div class="pt">${each(s, (x, i) => `<div>${T(s, 'h', 'h3', '', i)}${T(s, 'p', 'p', '', i)}</div>`)}</div>`
      : '';
  const about = {
    statement: (s) => `<div class="w">${T(s, 'title', 'h2')}${T(s, 'body', 'p', 'bd')}</div>`,
    split: (s) =>
      `<div class="w">${P(s, 0)}<div class="tx">${T(s, 'title', 'h2')}${T(s, 'body', 'p', 'bd')}${points(s)}</div></div>`,
    columns: (s) =>
      `<div class="w"><div class="hd2">${T(s, 'title', 'h2')}${T(s, 'body', 'p', 'bd')}</div>${points(s)}</div>`,
    points: (s) =>
      `<div class="w"><div class="tx">${T(s, 'title', 'h2')}${T(s, 'body', 'p', 'bd')}</div>${points(s)}</div>`,
    overlap: (s) =>
      `<div class="w">${P(s, 0)}<div class="tx">${T(s, 'title', 'h2')}${T(s, 'body', 'p', 'bd')}</div></div>`,
  };
  const top = (s) => `<div class="top">${T(s, 'title', 'h2')}${'intro' in s.t ? T(s, 'intro', 'p', 'in') : ''}</div>`;
  const row = (s, i) =>
    `<li><div>${T(s, 'h', 'h3', '', i)}${T(s, 'p', 'p', '', i)}</div>${T(s, 'price', 'b', 'pr', i)}</li>`;
  const split = (s) => {
    const withPhoto = [];
    const rest = [];
    s.items.forEach((x, i) => (x.photo ? withPhoto : rest).push(i));
    return { withPhoto, rest };
  };
  const menu = {
    cards: (s) => {
      const { withPhoto, rest } = split(s);
      return `<div class="w">${top(s)}${
        withPhoto.length
          ? `<div class="g n${Math.min(4, withPhoto.length)}">${withPhoto
              .map(
                (i) => `<div class="cd">${IP(s, i)}
        <div class="l">${T(s, 'h', 'h3', '', i)}${T(s, 'price', 'b', 'pr', i)}</div>${T(s, 'p', 'p', '', i)}</div>`,
              )
              .join('')}</div>`
          : ''
      }${rest.length ? `<ul class="rows">${rest.map((i) => row(s, i)).join('')}</ul>` : ''}</div>`;
    },
    lines: (s) =>
      `<div class="w">${top(s)}<ul>${each(
        s,
        (x, i) => `<li>
        <div class="l">${T(s, 'h', 'h3', '', i)}<i></i>${T(s, 'price', 'b', 'pr', i)}</div>${T(s, 'p', 'p', '', i)}</li>`,
      )}</ul></div>`,
    table: (s) => `<div class="w">${top(s)}<ul class="rows">${each(s, (x, i) => row(s, i))}</ul></div>`,
    shelf: (s) =>
      `<div class="w">${top(s)}</div>
        <div class="sl" tabindex="0" role="group" aria-label="${esc(s.t.title)}">${each(s, (x, i) => `<div class="cd${x.photo ? '' : ' no'}">${x.photo ? IP(s, i) : ''}${T(s, 'h', 'h3', '', i)}${T(s, 'p', 'p', '', i)}${T(s, 'price', 'b', 'pr', i)}</div>`)}</div>`,
    feature: (s) =>
      `<div class="w">${
        s.items.length
          ? `<div class="big">${IP(s, 0)}
        <div class="l">${T(s, 'h', 'h3', '', 0)}${T(s, 'price', 'b', 'pr', 0)}</div>${T(s, 'p', 'p', '', 0)}</div>`
          : ''
      }<div class="tx">${top(s)}
        <ul class="rows">${s.items
          .slice(1)
          .map((x, i) => row(s, i + 1))
          .join('')}</ul></div></div>`,
    tiles: (s) =>
      `<div class="w">${top(s)}<ul class="g">${each(s, (x, i) => `<li>${T(s, 'h', 'h3', '', i)}${T(s, 'p', 'p', '', i)}${T(s, 'price', 'b', 'pr', i)}</li>`)}</ul></div>`,
  };
  const stepList = (s) =>
    `<ol>${each(s, (x, i) => `<li><i class="n">${i + 1}</i><div>${T(s, 'h', 'h3', '', i)}${T(s, 'p', 'p', '', i)}</div></li>`)}</ol>`;
  const steps = Object.fromEntries(
    ['row', 'rail', 'cards', 'big'].map((k) => [k, (s) => `<div class="w">${top(s)}${stepList(s)}</div>`]),
  );
  const figures = (s, max) =>
    s.items
      .slice(0, max)
      .map((x, i) => `<figure>${IP(s, i)}${T(s, 'p', 'figcaption', '', i)}</figure>`)
      .join('');
  const photos = {
    strip: (s) => `<div class="w">${top(s)}</div><div class="g">${figures(s, 3)}</div>`,
    pair: (s) => `<div class="w">${top(s)}<div class="g">${figures(s, 2)}</div></div>`,
    mosaic: (s) =>
      `<div class="w">${top(s)}<div class="g n${Math.min(4, s.items.length)}">${figures(s, 4)}</div></div>`,
    grid: (s) => `<div class="w">${top(s)}<div class="g">${figures(s, 6)}</div></div>`,
  };
  const quote = (s) =>
    each(s, (x, i) => `<blockquote>${T(s, 'p', 'p', '', i)}${T(s, 'by', 'footer', '', i)}</blockquote>`);
  const reviews = {
    three: (s) => `<div class="w">${top(s)}<div class="g">${quote(s)}</div></div>`,
    one: (s) => `<div class="w">${top(s)}<div class="g">${quote(s)}</div></div>`,
  };
  const folds = (s) =>
    each(s, (x, i) =>
      edit
        ? `<div class="dt"><div class="sm">${T(s, 'h', 'span', '', i)}</div>${T(s, 'p', 'p', '', i)}</div>`
        : `<details class="dt"${i ? '' : ' open'}><summary class="sm">${T(s, 'h', 'span', '', i)}</summary>${T(s, 'p', 'p', '', i)}</details>`,
    );
  const faq = {
    side: (s) => `<div class="w">${T(s, 'title', 'h2')}<div>${folds(s)}</div></div>`,
    fold: (s) => `<div class="w">${T(s, 'title', 'h2')}<div>${folds(s)}</div></div>`,
    open: (s) =>
      `<div class="w">${T(s, 'title', 'h2')}<div class="g">${each(s, (x, i) => `<div>${T(s, 'h', 'h3', '', i)}${T(s, 'p', 'p', '', i)}</div>`)}</div></div>`,
  };
  const hours = (s) => facts(s, 'hr');
  const map = '<div class="mp">' + MAP + '<span>지도가 들어갈 자리</span></div>';
  const visit = {
    panel: (s) =>
      `<div class="w"><div class="tx">${T(s, 'title', 'h2')}${T(s, 'address', 'p', 'ad')}${T(s, 'way', 'p', 'wy')}${hours(s)}</div>${map}</div>`,
    columns: (s) =>
      `<div class="w">${T(s, 'title', 'h2')}<div class="g"><div>${T(s, 'address', 'p', 'ad')}</div><div>${hours(s)}</div><div>${T(s, 'way', 'p', 'wy')}</div></div></div>`,
    card: (s) =>
      `${P(s, 0, 'bg')}<div class="w"><div class="tx">${T(s, 'title', 'h2')}${T(s, 'address', 'p', 'ad')}${hours(s)}${T(s, 'way', 'p', 'wy')}</div></div>`,
    wide: (s) =>
      `<div class="w">${T(s, 'title', 'p', 'in')}${T(s, 'address', 'h2', 'ad')}<div class="g"><div>${hours(s)}</div><div>${T(s, 'way', 'p', 'wy')}</div></div></div>`,
  };
  const ask = (s) =>
    `<div class="fm" id="form" aria-label="문의 양식이 들어갈 자리"><div><span>이름</span><i></i></div><div><span>연락처</span><i></i></div>
      <div><span>내용</span><i class="lg2"></i></div><span class="b">${T(s, 'button', 'span')}</span></div>`;
  const act = (s) =>
    s.method === 'form' ? ask(s) : `<a class="b" href="${esc(reach)}"${away}>${T(s, 'button', 'span')}</a>`;
  const value = (s, cls) =>
    s.method !== 'phone'
      ? ''
      : s.t.value || edit
        ? `<a class="vl ${cls || ''}" href="${esc(reach)}"${away}>${T(s, 'value', 'span')}</a>`
        : '';
  const end = {
    band: (s) =>
      `<div class="w"><div class="tx">${T(s, 'title', 'h2')}${T(s, 'text', 'p')}</div><div class="ac">${value(s)}${act(s)}</div></div>`,
    quiet: (s) => `<div class="w">${T(s, 'title', 'h2')}${T(s, 'text', 'p')}${value(s, 'hf')}${act(s)}</div>`,
    giant: (s) =>
      `<div class="w">${s.method === 'phone' ? T(s, 'title', 'p', 'in') + value(s, 'hf') : T(s, 'title', 'h2')}<div class="lo">${T(s, 'text', 'p')}${act(s)}</div></div>`,
    split: (s) =>
      `<div class="w"><div class="tx">${T(s, 'title', 'h2')}${T(s, 'text', 'p')}</div>${s.method === 'form' ? ask(s) : `<div class="bx">${value(s, 'hf')}${act(s)}</div>`}</div>`,
    card: (s) =>
      `<div class="w"><div class="bx">${T(s, 'title', 'h2')}${T(s, 'text', 'p')}${value(s, 'hf')}${act(s)}</div></div>`,
  };
  const head = (s) => {
    const first = doc.sections.find((x) => x.kind === 'hero');
    const key =
      s.layout === 'over' && first.layout !== 'full' ? 'thin' : s.layout; /* 사진이 화면을 채울 때만 그 위에 얹는다 */
    /* 이름과 버튼 글이 모두 길면 휴대전화에서는 맨 위 버튼을 감춘다. 같은 버튼이 첫 화면에 있다 */
    const long = doc.name.length * 16 + String(s.t.button || '').length * 12.5 > 255;
    return [
      key,
      `<div class="w"><a class="lg" href="#hero">${edit ? `<span data-t="name" data-max="40" data-ph="이름">${esc(doc.name)}</span>` : esc(doc.name)}</a>
        <nav aria-label="바로 가기">${links}</nav><a class="b${long ? ' long' : ''}" href="${esc(reach)}"${away}>${T(s, 'button', 'span')}</a>${
          links
            ? `<details class="mm"><summary>메뉴</summary>
        <div>${links}</div></details>`
            : ''
        }</div>`,
    ];
  };
  const foot = (s) => {
    const v = doc.sections.find((x) => x.kind === 'visit');
    return `<div class="w"><b class="lg">${esc(doc.name)}</b>
      <p>${v && v.t.address ? esc(v.t.address) : ''}${v && v.t.address && contact.method === 'phone' && contact.t.value ? '<br>' : ''}${contact.method === 'phone' ? esc(contact.t.value) : ''}</p>${T(s, 'info', 'p', 'nf')}</div>`;
  };
  const DRAW = { hero, about, menu, steps, photos, reviews, faq, visit, contact: end };

  /* ── 바탕색을 번갈아 준다. 스스로 짙은 바탕을 쓰는 배치 다음에는 다시 밝은 바탕부터 시작한다 ── */
  const OWN = new Set(['about-points', 'visit-wide', 'visit-card', 'contact-band', 'contact-giant', 'contact-split']);
  let alt = false;
  const used = new Set();
  let big = 4;
  let line = 1;
  const body = doc.sections
    .map((s) => {
      let layout = s.layout;
      let inner;
      if (s.kind === 'head') [layout, inner] = head(s);
      else if (s.kind === 'foot') inner = foot(s);
      else inner = DRAW[s.kind][layout](s);
      const cls = `${s.kind}-${layout}`;
      used.add(cls);
      used.add(s.kind);
      let tone = '';
      if (s.kind !== 'head' && s.kind !== 'foot') {
        if (OWN.has(cls)) alt = false;
        else {
          if (look.shape.tone && alt) tone = ' on-alt';
          alt = s.kind === 'hero' ? false : !alt;
        }
      }
      if (s.kind === 'hero') {
        big = widthOf(s.t.big || doc.name);
        line = lineOf(s.t.title || '');
      }
      const tag = s.kind === 'head' ? 'header' : s.kind === 'foot' ? 'footer' : 'section';
      return `<${tag} class="${s.kind} ${cls}${tone}"${s.kind === 'head' || s.kind === 'foot' ? '' : anchor(s)}${edit ? ` data-s="${s.id}"` : ''}>${inner}</${tag}>`;
    })
    .join('\n');

  const f = FONTS[doc.fonts] || FONTS.gothic;
  const sh = look.shape;
  const phone = doc.sections.find((s) => s.kind === 'contact').t.value || '010-0000-0000';
  const vars = `:root{color-scheme:${(PALETTES[doc.palette] || {}).dark ? 'dark' : 'light'};${colorVars(doc.palette)};--hf:${f.head};--bf:${f.body};--hw:${f.weight};--hl:${f.track};--hx:${f.scale};--wf:${f.wide};--n:${big};--tw:${line};--v:${widthOf(phone)};--r:${sh.r}px;--br:${sh.br}px;--pad:${sh.pad}px;--max:${sh.max}px}`;
  const css =
    vars +
    CSS.base +
    Object.keys(CSS)
      .filter((k) => used.has(k))
      .map((k) => CSS[k])
      .join('') +
    CSS.end;
  return { body: `<div class="look-${doc.look}">${body}</div>`, css: css.replace(/\s*\n\s*/g, ''), fonts: f.css };
}

const POLICY =
  "default-src 'none'; img-src data:; style-src 'unsafe-inline' https://cdn.jsdelivr.net https://fonts.googleapis.com; font-src https://cdn.jsdelivr.net https://fonts.gstatic.com; base-uri 'none'; form-action 'none'";
/** 그 자체로 열리는 HTML 한 장. file 이 참이면 내려받은 파일에서도 코드가 돌지 않게 정책을 넣는다 */
function page(doc, { photo, file = false } = {}) {
  const r = render(doc, { photo });
  return `<!DOCTYPE html>
<html lang="ko">
<head>
<meta charset="UTF-8">
${file ? `<meta http-equiv="Content-Security-Policy" content="${POLICY}">\n` : ''}<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
<title>${esc(doc.name)}</title>
${r.fonts.map((u) => `<link rel="stylesheet" href="${esc(u)}">`).join('\n')}
<style>${r.css}</style>
</head>
<body>
${r.body}
</body>
</html>
`;
}

module.exports = { render, page, widthOf };
