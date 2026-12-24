/**
 * 시안을 이루는 구역. 구역마다 적을 수 있는 칸과 글자 수, 고를 수 있는 배치를 정한다.
 * 바깥에서 온 시안은 모두 clean() 을 거친다. 여기에 없는 칸과 배치는 버리므로 HTML 이 들어올 자리가 없다.
 */
const { PALETTES, FONTS, LOOKS } = require('./looks');
const { TRADES } = require('./trades');

/**
 * 배치의 작은 그림. "종류x,y,너비,높이"를 띄어 써서 늘어놓는다(바탕은 48x32).
 * 종류: t 글자, l 옅은 글자, p 사진, a 강조색, b 짙은 바탕, o 테두리
 */
const L = (key, name, wire, more = {}) => ({ key, name, wire, ...more });

/**
 * text   칸 이름: [이름표, 글자 수, 여러 줄인지]
 * item   되풀이하는 것의 칸. max 는 넣을 수 있는 수
 * photos 이 배치가 쓰는 사진 수, itemPhotos 사진을 붙일 항목 수
 * fact   실제 값으로 꼭 바꿔야 하는 칸(가격, 시간, 연락처). 고치기 화면에서 점선으로 표시한다
 */
const KINDS = {
  head: {
    name: '맨 위 메뉴',
    fixed: true,
    text: { button: ['버튼', 16] },
    layouts: [
      L('bar', '한 줄', 'o0,0,48,10 t3,4,9,2 l20,4,4,2 l26,4,4,2 a38,3,7,4'),
      L('over', '사진 위에', 'p0,0,48,32 t3,4,9,2 l20,4,4,2 l26,4,4,2 o38,3,7,4'),
      L('center', '이름을 가운데', 't16,4,16,3 l12,12,5,1 l19,12,5,1 l26,12,5,1 l33,12,5,1 o0,16,48,0.6'),
      L('block', '칸을 나누어', 'o0,0,48,10 t3,3,12,4 o22,0,0.6,10 o30,0,0.6,10 a38,0,10,10'),
      L('thin', '선 없이', 't3,4,9,2 l30,4,4,1 l36,4,4,1 l42,4,3,1'),
    ],
  },
  hero: {
    name: '첫 화면',
    fixed: true,
    text: {
      big: ['크게 쓰는 이름', 24],
      title: ['제목', 60, true],
      sub: ['설명', 200, true],
      cta: ['버튼', 20],
      more: ['두 번째 버튼', 20],
    },
    item: { max: 4, k: ['항목', 14], v: ['내용', 50] },
    fact: ['v'],
    layouts: [
      L('full', '사진 가득', 'p0,0,48,32 t4,17,22,4 l4,23,16,2 a4,27,8,3', { photos: 1 }),
      L('cover', '제목 아래 넓은 사진', 't4,3,32,4 l28,10,16,2 p10,15,38,17', { photos: 1 }),
      L('poster', '이름을 간판처럼', 'b0,0,48,32 t3,3,42,10 p3,17,20,12 l27,18,16,2 l27,22,12,2 a27,26,9,3', {
        photos: 1,
        facts: true,
      }),
      L('arch', '둥근 사진', 't4,9,18,4 l4,15,15,2 a4,20,9,4 p28,3,15,26 p23,19,8,8', { photos: 2 }),
      L(
        'facts',
        '안내 표와 함께',
        't4,4,20,4 l4,10,16,2 a4,14,8,3 o28,3,17,15 l30,6,13,1 l30,10,13,1 l30,14,13,1 p0,22,48,10',
        { photos: 1, facts: true },
      ),
      L('stage', '세로 사진 옆에', 'p0,0,19,32 t23,14,20,4 l23,21,15,2 l23,25,12,2', { photos: 1 }),
      L('collage', '사진 세 장', 'p3,3,17,26 t23,5,20,4 l23,11,14,2 p23,17,11,12 p36,19,9,13', { photos: 3 }),
      L('shelf', '사진 네 장을 나란히', 't4,3,20,4 l30,4,14,2 p4,12,18,17 p24,12,9,8 p35,12,9,8 p24,21,20,8', {
        photos: 4,
      }),
    ],
  },
  about: {
    name: '소개',
    many: 3,
    text: { title: ['제목', 80, true], body: ['글', 700, true] },
    item: { max: 4, h: ['제목', 30], p: ['글', 140] },
    layouts: [
      L('statement', '큰 글 한 덩이', 't8,7,32,3 t8,12,26,3 l8,19,14,1 l8,22,14,1 l26,19,14,1 l26,22,14,1'),
      L('split', '사진 옆에', 'p4,4,18,24 t26,6,16,3 l26,12,18,1 l26,15,16,1 l26,20,18,1 l26,24,14,1', { photos: 1 }),
      L(
        'columns',
        '제목과 글을 나란히',
        't4,4,13,3 l20,4,11,1 l20,7,11,1 l34,4,11,1 l34,7,11,1 o4,16,40,0.6 t4,19,9,2 t18,19,9,2 t32,19,9,2',
      ),
      L(
        'points',
        '특징을 크게',
        'b0,0,48,32 t4,6,14,3 l4,12,12,1 t24,5,18,3 l24,9,14,1 t24,14,18,3 l24,18,14,1 t24,23,18,3 l24,27,14,1',
      ),
      L('overlap', '사진에 겹쳐', 'p2,2,38,22 o24,13,21,17 t27,16,13,3 l27,22,15,1 l27,25,12,1', { photos: 1 }),
    ],
  },
  menu: {
    name: '메뉴, 상품',
    many: 2,
    text: { title: ['제목', 50, true], intro: ['설명', 160, true] },
    item: { max: 12, h: ['이름', 30], p: ['설명', 100], price: ['값', 20], photo: true },
    fact: ['price'],
    layouts: [
      L(
        'cards',
        '사진 카드',
        'p3,4,13,13 p18,4,13,13 p33,4,13,13 t3,19,9,2 t18,19,9,2 t33,19,9,2 l3,23,11,1 l18,23,11,1 l33,23,11,1',
        { itemPhotos: 3 },
      ),
      L(
        'lines',
        '차림표',
        't12,5,9,2 l22,6,8,0.6 t32,5,5,2 t12,11,11,2 l24,12,6,0.6 t32,11,5,2 t12,17,8,2 l21,18,9,0.6 t32,17,5,2 t12,23,10,2 l23,24,7,0.6 t32,23,5,2',
      ),
      L(
        'table',
        '두 줄 표',
        'o4,5,19,0.6 t4,7,9,2 l19,7,4,2 o4,12,19,0.6 t4,14,11,2 l19,14,4,2 o4,19,19,0.6 t4,21,8,2 l19,21,4,2 o26,5,19,0.6 t26,7,9,2 l41,7,4,2 o26,12,19,0.6 t26,14,11,2 l41,14,4,2 o26,19,19,0.6 t26,21,8,2 l41,21,4,2',
      ),
      L('shelf', '옆으로 넘기기', 'p3,5,14,14 p20,5,14,14 p37,5,11,14 t3,21,9,2 t20,21,9,2 t37,21,8,2', {
        itemPhotos: 4,
      }),
      L(
        'feature',
        '하나를 크게',
        'p3,4,22,24 t29,5,10,2 l41,5,4,2 o29,10,16,0.6 t29,12,8,2 l41,12,4,2 o29,17,16,0.6 t29,19,11,2 l41,19,4,2',
        { itemPhotos: 1 },
      ),
      L('tiles', '색 칸으로', 'a3,3,13,12 b18,3,13,12 a33,3,13,12 b3,17,13,12 a18,17,13,12 b33,17,13,12'),
    ],
  },
  steps: {
    name: '진행 순서',
    text: { title: ['제목', 50, true] },
    item: { max: 6, h: ['제목', 30], p: ['글', 140] },
    layouts: [
      L(
        'row',
        '가로로',
        'o3,10,42,0.6 a3,6,3,3 t3,13,8,2 l3,17,8,1 a14,6,3,3 t14,13,8,2 l14,17,8,1 a25,6,3,3 t25,13,8,2 l25,17,8,1 a36,6,3,3 t36,13,8,2 l36,17,8,1',
      ),
      L(
        'rail',
        '세로 선',
        't4,5,12,3 o22,5,0.6,23 t26,5,10,2 l26,9,16,1 t26,14,10,2 l26,18,16,1 t26,23,10,2 l26,27,16,1',
      ),
      L(
        'cards',
        '카드',
        'o3,3,20,12 t6,6,9,2 l6,10,13,1 o25,3,20,12 t28,6,9,2 l28,10,13,1 o3,17,20,12 t6,20,9,2 l6,24,13,1 o25,17,20,12 t28,20,9,2 l28,24,13,1',
      ),
      L(
        'big',
        '큰 숫자',
        'a3,3,6,6 t14,4,12,3 l30,5,14,1 o3,11,42,0.6 a3,13,6,6 t14,14,12,3 l30,15,14,1 o3,21,42,0.6 a3,23,6,6 t14,24,12,3 l30,25,14,1',
      ),
    ],
  },
  photos: {
    name: '사진',
    many: 2,
    text: { title: ['제목', 50, true], intro: ['설명', 160, true] },
    item: { max: 6, p: ['사진 설명', 50], photo: true },
    layouts: [
      L('strip', '화면 끝까지', 'p0,8,20,18 p20,8,12,18 p32,8,16,18', { itemPhotos: 3 }),
      L('pair', '두 장을 어긋나게', 'p4,3,24,18 l4,23,10,1 p31,10,13,17 l31,29,8,1', { itemPhotos: 2 }),
      L('mosaic', '크기를 다르게', 'p3,3,24,26 p29,3,16,12 p29,17,7,12 p38,17,7,12', { itemPhotos: 4 }),
      L('grid', '같은 크기로', 'p3,8,13,13 p18,8,13,13 p33,8,13,13 l3,23,8,1 l18,23,8,1 l33,23,8,1', { itemPhotos: 3 }),
    ],
  },
  reviews: {
    name: '후기 자리',
    text: { title: ['제목', 50, true], intro: ['설명', 160, true] },
    item: { max: 3, p: ['후기', 300], by: ['남긴 분', 30] },
    fact: ['p', 'by'],
    layouts: [
      L(
        'three',
        '세 칸',
        'o3,7,13,18 l5,10,9,1 l5,13,8,1 o18,7,13,18 l20,10,9,1 l20,13,8,1 o33,7,13,18 l35,10,9,1 l35,13,8,1',
      ),
      L('one', '하나를 크게', 't8,8,32,3 t8,13,24,3 l8,21,9,1'),
    ],
  },
  faq: {
    name: '자주 묻는 것',
    text: { title: ['제목', 50, true] },
    item: { max: 8, h: ['질문', 80], p: ['답', 400] },
    layouts: [
      L('side', '제목 옆에', 't4,5,11,3 o20,5,25,0.6 t20,8,14,2 o20,13,25,0.6 t20,16,17,2 o20,21,25,0.6 t20,24,12,2'),
      L(
        'open',
        '펼친 채로',
        't4,4,12,2 l4,8,17,1 l4,11,14,1 t26,4,12,2 l26,8,17,1 l26,11,14,1 t4,18,12,2 l4,22,17,1 t26,18,12,2 l26,22,17,1',
      ),
      L('fold', '눌러 펴기', 'o8,4,32,7 t11,7,16,2 o8,13,32,7 t11,16,20,2 o8,22,32,7 t11,25,14,2'),
    ],
  },
  visit: {
    name: '오시는 길, 시간',
    text: { title: ['제목', 50, true], address: ['주소', 100], way: ['찾아오는 방법', 300, true] },
    item: { max: 6, k: ['항목', 20], v: ['내용', 60] },
    fact: ['address', 'v'],
    layouts: [
      L('panel', '표와 지도', 't4,4,13,3 l4,10,16,1 l4,14,16,1 l4,18,16,1 p24,3,21,26'),
      L(
        'columns',
        '세 칸으로',
        'o4,5,40,0.6 t4,8,8,2 l4,12,11,1 l4,15,9,1 t19,8,8,2 l19,12,11,1 l19,15,9,1 t34,8,8,2 l34,12,10,1 l34,15,8,1',
      ),
      L('card', '사진 위 카드', 'p0,0,48,32 o4,5,20,22 t7,8,10,2 l7,13,13,1 l7,16,13,1 l7,19,10,1', { photos: 1 }),
      L('wide', '주소를 크게', 'b0,0,48,32 t4,6,34,5 o4,16,40,0.6 l4,19,12,1 l4,22,12,1 l26,19,14,1 l26,22,10,1'),
    ],
  },
  contact: {
    name: '문의',
    fixed: true,
    last: true,
    text: { title: ['제목', 60, true], text: ['글', 200, true], button: ['버튼', 20], value: ['연락처', 40] },
    fact: ['value'],
    layouts: [
      L('band', '색 띠', 'a0,6,48,20 t4,11,18,3 l4,17,14,1 o33,12,11,6'),
      L('quiet', '글만 가운데', 't12,8,24,3 l16,14,16,1 t15,20,18,3'),
      L('giant', '연락처를 아주 크게', 'a0,0,48,32 l4,5,14,2 t4,12,40,9 l4,25,18,1'),
      L('split', '글과 칸을 나누어', 'b0,0,48,32 t4,7,15,3 l4,13,13,1 o26,5,18,22 l29,9,12,1 l29,14,12,1 a29,20,12,4'),
      L('card', '둥근 카드', 'o4,4,40,24 t14,9,20,3 l16,15,16,1 a18,20,12,4'),
    ],
  },
  foot: {
    name: '맨 아래',
    fixed: true,
    last: true,
    text: { info: ['사업자 정보', 200, true] },
    fact: ['info'],
    layouts: [
      L('line', '밝게', 'o0,14,48,0.6 t4,18,10,2 l4,23,20,1 l4,26,14,1'),
      L('deep', '짙게', 'b0,10,48,22 t4,15,10,2 l4,21,20,1 l4,25,14,1'),
    ],
  },
};
const ORDER = Object.keys(KINDS);
const MAX_SECTIONS = 14;

const layoutOf = (kind, key) => KINDS[kind].layouts.find((x) => x.key === key) || KINDS[kind].layouts[0];
/** 구역의 이름. 메뉴 구역은 업종마다 객실, 수업, 프로그램처럼 달리 부른다 */
const nameOf = (kind, trade) => (kind === 'menu' && TRADES[trade] ? TRADES[trade].nav : KINDS[kind].name);

/* ── 값 다듬기 ── */
/** 한 줄이면 줄바꿈을 띄어쓰기로 바꾸고, 보이지 않는 제어 문자를 없앤 뒤 길이를 맞춘다 */
function line(v, max, multi = false) {
  let s = typeof v === 'string' || typeof v === 'number' ? String(v) : '';
  s = s
    .replace(/\r\n?/g, '\n')
    .replace(/[\u0000-\u0009\u000b-\u001f\u007f\u200b-\u200f\u2028-\u202e\u2066-\u2069\ufeff]/g, ' ');
  if (!multi) s = s.replace(/\n/g, ' ');
  return s
    .replace(/[ \u00a0]{2,}/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
    .slice(0, max);
}
const PHOTO = /^\/(img\/[a-z0-9-]+\.webp|uploads\/[0-9a-f]{16}\.(png|jpg|gif|webp))$/;
const photoOf = (v) => (typeof v === 'string' && PHOTO.test(v) ? v : '');
/** 버튼이 갈 주소. http(s), 전화, 메일만 받고 나머지는 비운다 */
function safeLink(v) {
  const s = line(v, 300).replace(/\s/g, '');
  if (/^tel:[0-9+*#-]{3,20}$/i.test(s)) return s;
  if (/^mailto:[^\s@"'<>]+@[^\s@"'<>?]+$/i.test(s)) return s;
  if (!/^https?:\/\//i.test(s)) return '';
  try {
    const { href } = new URL(s);
    return /["'<>]/.test(href) ? '' : href.slice(0, 400);
  } catch {
    return '';
  }
}

/** 구역 하나를 정해 둔 칸에 맞춘다. 모르는 구역이면 null */
function cleanSection(input, id) {
  const kind = input && Object.hasOwn(KINDS, input.kind) ? input.kind : '';
  if (!kind) return null;
  const def = KINDS[kind];
  const out = { id, kind, layout: layoutOf(kind, input.layout).key, t: {} };
  const t = input.t && typeof input.t === 'object' ? input.t : {};
  for (const [k, [, max, multi]] of Object.entries(def.text)) out.t[k] = line(t[k], max, multi);
  if (def.item) {
    out.items = (Array.isArray(input.items) ? input.items : [])
      .filter((x) => x && typeof x === 'object')
      .slice(0, def.item.max)
      .map((x) => {
        const item = {};
        for (const [k, spec] of Object.entries(def.item))
          if (Array.isArray(spec)) item[k] = line(x[k], spec[1], k === 'p');
        if (def.item.photo) item.photo = photoOf(x.photo);
        return item;
      });
  }
  if (def.layouts.some((x) => x.photos))
    out.photos = (Array.isArray(input.photos) ? input.photos : []).slice(0, 4).map(photoOf);
  if (kind === 'contact') {
    out.method = ['phone', 'link', 'form'].includes(input.method) ? input.method : 'phone';
    out.link = safeLink(input.link);
  }
  return out;
}

/**
 * 시안 전체를 다듬는다. 맨 위 메뉴와 첫 화면은 앞에, 문의와 맨 아래는 끝에 하나씩 둔다.
 * fill(doc) 은 배치에 모자란 사진과 안내를 채운다(lib/compose.js)
 */
function clean(input, fill) {
  if (!input || typeof input !== 'object' || !Array.isArray(input.sections)) return null;
  const doc = {
    v: 1,
    trade: line(input.trade, 20),
    look: Object.hasOwn(LOOKS, input.look) ? input.look : 'wide',
    palette: Object.hasOwn(PALETTES, input.palette) ? input.palette : 'coal',
    fonts: Object.hasOwn(FONTS, input.fonts) ? input.fonts : 'gothic',
    name: line(input.name, 40),
    sections: [],
  };
  const seen = {};
  const ids = new Set();
  let n = 0;
  for (const x of input.sections.slice(0, 40)) {
    let id = x && /^s\d{1,3}$/.test(x.id) ? x.id : '';
    while (!id || ids.has(id)) id = `s${(n += 1)}`;
    const s = cleanSection(x, id);
    if (!s) continue;
    seen[s.kind] = (seen[s.kind] || 0) + 1;
    if (seen[s.kind] > (KINDS[s.kind].many || 1)) continue;
    ids.add(id);
    doc.sections.push(s);
  }
  for (const kind of ['head', 'hero', 'contact', 'foot']) if (!seen[kind]) return null;
  const one = (kind) => doc.sections.find((s) => s.kind === kind);
  const middle = doc.sections.filter((s) => !KINDS[s.kind].fixed).slice(0, MAX_SECTIONS);
  doc.sections = [one('head'), one('hero'), ...middle, one('contact'), one('foot')];
  return fill ? fill(doc) : doc;
}

/** 시안에 들어 있는 글을 [자리, 글, 이름표] 로 하나씩 꺼낸다 */
function texts(doc) {
  const out = [];
  for (const s of doc.sections) {
    const def = KINDS[s.kind];
    const name = nameOf(s.kind, doc.trade);
    for (const [k, spec] of Object.entries(def.text))
      if (s.t[k])
        out.push({
          path: `${s.id}.t.${k}`,
          text: s.t[k],
          label: `${name}, ${spec[0]}`,
          fact: (def.fact || []).includes(k),
        });
    (s.items || []).forEach((x, i) => {
      for (const [k, spec] of Object.entries(def.item))
        if (Array.isArray(spec) && x[k])
          out.push({
            path: `${s.id}.i.${i}.${k}`,
            text: x[k],
            label: `${name} ${i + 1}, ${spec[0]}`,
            fact: (def.fact || []).includes(k),
          });
    });
  }
  return out;
}
/** 시안에 쓰인 사진 주소 */
function photosIn(doc) {
  const out = new Set();
  for (const s of doc.sections) {
    (s.photos || []).forEach((p) => p && out.add(p));
    (s.items || []).forEach((x) => x.photo && out.add(x.photo));
  }
  return [...out];
}

module.exports = { KINDS, ORDER, layoutOf, nameOf, line, photoOf, safeLink, cleanSection, clean, texts, photosIn };
