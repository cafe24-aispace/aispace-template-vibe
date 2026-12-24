/* 첫 화면과 질문. 답을 바꾸면 옆의 시안을 새로 부른다. 답은 저장하지 않고 주소로만 보낸다 */
(function () {
  const { all, fit, watchAll, data } = window.UI;
  const D = data();
  const $ = (id) => document.getElementById(id);
  const later = (fn, ms) => {
    let t;
    return () => {
      clearTimeout(t);
      t = setTimeout(fn, ms);
    };
  };
  /** 새 시안을 뒤에서 다 불러온 뒤에 바꿔 끼운다. 그래야 깜빡이지 않는다 */
  function swap(box, src) {
    const now = box.querySelector('iframe:last-of-type');
    if (now.getAttribute('src') === src) return;
    const next = now.cloneNode();
    next.removeAttribute('loading');
    next.style.visibility = 'hidden';
    next.src = src;
    next.dataset.src = src;
    box.dataset.want = src;
    next.addEventListener('load', () => {
      if (box.dataset.want !== src) return next.remove();
      next.style.visibility = '';
      all('iframe', box).forEach((x) => x !== next && x.remove());
    });
    box.append(next);
    fit(box);
  }

  /* ── 첫 화면 ── */
  const begin = $('begin');
  if (begin) {
    const boxes = all('#desk .fit');
    const caps = all('#desk figcaption');
    const show = () => {
      const t = begin.t.value;
      const name = begin.name.value.trim();
      $('nm').placeholder = D.trades[t].sample;
      boxes.forEach((box, i) => swap(box, D.trades[t].url[i] + (name ? `&name=${encodeURIComponent(name)}` : '')));
      caps.forEach((c, i) => (c.textContent = D.names[t][i]));
    };
    all('[name=t]').forEach((x) => x.addEventListener('change', show));
    $('nm').addEventListener('input', later(show, 450));
    if (begin.t.value !== Object.keys(D.trades)[0] || begin.name.value)
      show(); /* 뒤로 왔을 때 브라우저가 답을 되살린 경우 */
  }

  /* ── 질문 ── */
  const form = $('asks');
  if (!form) return;
  const steps = all('.step', form);
  const KEY = 'answers';
  const box = document.querySelector('#look .fit');
  let at = 0;

  const values = () => {
    const f = new FormData(form);
    const o = Object.fromEntries(f);
    o.sections = f.getAll('sections');
    if (o.focus === '직접') o.focus = o.focus_own || '';
    return o;
  };
  /** 지금 묻는 것과 관계있는 곳으로 시안을 옮겨 보인다 */
  const spot = (v) => {
    const key = steps[at].dataset.key;
    if (key === 'contact') return '#contact';
    if (key === 'sections' && last && v.sections.includes(last)) return `#${last}`;
    return '';
  };
  let last = '';
  const draw = () => {
    const v = values();
    const q = new URLSearchParams({
      trade: v.trade,
      name: v.name || '',
      when: v.when || '',
      focus: v.focus || '',
      mood: v.mood || '',
      sections: v.sections.join(','),
      method: v.method || '',
    });
    if (!form.elements.sections) q.set('sections', D.trades[v.trade].sections.join(','));
    swap(box, `/v/look?${q}${spot(v)}`);
  };
  const keep = () => {
    try {
      sessionStorage.setItem(KEY, JSON.stringify({ at, v: [...new FormData(form)] }));
    } catch {
      /* 저장할 수 없는 브라우저에서는 새로고침하면 처음부터 답한다 */
    }
  };

  /** 업종에 따라 달라지는 것: 보여 주고 싶은 것, 필요한 구역, 이름과 날짜의 예 */
  function forTrade(reset) {
    const t = D.trades[form.elements.trade.value];
    if (form.elements.name) form.elements.name.placeholder = t.sample;
    if (form.elements.when) form.elements.when.placeholder = t.when;
    all('#focus .opt').forEach((x, i) => {
      const f = t.focus[i];
      if (!f) return;
      const input = x.querySelector('input');
      input.value = f.label;
      x.querySelector('b').textContent = f.label;
      x.querySelector('small').textContent = f.title;
      if (reset && !i) input.checked = true;
    });
    all('#parts input').forEach((x) => {
      if (x.value === 'menu') x.closest('.opt').querySelector('b').textContent = t.nav;
      if (reset) x.checked = t.sections.includes(x.value);
    });
    all('.sw3').forEach((x) => {
      x.replaceChildren(
        ...t.chips[x.dataset.mood].map((set) => {
          const s = document.createElement('span');
          s.className = 'chips';
          set.forEach((c) => (s.appendChild(document.createElement('i')).style.background = c));
          return s;
        }),
      );
    });
  }

  function show(i, focus) {
    at = Math.max(0, Math.min(steps.length - 1, i));
    steps.forEach((s, n) => s.classList.toggle('on', n === at));
    $('count').textContent = `${steps.length}개 가운데 ${at + 1}번째`;
    $('bar').style.width = `${((at + 1) / steps.length) * 100}%`;
    $('prev').hidden = at === 0;
    $('next').hidden = at === steps.length - 1;
    $('done').hidden = at !== steps.length - 1;
    if (focus) {
      const input = steps[at].querySelector('input:checked, input:not([type=radio]), input');
      if (input) input.focus({ preventScroll: true });
      /* 휴대전화에서는 시안이 위에 붙어 있으므로 그 높이만큼 덜 올린다. 질문이 시안 뒤로 숨지 않는다 */
      form.style.scrollMarginTop =
        window.innerWidth > 860 ? '' : `${form.parentElement.querySelector('.desk').offsetHeight}px`;
      form.scrollIntoView({ block: 'start' });
    }
    keep();
  }
  const answered = () => {
    const s = steps[at];
    if (!('need' in s.dataset)) return true;
    const input = s.querySelector('input:not([type=radio])');
    if (input ? input.value.trim() : s.querySelector(':checked')) return true;
    window.UI.toast('이 질문에는 꼭 답해 주세요.');
    return false;
  };

  form.classList.add('steps');
  form.querySelector('.prog').hidden = false;
  let start = D.chosen ? 1 : 0;
  try {
    const old = JSON.parse(sessionStorage.getItem(KEY) || 'null');
    const chosen = form.elements.trade.value;
    /* 새로고침하거나 뒤로 왔을 때 답을 되살린다. 첫 화면에서 다른 업종을 골라 왔으면 새로 시작한다 */
    if (old && !D.draft && (!D.chosen || new Map(old.v).get('trade') === chosen)) {
      const typed = form.elements.name.value;
      const v = new Map(old.v);
      if (D.trades[v.get('trade')]) {
        form.elements.trade.value = v.get('trade');
        forTrade(false);
        for (const el of form.elements) {
          if (!el.name || el.type === 'hidden' || el.name === 'trade') continue;
          if (el.type === 'checkbox') el.checked = old.v.some(([k, x]) => k === el.name && x === el.value);
          else if (el.type === 'radio') el.checked = v.get(el.name) === el.value;
          else if (v.has(el.name)) el.value = v.get(el.name);
        }
        if (typed) form.elements.name.value = typed;
        if (!D.chosen) start = old.at;
      }
    }
  } catch {
    /* 읽을 수 없으면 처음부터 답한다 */
  }
  show(start, false);
  draw();

  const slow = later(draw, 450);
  form.addEventListener('input', (e) => {
    if (e.target.type === 'text') slow();
    keep();
  });
  form.addEventListener('change', (e) => {
    if (e.target.name === 'trade') forTrade(true);
    if (e.target.name === 'sections') last = e.target.checked ? e.target.value : '';
    if (e.target.name === 'focus' && e.target.value === '직접') form.elements.focus_own.focus();
    draw();
    keep();
  });
  if (form.elements.focus_own)
    form.elements.focus_own.addEventListener('focus', () => {
      const own = all('[name=focus]').at(-1);
      if (!own.checked) {
        own.checked = true;
        draw();
      }
    });
  $('prev').addEventListener('click', () => show(at - 1, true));
  $('next').addEventListener('click', () => {
    if (answered()) {
      show(at + 1, true);
      draw();
    }
  });
  form.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && e.target.matches('input') && at < steps.length - 1 && !e.isComposing) {
      e.preventDefault();
      $('next').click();
    }
  });
  form.addEventListener('submit', (e) => {
    if (!answered()) e.preventDefault();
  });
  watchAll();
})();
