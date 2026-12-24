/* 모든 화면이 함께 쓰는 동작: 시안을 폭에 맞춰 줄이기, 보는 폭 바꾸기, 복사, 확인 창, 관리 화면의 목록 */
(function () {
  const all = (q, root = document) => [...root.querySelectorAll(q)];

  /* ── 시안 줄이기. 안의 문서는 PC 폭 그대로 그리고 틀에 맞게 줄여서 보인다 ── */
  function fit(box) {
    const frames = all('iframe', box);
    const want = Number(box.dataset.fit) || 1280;
    const w = box.clientWidth;
    if (!frames.length || !w) return;
    const scale = Math.min(1, w / want);
    frames.forEach((x) => {
      x.style.width = `${Math.round(w / scale)}px`;
      x.style.height = `${Math.ceil(box.clientHeight / scale)}px`;
      x.style.transform = scale === 1 ? 'none' : `scale(${scale})`;
    });
  }
  const watch = new ResizeObserver((list) => list.forEach((x) => fit(x.target)));
  const watchAll = (root) => all('.fit', root).forEach((x) => watch.observe(x));
  watchAll();
  function setWidth(box, width) {
    box.dataset.fit = width;
    box.classList.toggle('phone', width === 390);
    box.style.maxWidth = width === 390 ? '390px' : '';
    fit(box);
  }
  const small = window.matchMedia('(max-width: 860px)').matches;
  all('.seg[data-width]').forEach((seg) => {
    const press = (b) => {
      all('[data-w]', seg).forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
      all(seg.dataset.width).forEach((box) => setWidth(box, Number(b.dataset.w)));
    };
    seg.addEventListener('click', (e) => e.target.closest('[data-w]') && press(e.target.closest('[data-w]')));
    if (small && 'read' in seg.dataset) press(seg.querySelector('[data-w="390"]'));
  });

  /* ── 짧은 알림 ── */
  let timer;
  function toast(text) {
    let el = document.querySelector('.toast');
    if (!el) {
      el = document.createElement('div');
      el.className = 'toast';
      el.setAttribute('role', 'status');
      document.body.append(el);
    }
    el.textContent = text;
    el.hidden = false;
    clearTimeout(timer);
    timer = setTimeout(() => (el.hidden = true), 4200);
  }
  async function copy(text, from) {
    try {
      await navigator.clipboard.writeText(text);
      toast('복사했습니다.');
    } catch {
      if (from) from.select();
      toast('자동으로 복사하지 못했습니다. 글을 직접 복사해 주세요.');
    }
  }
  window.UI = {
    all,
    fit,
    watchAll,
    small,
    toast,
    copy,
    data: () => JSON.parse(document.getElementById('data').dataset.json),
  };

  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-copy],[data-copy-url]');
    if (!b) return;
    const from = document.getElementById(b.dataset.copy);
    copy(from ? from.value : location.href.split(/[?#]/)[0], from);
  });
  /* 문구를 고쳤으면 고친 대로 문자 앱에 넘긴다 */
  all('[data-sms]').forEach((a) => {
    const from = document.getElementById(a.dataset.sms);
    from.addEventListener('input', () => {
      a.href = `${a.href.split('?')[0]}?&body=${encodeURIComponent(from.value)}`;
    });
  });
  document.addEventListener('submit', (e) => {
    const f = e.target;
    if (f.closest('[data-demo]')) {
      e.preventDefault();
      toast('예시 화면에서는 저장하지 않습니다. "내 것으로 시작하기"를 누르면 그대로 쓸 수 있습니다.');
    } else if (f.dataset.ask && !window.confirm(f.dataset.ask)) e.preventDefault();
  });

  /* ── 관리 화면의 목록(휴대전화) ── */
  const menu = document.getElementById('menu');
  const side = document.getElementById('side');
  const shade = document.getElementById('shade');
  if (menu) {
    const open = (on) => {
      side.classList.toggle('open', on);
      shade.classList.toggle('open', on);
      menu.setAttribute('aria-expanded', String(on));
    };
    menu.addEventListener('click', () => open(!side.classList.contains('open')));
    shade.addEventListener('click', () => open(false));
    document.addEventListener('keydown', (e) => e.key === 'Escape' && open(false));
  }

  /* 설정의 탭이 화면보다 넓으면 지금 보는 것이 보이게 옮긴다 */
  const now = document.querySelector('.tabs [aria-current]');
  if (now) now.parentElement.scrollLeft = now.offsetLeft - 60;

  /* ── 처음 준비: 구성을 바꾸면 색과 동의 문구도 그 구성의 것으로 바꾼다 ── */
  all('[name=kind][data-pal]').forEach((k) => {
    k.addEventListener('change', () => {
      const p = document.querySelector(`[name=palette][value=${k.dataset.pal}]`);
      if (p) p.checked = true;
      document.getElementById('purpose').value = k.dataset.purpose;
      document.getElementById('keep').value = k.dataset.keep;
      document.getElementById('items').textContent = k.dataset.items;
    });
  });
})();
