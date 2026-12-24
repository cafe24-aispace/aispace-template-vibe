/* 고치기 화면. 시안(doc)을 이 화면이 들고 있고, 바뀔 때마다 서버에 보내 저장한 뒤 다시 그린 것을 안쪽 창(frame.js)에 넣는다 */
(function () {
  const { all, watchAll, small: phone, toast, copy, data } = window.UI;
  const D = data();
  const $ = (id) => document.getElementById(id);
  const api = (what = '') => `/api/d/${D.token}${what ? `/${what}` : ''}`;
  const frame = $('page');
  const clone = (o) => JSON.parse(JSON.stringify(o));

  let doc = D.sample;
  let rev = D.rev;
  let cur = D.cur;
  let view = null;
  let ready = false;
  let tab = 'parts';
  let picked = '';
  let comments = D.comments;

  /* ── 요소 만들기. 글은 언제나 글자로만 넣는다 ── */
  function el(tag, attrs = {}, ...kids) {
    const x = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs)) {
      if (v === false || v == null) continue;
      if (k === 'on') Object.entries(v).forEach(([name, fn]) => x.addEventListener(name, fn));
      else if (k === 'class') x.className = v;
      else x.setAttribute(k, v === true ? '' : v);
    }
    x.append(...kids.flat().filter((y) => y !== null && y !== undefined && y !== false));
    return x;
  }
  const NS = 'http://www.w3.org/2000/svg';
  function wire(text) {
    const svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('class', 'wire');
    svg.setAttribute('viewBox', '0 0 48 32');
    svg.setAttribute('aria-hidden', 'true');
    for (const part of text.split(' ')) {
      const [x, y, width, height] = part.slice(1).split(',');
      const r = document.createElementNS(NS, 'rect');
      Object.entries({ class: `w-${part[0]}`, x, y, width, height }).forEach(([k, v]) => r.setAttribute(k, v));
      svg.append(r);
    }
    return svg;
  }
  const PATHS = { up: 'm6 14.5 6-6 6 6', down: 'm6 9.5 6 6 6-6', close: 'M6 6l12 12M18 6 6 18' };
  function icon(name) {
    const svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('class', 'ic');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('aria-hidden', 'true');
    svg.appendChild(document.createElementNS(NS, 'path')).setAttribute('d', PATHS[name]);
    return svg;
  }
  const small = (name, label, fn, off) =>
    el('button', { type: 'button', class: 'ibtn', 'aria-label': label, disabled: off, on: { click: fn } }, icon(name));
  const chips = (list) =>
    el(
      'span',
      { class: 'chips', 'aria-hidden': 'true' },
      list.map((c) => {
        const i = el('i');
        i.style.background = c;
        return i;
      }),
    );

  /* ── 저장. 한 번에 하나씩 차례로 보낸다 ── */
  const saved = $('saved');
  const state = (text, bad) => {
    saved.textContent = text;
    saved.classList.toggle('bad', Boolean(bad));
  };
  let dirty = false;
  let extra = null; /* 구역 넣기처럼 서버가 채워 줄 것 */
  let redraw = false;
  let running = null;
  let timer;
  function change({ draw = true, more = null, wait = 0 } = {}) {
    dirty = true;
    redraw = redraw || draw;
    if (more) extra = { ...extra, ...more };
    state('저장하는 중입니다');
    clearTimeout(timer);
    timer = setTimeout(flush, wait);
  }
  /** 남은 것을 모두 저장한다. 다 저장했으면 참 */
  async function flush() {
    clearTimeout(timer);
    if (running) {
      await running;
      return dirty ? flush() : true;
    }
    if (!dirty) return true;
    running = push();
    const okay = await running;
    running = null;
    return okay && dirty ? flush() : okay;
  }
  async function call(what, body) {
    const res = await fetch(api(what), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    return { code: res.status, ...(await res.json()) };
  }
  async function push() {
    const body = { doc, rev, ...extra };
    const wasDraw = redraw;
    dirty = false;
    redraw = false;
    extra = null;
    try {
      const r = await call('', body);
      if (r.code === 409 && r.stale) {
        undo.push(clone(doc));
        take(r);
        toast(
          '다른 창에서 먼저 고친 것이 있어 그 시안으로 바꿨습니다. 되돌리기를 누르면 방금 고치던 것으로 돌아갑니다.',
        );
      } else if (!r.ok) {
        state('저장하지 못했습니다', true);
        toast(r.error || '저장하지 못했습니다. 잠시 뒤에 다시 해 주세요.');
        return false;
      } else {
        rev = r.rev;
        view = r.view;
        if (!dirty) doc = r.doc;
        if (r.added) picked = r.added;
        if (wasDraw) paint(r.added);
      }
      state('저장했습니다');
      tools();
      return true;
    } catch {
      dirty = true;
      redraw = redraw || wasDraw;
      extra = body.add || body.fix ? { add: body.add, fix: body.fix } : extra;
      state('저장하지 못했습니다. 다시 해 보는 중입니다', true);
      if (phone) toast('연결이 끊겨 저장하지 못했습니다. 연결되면 다시 저장합니다.');
      timer = setTimeout(flush, 4000);
      return false;
    }
  }
  /** 서버가 준 시안으로 통째로 바꾼다 */
  function take(r) {
    doc = r.doc;
    rev = r.rev;
    cur = r.cur;
    view = r.view;
    paint();
  }
  window.addEventListener('pagehide', () => {
    if (dirty)
      fetch(api(), {
        method: 'POST',
        keepalive: true,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ doc, rev, ...extra }),
      });
  });
  /* 의뢰하거나 파일로 받기 전에 남은 것을 먼저 저장한다 */
  const first = (el2, go) =>
    el2 &&
    el2.addEventListener(el2.tagName === 'FORM' ? 'submit' : 'click', async (e) => {
      if (!dirty && !running) return;
      e.preventDefault();
      if (await flush()) go();
    });
  const send = $('send');
  if (send)
    first(send, () =>
      send.tagName === 'FORM' ? send.requestSubmit(send.querySelector('button')) : (location.href = send.href),
    );
  first($('file'), () => (location.href = $('file').href));

  /* ── 안쪽 창에 그리기 ── */
  function paint(goTo) {
    $('title').textContent = doc.name;
    document.title = document.title.replace(/^.*? 고치기/, `${doc.name} 고치기`);
    if (ready && view) frame.contentWindow.postMessage({ type: 'draw', ...view }, '*');
    if (ready && goTo) frame.contentWindow.postMessage({ type: 'mark', id: goTo }, '*');
    panel();
    tools();
  }

  /* ── 되돌리기와 다시 하기 ── */
  const undo = [];
  const redo = [];
  const keep = () => {
    undo.push(clone(doc));
    if (undo.length > 80) undo.shift();
    redo.length = 0;
  };
  /** 시안을 바꾸는 일은 모두 여기를 거친다. 바꾸기 전 모습을 남기고, 바꾼 뒤 저장한다 */
  function act(fn, more) {
    keep();
    fn(doc);
    change({ more });
    panel();
    tools();
  }
  function step(from, to) {
    if (!from.length) return;
    to.push(clone(doc));
    doc = from.pop();
    change();
    panel();
    tools();
  }
  function tools() {
    $('undo').disabled = !undo.length;
    $('redo').disabled = !redo.length;
  }
  $('undo').addEventListener('click', () => step(undo, redo));
  $('redo').addEventListener('click', () => step(redo, undo));
  document.addEventListener('keydown', (e) => {
    if (!(e.ctrlKey || e.metaKey) || !/^[zy]$/i.test(e.key) || e.target.matches('input,textarea')) return;
    e.preventDefault();
    if (e.shiftKey || /y/i.test(e.key)) step(redo, undo);
    else step(undo, redo);
  });

  /* ── 안쪽 창에서 온 말 ── */
  /** 글 자리(s3.t.title, s3.i.0.price)나 사진 자리(s3.photos.1, s3.i.0.photo)를 찾아 [담긴 곳, 칸]으로 */
  function find(path) {
    if (path === 'name') return [doc, 'name'];
    const [id, a, b, c] = path.split('.');
    const s = doc.sections.find((x) => x.id === id);
    if (!s) return null;
    if (a === 't') return [s.t, b];
    if (a === 'photos') return [(s.photos = s.photos || []), Number(b)];
    return s.items && s.items[b] ? [s.items[b], c] : null;
  }
  let before = null;
  window.addEventListener('message', (e) => {
    if (e.source !== frame.contentWindow || !e.data) return;
    const m = e.data;
    if (m.type === 'ready' && !ready) {
      ready = true;
      if (view) paint();
    }
    if (m.type === 'pick') {
      picked = String(m.id);
      if (tab === 'parts') panel(true);
    }
    if (m.type === 'start') before = clone(doc);
    if (m.type === 'text') {
      const at = find(String(m.path));
      if (!at) return;
      const value = String(m.value);
      if (at[0][at[1]] !== value) {
        at[0][at[1]] = value;
        change({ draw: false, wait: 600 });
      }
      if (m.end && before && JSON.stringify(before) !== JSON.stringify(doc)) {
        undo.push(before);
        redo.length = 0;
        before = null;
        tools();
        change({ draw: true }); /* 이름처럼 여러 곳에 나오는 글과 글자 크기를 다시 맞춘다 */
      }
    }
    if (m.type === 'photo') photos(String(m.path));
    if (m.type === 'undo') step(undo, redo);
    if (m.type === 'redo') step(redo, undo);
    if (m.type === 'full') toast(`여기에는 ${Number(m.max)}자까지 적을 수 있습니다.`);
  });

  /* ── 왼쪽 도구 ── */
  const body = $('pbody');
  const pane = $('panel');
  function panel(scroll) {
    all('[data-tab]').forEach(
      (b) => b.getAttribute('role') === 'tab' && b.setAttribute('aria-selected', String(b.dataset.tab === tab)),
    );
    const top = body.scrollTop;
    body.replaceChildren(...{ parts, style, notes }[tab]());
    body.scrollTop = top;
    const on = scroll && body.querySelector('.sec.on');
    if (on) on.scrollIntoView({ block: 'nearest' });
  }
  all('[data-tab]').forEach((b) =>
    b.addEventListener('click', () => {
      const again = pane.classList.contains('open') && tab === b.dataset.tab && b.getAttribute('role') !== 'tab';
      tab = b.dataset.tab;
      panel();
      pane.classList.toggle('open', !again);
    }),
  );
  $('main').addEventListener('click', () => pane.classList.remove('open'));
  window.addEventListener('blur', () => document.activeElement === frame && pane.classList.remove('open'));

  /* 구역 */
  function parts() {
    const list = doc.sections.map((s, i) => row(s, i));
    const add = D.middle.filter((k) => doc.sections.filter((s) => s.kind === k).length < D.kinds[k].many);
    return [
      el('div', {}, list),
      add.length ? el('h2', {}, '구역 넣기') : null,
      el(
        'div',
        { class: 'adds' },
        add.map((k) =>
          el(
            'button',
            {
              type: 'button',
              class: 'btn btn-sm',
              'data-add': k,
              on: {
                click: () => {
                  keep();
                  change({ more: { add: { kind: k, after: picked } } });
                },
              },
            },
            D.kinds[k].name,
          ),
        ),
      ),
    ].filter(Boolean);
  }
  function row(s, i) {
    const K = D.kinds[s.kind];
    const lay = K.layouts.find((x) => x.key === s.layout) || K.layouts[0];
    const on = picked === s.id;
    const open = () => {
      picked = on ? '' : s.id;
      panel();
      if (ready) frame.contentWindow.postMessage({ type: 'mark', id: picked }, '*');
    };
    const can = (n) => doc.sections[n] && !D.kinds[doc.sections[n].kind].fixed;
    const move = (to) => () => act((d) => d.sections.splice(to, 0, d.sections.splice(i, 1)[0]));
    return el(
      'section',
      { class: `sec${on ? ' on' : ''}`, 'data-id': s.id },
      el(
        'div',
        { class: 'sh' },
        el(
          'button',
          { type: 'button', class: 'sn', 'aria-expanded': String(on), on: { click: open } },
          wire(lay.wire),
          el('span', {}, K.name),
        ),
        K.fixed
          ? null
          : [
              small('up', `${K.name} 위로`, move(i - 1), !can(i - 1)),
              small('down', `${K.name} 아래로`, move(i + 1), !can(i + 1)),
            ],
      ),
      on ? el('div', { class: 'in' }, detail(s, K)) : null,
    );
  }
  function detail(s, K) {
    const set = (key) => () =>
      act(
        () => {
          s = doc.sections.find((x) => x.id === s.id);
          s.layout = key;
        },
        { fix: [s.id] },
      );
    const out = [];
    if (K.layouts.length > 1)
      out.push(
        el('h3', {}, '배치'),
        el(
          'div',
          { class: 'lays' },
          K.layouts.map((l) =>
            el(
              'button',
              {
                type: 'button',
                'aria-pressed': String(l.key === s.layout),
                'data-lay': l.key,
                on: { click: set(l.key) },
              },
              wire(l.wire),
              el('span', {}, l.name),
            ),
          ),
        ),
      );
    if (s.kind === 'contact') out.push(...reach(s));
    if (K.item && s.items) out.push(...items(s, K));
    if (D.ai && s.kind !== 'head' && s.kind !== 'foot') out.push(...rewrite(s, K));
    if (!K.fixed)
      out.push(
        el(
          'div',
          { class: 'mt' },
          el(
            'button',
            {
              type: 'button',
              class: 'btn btn-sm btn-danger',
              on: {
                click: () => {
                  picked = '';
                  act((d) =>
                    d.sections.splice(
                      d.sections.findIndex((x) => x.id === s.id),
                      1,
                    ),
                  );
                },
              },
            },
            '이 구역 빼기',
          ),
        ),
      );
    return out;
  }
  /** 되풀이하는 항목: 순서 바꾸기, 빼기, 넣기 */
  function items(s, K) {
    const at = () => doc.sections.find((x) => x.id === s.id).items;
    const nameOf = (x) => (x[K.item.first] || x.p || '').replace(/\n/g, ' ') || '빈 항목';
    const fresh = () => ({
      ...Object.fromEntries(K.item.keys.map((k) => [k, ''])),
      [K.item.first]: s.kind === 'photos' ? '사진 설명' : '새 항목',
      ...(s.kind === 'photos' ? { photo: D.photos[s.items.length % D.photos.length] } : {}),
    });
    return [
      el('h3', {}, s.kind === 'photos' ? '사진' : '항목'),
      el(
        'ul',
        { class: 'its' },
        s.items.map((x, i) =>
          el(
            'li',
            {},
            el('span', {}, nameOf(x)),
            small('up', `${nameOf(x)} 위로`, () => act(() => at().splice(i - 1, 0, at().splice(i, 1)[0])), i === 0),
            small(
              'down',
              `${nameOf(x)} 아래로`,
              () => act(() => at().splice(i + 1, 0, at().splice(i, 1)[0])),
              i === s.items.length - 1,
            ),
            small('close', `${nameOf(x)} 빼기`, () => act(() => at().splice(i, 1))),
          ),
        ),
      ),
      s.items.length < K.item.max
        ? el(
            'button',
            { type: 'button', class: 'btn btn-sm mt', on: { click: () => act(() => at().push(fresh())) } },
            '항목 넣기',
          )
        : null,
    ];
  }
  function reach(s) {
    const now = () => doc.sections.find((x) => x.id === s.id);
    const link = el('input', {
      value: s.link || '',
      placeholder: 'https:// 로 시작하는 주소',
      'aria-label': '버튼이 갈 주소',
      maxlength: 300,
      inputmode: 'url',
    });
    link.addEventListener('change', () => {
      const v = link.value.trim();
      if (v && !/^(https?:\/\/|tel:|mailto:)/i.test(v))
        return toast('https:// 로 시작하는 주소를 적어 주세요. 전화는 tel:, 메일은 mailto: 로 시작합니다.');
      return act(() => (now().link = v));
    });
    return [
      el('h3', {}, '버튼을 누르면'),
      el(
        'div',
        { class: 'adds' },
        Object.entries(D.methods).map(([k, name]) =>
          el(
            'button',
            {
              type: 'button',
              class: `btn btn-sm${s.method === k ? ' btn-primary' : ''}`,
              'aria-pressed': String(s.method === k),
              on: { click: () => act(() => (now().method = k)) },
            },
            name,
          ),
        ),
      ),
      s.method === 'link' ? el('div', { class: 'mt' }, link) : null,
    ];
  }
  function rewrite(s, K) {
    if (D.ai === 'demo')
      return [
        el('h3', {}, 'AI로 다시 쓰기'),
        el(
          'p',
          { class: 'hint' },
          'AI 키를 넣으면 한두 문장만 적어 이 구역의 글을 다시 쓸 수 있습니다. 지금은 연결하지 않아 쓸 수 없습니다.',
        ),
      ];
    const want = el('textarea', {
      rows: 3,
      maxlength: 500,
      'aria-label': '넣고 싶은 내용',
      placeholder: '예: 20년 된 동네 빵집이고 통밀빵이 유명합니다',
    });
    const go = el('button', { type: 'button', class: 'btn btn-sm' }, '이 구역 글 다시 쓰기');
    go.addEventListener('click', async () => {
      if (!(await flush())) return;
      go.disabled = true;
      go.textContent = '쓰고 있습니다';
      const old = clone(doc);
      try {
        const r = await call('ai', { section: s.id, want: want.value });
        if (r.ok) {
          undo.push(old);
          redo.length = 0;
          take(r);
          toast(`${K.name}의 글을 다시 썼습니다. 사실과 다른 곳이 없는지 읽어 보고 고쳐 주세요.`);
        } else toast(r.error);
      } catch {
        toast('연결이 끊겼습니다. 다시 눌러 주세요.');
      }
      go.disabled = false;
      go.textContent = '이 구역 글 다시 쓰기';
    });
    return [el('h3', {}, 'AI로 다시 쓰기'), want, el('p', { class: 'hint' }, D.aiNotice), go];
  }

  /* 색과 글꼴 */
  const letters = (f) => {
    const x = el('span', {}, f.name);
    x.style.fontFamily = f.head;
    x.style.fontWeight = f.weight;
    return x;
  };
  function style() {
    const choose = (key, value) => () => act((d) => (d[key] = value));
    return [
      ...(phone ? [el('h2', {}, '보는 폭'), widths()] : []),
      el('h2', {}, '색'),
      el(
        'div',
        { class: 'plist' },
        D.palettes.map((p) =>
          el(
            'button',
            {
              type: 'button',
              'aria-pressed': String(doc.palette === p.key),
              'data-pal': p.key,
              on: { click: choose('palette', p.key) },
            },
            chips(p.c),
            el('span', {}, p.name),
          ),
        ),
      ),
      el('h2', {}, '글꼴'),
      el(
        'div',
        { class: 'plist fonts' },
        D.fonts.map((f) =>
          el(
            'button',
            {
              type: 'button',
              'aria-pressed': String(doc.fonts === f.key),
              'data-font': f.key,
              on: { click: choose('fonts', f.key) },
            },
            letters(f),
          ),
        ),
      ),
      el('h2', {}, '처음 받은 세 시안'),
      el('p', { class: 'hint' }, '시안마다 고친 내용을 따로 저장합니다. 옮겨 갔다가 돌아와도 그대로 있습니다.'),
      el(
        'div',
        { class: 'plist lk mt' },
        D.looks.map((name, i) =>
          el(
            'button',
            { type: 'button', 'aria-pressed': String(cur === i), 'data-cur': i, on: { click: () => jump(i) } },
            el('span', {}, `${i + 1}. ${name}`),
          ),
        ),
      ),
    ];
  }
  /** 휴대전화에서는 위쪽에 자리가 없어 폭 바꾸기를 여기에 둔다. 누르면 위쪽의 숨은 단추를 대신 누른다 */
  function widths() {
    const now = document.querySelector('.et .seg [aria-pressed=true]').dataset.w;
    const one = (w, name) =>
      el(
        'button',
        {
          type: 'button',
          'aria-pressed': String(w === now),
          on: {
            click: () => {
              document.querySelector(`.et .seg [data-w="${w}"]`).click();
              panel();
            },
          },
        },
        el('span', {}, name),
      );
    return el('div', { class: 'plist' }, one('390', '휴대전화'), one('1280', 'PC'));
  }
  async function jump(i) {
    if (i === cur || !(await flush())) return;
    const r = await call('', { cur: i });
    if (!r.ok) return toast(r.error);
    undo.length = redo.length = 0;
    picked = '';
    take(r);
  }

  /* 의견 */
  function notes() {
    $('noteN').textContent = comments.length || '';
    const settle = (c, more) => async () => {
      const r = await call('note', { id: c.id, ...more });
      if (!r.ok) return toast(r.error);
      comments = r.comments;
      panel();
    };
    return [
      comments.length
        ? null
        : el(
            'p',
            { class: 'muted' },
            '받은 의견이 없습니다. 위의 "보여 주기"에서 주소를 열어 함께 보는 분께 보내 보세요.',
          ),
      el(
        'ul',
        { class: 'cm' },
        [...comments].reverse().map((c) =>
          el(
            'li',
            { class: c.done ? 'done' : '' },
            el('p', {}, c.text),
            el('span', {}, [c.view, c.where].filter(Boolean).join(', ')),
            el(
              'div',
              { class: 'row' },
              c.section
                ? el(
                    'button',
                    {
                      type: 'button',
                      class: 'btn btn-sm',
                      on: {
                        click: () => {
                          picked = c.section;
                          frame.contentWindow.postMessage({ type: 'mark', id: c.section }, '*');
                        },
                      },
                    },
                    '그 자리 보기',
                  )
                : null,
              el(
                'button',
                { type: 'button', class: 'btn btn-sm', on: { click: settle(c, { done: !c.done }) } },
                c.done ? '반영 안 함으로' : '반영함',
              ),
              el('button', { type: 'button', class: 'btn btn-sm', on: { click: settle(c, { drop: true }) } }, '지우기'),
            ),
          ),
        ),
      ),
    ].filter(Boolean);
  }

  /* ── 사진 바꾸기 ── */
  const dialog = (box, title, ...kids) => {
    box.replaceChildren(
      el(
        'div',
        { class: 'dh' },
        el('h2', {}, title),
        el(
          'button',
          { type: 'button', class: 'ibtn', 'aria-label': '닫기', on: { click: () => box.close() } },
          icon('close'),
        ),
      ),
      ...kids,
    );
    if (!box.open) box.showModal();
  };
  all('dialog').forEach((x) => x.addEventListener('click', (e) => e.target === x && x.close()));
  const mine = new Set();
  const uploaded = (o) => JSON.stringify(o).match(/\/uploads\/[0-9a-f]{16}\.\w+/g) || [];
  function photos(path) {
    const box = $('photos');
    uploaded(doc).forEach((u) => mine.add(u));
    const put = (url) => {
      box.close();
      act(() => {
        const at = find(path);
        if (at) at[0][at[1]] = url;
      });
    };
    const file = el('input', { type: 'file', accept: 'image/png,image/jpeg,image/webp,image/gif', hidden: true });
    const pick = el(
      'button',
      { type: 'button', class: 'btn btn-primary', on: { click: () => file.click() } },
      '내 사진 올리기',
    );
    file.addEventListener('change', async () => {
      if (!file.files[0]) return;
      pick.disabled = true;
      pick.textContent = '올리는 중입니다';
      try {
        const r = await fetch(api('photo'), { method: 'POST', body: await shrink(file.files[0]) }).then((x) =>
          x.json(),
        );
        if (r.ok) {
          mine.add(r.url);
          return put(r.url);
        }
        toast(r.error);
      } catch {
        toast('사진을 읽지 못했습니다. JPG나 PNG 파일로 다시 올려 주세요.');
      }
      pick.disabled = false;
      pick.textContent = '내 사진 올리기';
      file.value = '';
    });
    dialog(
      box,
      '사진 바꾸기',
      el(
        'div',
        { class: 'ph3' },
        [...mine, ...D.photos].map((u, i) =>
          el(
            'button',
            { type: 'button', 'aria-label': `${i + 1}번째 사진 넣기`, 'data-u': u, on: { click: () => put(u) } },
            el('img', { src: u, alt: '' }),
          ),
        ),
      ),
      el(
        'div',
        { class: 'row' },
        pick,
        file,
        el('button', { type: 'button', class: 'btn', on: { click: () => put('') } }, '사진 빼기'),
      ),
      el(
        'p',
        { class: 'hint mt' },
        `위의 사진은 예시입니다. 내 사진은 ${D.maxUploads}장까지 올릴 수 있고, 긴 쪽 1,800픽셀로 줄여 저장합니다.`,
      ),
    );
  }
  /** 큰 사진은 올리기 전에 줄인다. 움직이는 GIF 는 그대로 둔다 */
  async function shrink(file) {
    if (file.type === 'image/gif') return file;
    const bmp = await createImageBitmap(file);
    const k = Math.min(1, 1800 / Math.max(bmp.width, bmp.height));
    const c = document.createElement('canvas');
    c.width = Math.round(bmp.width * k);
    c.height = Math.round(bmp.height * k);
    c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
    const small2 = await new Promise((done) =>
      c.toBlob(done, file.type === 'image/png' && k === 1 ? 'image/png' : 'image/jpeg', 0.84),
    );
    return small2 && (k < 1 || small2.size < file.size) ? small2 : file;
  }

  /* ── 보여 주기 ── */
  function sharing() {
    const set = async (on) => {
      const r = await call('share', { on });
      if (!r.ok) return toast(r.error);
      D.shared = r.shared;
      D.url = r.url;
      sharing();
    };
    const url = el('input', { value: D.url, readonly: true, 'aria-label': '보여 줄 주소' });
    dialog(
      $('sharing'),
      '다른 사람에게 보여 주기',
      ...(D.shared
        ? [
            el(
              'p',
              { class: 'muted' },
              '이 주소를 받은 사람은 시안을 보고 의견을 남길 수 있습니다. 고칠 수는 없습니다. 고친 내용은 바로 보입니다.',
            ),
            el(
              'div',
              { class: 'copy' },
              url,
              el(
                'button',
                { type: 'button', class: 'btn btn-primary', on: { click: () => copy(D.url, url) } },
                '주소 복사',
              ),
            ),
            el(
              'div',
              { class: 'row' },
              el('a', { class: 'btn', href: D.url, target: '_blank', rel: 'noopener' }, '열어 보기'),
              el(
                'button',
                { type: 'button', class: 'btn btn-danger', on: { click: () => set(false) } },
                '보여 주기 멈추기',
              ),
            ),
            el('p', { class: 'hint mt' }, '멈추면 이 주소는 바로 열리지 않습니다. 다시 켜면 새 주소가 됩니다.'),
          ]
        : [
            el('p', { class: 'muted' }, '주소를 만들면 그 주소를 받은 사람만 이 시안을 볼 수 있습니다.'),
            el(
              'p',
              { class: 'mt' },
              el(
                'button',
                { type: 'button', class: 'btn btn-primary', on: { click: () => set(true) } },
                '보여 줄 주소 만들기',
              ),
            ),
          ]),
      phone && $('file')
        ? el(
            'p',
            { class: 'mt' },
            el('button', { type: 'button', class: 'btn', on: { click: () => $('file').click() } }, '파일로 받기'),
          )
        : '',
      el('h2', { class: 'mt' }, '내가 이어서 고치려면'),
      el(
        'p',
        { class: 'muted' },
        '지금 주소창에 있는 주소를 저장해 두세요. 이 주소를 아는 사람은 시안을 고칠 수 있으니 다른 사람에게는 위의 주소를 보내 주세요.',
      ),
      el(
        'p',
        { class: 'mt' },
        el(
          'button',
          { type: 'button', class: 'btn', on: { click: () => copy(location.href.split(/[?#]/)[0]) } },
          '이어서 고치는 주소 복사',
        ),
      ),
    );
  }
  $('share').addEventListener('click', sharing);

  /* ── 시작 ── 안쪽 창이 먼저 켜져서 보낸 말을 놓쳤을 수 있으니 한 번 더 묻는다 */
  frame.contentWindow.postMessage({ type: 'hello' }, '*');
  fetch(api())
    .then((r) => r.json())
    .then((r) => (r.ok ? take(r) : toast(r.error)))
    .catch(() => toast('시안을 불러오지 못했습니다. 새로고침해 주세요.'));
  panel();
  tools();
  watchAll();
})();
