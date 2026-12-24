/**
 * 답을 시안으로 바꾼다. AI 를 쓰지 않는다.
 * 분위기와 업종에 맞는 생김새(lib/looks.js) 셋을 고르고, 업종별 글과 사진(lib/trades/)을 배치에 넣는다.
 * 같은 답이면 늘 같은 시안이 나온다.
 */
const { LOOKS, MOODS, PALETTES } = require('./looks');
const { TRADES, ALT, REVIEWS, BY, PHONE } = require('./trades');
const { KINDS, layoutOf, line, safeLink, clean } = require('./sections');

const MIDDLE = Object.keys(KINDS).filter((k) => !KINDS[k].fixed); /* 넣고 뺄 수 있는 구역 */

/** 고객이 보낸 답을 정해 둔 값으로 다듬는다 */
function cleanAnswers(input) {
  const a = input && typeof input === 'object' ? input : {};
  const trade = Object.hasOwn(TRADES, a.trade) ? a.trade : 'cafe';
  const extra = {};
  if (a.extra && typeof a.extra === 'object')
    for (const [k, v] of Object.entries(a.extra).slice(0, 12)) if (/^x\d{1,3}$/.test(k)) extra[k] = line(v, 200);
  return {
    trade,
    name: line(a.name, 24),
    when: line(a.when, 50),
    focus: line(a.focus, 40),
    mood: Object.hasOwn(MOODS, a.mood) ? a.mood : TRADES[trade].mood,
    sections: Array.isArray(a.sections) ? MIDDLE.filter((k) => a.sections.includes(k)) : [...TRADES[trade].sections],
    method: ['phone', 'link', 'form'].includes(a.method) ? a.method : 'phone',
    link: safeLink(a.link),
    extra,
  };
}

/** 색이 비슷한 것끼리 묶어 두고, 한 번에 보여 주는 세 시안에는 서로 다른 묶음에서 고른다 */
const FAMILY = {
  pine: 'green',
  forest: 'green',
  navy: 'blue',
  sea: 'blue',
  cobalt: 'blue',
  brick: 'red',
  tomato: 'red',
  rose: 'red',
  honey: 'yellow',
  coal: 'plain',
  sand: 'plain',
  night: 'plain',
};

/** 시안 세 가지의 생김새와 색. 앞의 둘은 고른 분위기에서, 셋째는 업종에 어울리는 다른 방향에서 고른다 */
function pick(answers) {
  const t = TRADES[answers.trade];
  const mood = MOODS[answers.mood];
  const rank = (list, x, none) => (list.includes(x) ? list.indexOf(x) : none);
  const byMood = [...mood.looks].sort(
    (x, y) => rank(mood.looks, x, 9) + rank(t.looks, x, 9) * 0.5 - rank(mood.looks, y, 9) - rank(t.looks, y, 9) * 0.5,
  );
  const chosen = [];
  for (const key of [...byMood.slice(0, 2), ...t.looks.filter((x) => !mood.looks.includes(x)), ...t.looks]) {
    if (chosen.length < 3 && !chosen.some((x) => x === key || LOOKS[x].fonts === LOOKS[key].fonts)) chosen.push(key);
  }
  const byRank = (x, y) =>
    rank(mood.palettes, x, 5) + rank(t.palettes, x, 5) - rank(mood.palettes, y, 5) - rank(t.palettes, y, 5);
  const inMood = [...mood.palettes].sort(byRank);
  const colors = [...new Set([...mood.palettes, ...t.palettes])].sort(byRank);
  const families = new Set(); /* 이미 쓴 색 묶음. 어두운 바탕도 세 시안에서 한 번만 쓴다 */
  return chosen.map((look, i) => {
    const avoid = LOOKS[look].avoid || [];
    const fresh = (c) => !families.has(FAMILY[c]) && !(PALETTES[c].dark && families.has('dark'));
    /* 앞의 둘은 분위기의 색을 먼저 찾고, 없으면 업종의 색까지 본다 */
    const list = i < 2 ? [...inMood, ...colors] : colors;
    const palette = list.find((c) => fresh(c) && !avoid.includes(c)) || list.find((c) => !avoid.includes(c));
    families.add(FAMILY[palette]);
    if (PALETTES[palette].dark) families.add('dark');
    return { look, palette };
  });
}

const pairs = (list, a, b) => list.map(([x, y]) => ({ [a]: x, [b]: y }));

/** 구역 하나를 업종의 글로 채운다. 고치기 화면에서 구역을 새로 넣을 때도 쓴다 */
function sectionFor(kind, layout, answers, order = []) {
  const t = TRADES[answers.trade];
  const photo = (i) => order[i % order.length] || '';
  const s = { kind, layout, t: {} };
  if (kind === 'head') s.t.button = t.contact[answers.method];
  if (kind === 'hero') {
    const f = t.focus.find((x) => x.label === answers.focus);
    const own =
      answers.focus && !f ? { a: answers.focus, b: answers.focus, sub: `${t.about.body.split(/(?<=\.)\s/)[0]}` } : null;
    s.t = {
      big: answers.name || t.sample,
      title: (own || f || t.focus[0]).a,
      sub: (own || f || t.focus[0]).sub,
      cta: t.contact[answers.method],
      more: t.more,
    };
    if (t.dated || layoutOf('hero', layout).facts) s.items = factsOf(answers);
    s.photos = [0, 1, 2, 3].map(photo);
  }
  if (kind === 'about')
    Object.assign(s, {
      t: { title: t.about.title, body: t.about.body },
      items: pairs(t.about.points, 'h', 'p'),
      photos: [photo(0)],
    });
  if (kind === 'menu')
    Object.assign(s, {
      t: { title: t.menu.title, intro: t.menu.intro },
      items: t.menu.items.map(([h, p, price]) => ({ h, p, price })),
    });
  if (kind === 'steps') Object.assign(s, { t: { title: t.steps.title }, items: pairs(t.steps.items, 'h', 'p') });
  if (kind === 'photos')
    Object.assign(s, {
      t: { title: t.shots.title, intro: t.shots.intro },
      items: order.slice(0, 4).map((u) => ({ p: ALT[u] || '', photo: u })),
    });
  if (kind === 'reviews')
    Object.assign(s, { t: { title: t.reviews, intro: '' }, items: REVIEWS.map((p) => ({ p, by: BY })) });
  if (kind === 'faq') Object.assign(s, { t: { title: t.faq.title }, items: pairs(t.faq.items, 'h', 'p') });
  if (kind === 'visit') {
    const items = pairs(t.visit.hours, 'k', 'v');
    if (answers.when && t.dated) items[0].v = answers.when;
    Object.assign(s, {
      t: { title: t.visit.title, address: t.visit.address, way: t.visit.way },
      items,
      photos: [photo(0)],
    });
  }
  if (kind === 'contact')
    Object.assign(s, {
      t: {
        title: t.contact.title,
        text: t.contact.text,
        button: t.contact[answers.method],
        value: answers.method === 'phone' ? PHONE : '',
      },
      method: answers.method,
      link: answers.link,
    });
  if (kind === 'foot') s.t.info = t.info;
  return s;
}
function factsOf(answers) {
  const t = TRADES[answers.trade];
  const items = pairs(t.facts, 'k', 'v');
  if (answers.when && t.dated) items[0].v = answers.when;
  return items;
}

/** 배치가 쓰는 사진과 안내가 모자라면 채운다. 배치를 바꾸거나 구역을 새로 넣었을 때만 부른다 */
function fill(section, answers) {
  const need = layoutOf(section.kind, section.layout);
  const pool = TRADES[answers.trade].photos;
  const next = (used) => pool.find((u) => !used.includes(u)) || pool[used.length % pool.length] || '';
  if (need.photos) {
    section.photos = section.photos || [];
    for (let i = 0; i < need.photos; i += 1)
      if (!section.photos[i]) section.photos[i] = next(section.photos.filter(Boolean));
  }
  if (need.itemPhotos) {
    /* 메뉴는 항목에 맞는 사진을 업종 파일에서 정해 두었다. 나머지는 아직 쓰지 않은 것을 차례로 넣는다 */
    const own = section.kind === 'menu' ? TRADES[answers.trade].pics : [];
    const used = section.items.map((x) => x.photo).filter(Boolean);
    section.items.slice(0, need.itemPhotos).forEach((x, i) => {
      if (x.photo || used.length >= need.itemPhotos) return;
      x.photo = own[i] && !used.includes(own[i]) ? own[i] : own.length ? '' : next(used);
      if (x.photo) used.push(x.photo);
    });
  }
  if (need.facts && !(section.items || []).length) section.items = factsOf(answers);
  return section;
}

/** 사진이 없는 목록에는 같은 분위기의 글 배치를 대신 쓴다 */
const WITHOUT_PHOTO = { cards: 'lines', shelf: 'tiles', feature: 'table' };

/** 답과 차례(0~2)로 시안 하나를 만든다 */
function compose(input, index = 0) {
  const answers = cleanAnswers(input);
  const t = TRADES[answers.trade];
  const { look, palette } = pick(answers)[index] || pick(answers)[0];
  const L = LOOKS[look];
  const f = t.focus.find((x) => x.label === answers.focus) || t.focus[0];
  /* 고른 내용에 맞는 사진을 앞에 둔다. 세 시안의 첫 사진이 모두 같지 않게 둘째는 차례를 바꾸고 셋째는 하나 건너뛴다 */
  const at = (n) => t.photos[(f.photo + n) % t.photos.length];
  const turn = [
    [0, 1, 2, 3, 4],
    [1, 0, 2, 3, 4],
    [2, 1, 0, 3, 4],
  ][index] || [0, 1, 2, 3, 4];
  const order = turn.slice(0, t.photos.length).map(at);
  let used = 0;
  const take = (n) => {
    const list = order.map((_, i) => order[(used + i) % order.length]);
    used += n;
    return list;
  };
  const make = (kind) => {
    const layout = kind === 'menu' && !t.pics.length ? WITHOUT_PHOTO[L.layout.menu] || L.layout.menu : L.layout[kind];
    const need = layoutOf(kind, layout);
    return fill(sectionFor(kind, layout, answers, take(need.photos || need.itemPhotos || 0)), answers);
  };
  const doc = {
    trade: answers.trade,
    look,
    palette,
    fonts: L.fonts,
    name: answers.name || t.sample,
    sections: [
      make('head'),
      ...L.order.filter((k) => k === 'hero' || k === 'contact' || answers.sections.includes(k)).map(make),
      make('foot'),
    ],
  };
  /* 메뉴 하나를 크게 보여 주는 배치가 첫 화면과 같은 사진을 쓰면, 다른 사진이 있는 것을 맨 앞에 놓는다 */
  const menu = doc.sections.find((s) => s.kind === 'menu' && s.layout === 'feature');
  const swap = menu ? t.pics.findIndex((u) => u && u !== doc.sections[1].photos[0]) : 0;
  if (swap > 0) {
    const [first] = menu.items.splice(swap, 1);
    menu.items.forEach((x) => delete x.photo);
    menu.items.unshift({ ...first, photo: t.pics[swap] });
  }
  if (L.title === 'b') {
    const h = doc.sections[1];
    if (h.t.title === f.a) h.t.title = f.b;
  }
  return clean(doc);
}

module.exports = { MIDDLE, cleanAnswers, pick, sectionFor, fill, compose };
