/* 고치기 창의 안쪽. 바깥 화면(edit.js)과는 메시지로만 이야기한다. 이 문서는 앱의 쿠키와 저장소에 닿지 못한다 */
(function () {
  const root = document.getElementById('root');
  const css = document.getElementById('css');
  const tell = (type, more) => window.parent.postMessage({ type, ...more }, '*');
  const OWN = `
[data-t]{cursor:text;outline:1.5px dashed transparent;outline-offset:4px;border-radius:2px;min-width:1ch}
[data-t]:hover{outline-color:currentColor}
[data-t]:focus{outline:2.5px solid #1a73e8;outline-offset:4px}
[data-t]:empty::before{content:attr(data-ph);opacity:.45}
[data-fact]{text-decoration:underline dotted 2px;text-underline-offset:5px;text-decoration-skip-ink:none}
[data-p]{cursor:pointer}
[data-p]::after{content:'사진 바꾸기';position:absolute;left:14px;top:14px;z-index:3;padding:7px 13px;border-radius:6px;background:#171b1c;color:#fff;font:600 15px/1.5 'Pretendard Variable',Pretendard,sans-serif;letter-spacing:0;opacity:0}
[data-p]:hover::after,[data-p]:focus-visible::after{opacity:1}
[data-p]:focus-visible{outline:3px solid #1a73e8;outline-offset:3px}
.hero-full .bg{z-index:-1!important}
.hero-full .bg::after{top:96px}
[data-s].sel::before{content:'';position:absolute;inset:0;z-index:4;border:3px solid #1a73e8;pointer-events:none}
@media(hover:none){[data-p]::after{opacity:.86}}
`;
  let picked = '';
  const plain = (el) => el.innerText.replace(/\u00a0/g, ' ').replace(/\n+$/, '');

  function mark(id, scroll) {
    picked = id;
    document.querySelectorAll('[data-s]').forEach((x) => x.classList.toggle('sel', x.dataset.s === id));
    const el = scroll && document.querySelector(`[data-s="${CSS.escape(id)}"]`);
    if (el)
      window.scrollTo({
        top: el.offsetTop - 40,
        behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
      });
  }

  /** 서버가 그린 조각을 넣는다. 글은 서버에서 모두 글자로 바꿔 두었다 */
  function draw(m) {
    const at = document.activeElement && document.activeElement.dataset ? document.activeElement.dataset.t : '';
    const top = window.scrollY;
    css.textContent = m.css + OWN;
    document.querySelectorAll('link[data-font]').forEach((x) => m.fonts.includes(x.href) || x.remove());
    for (const href of m.fonts) {
      if ([...document.querySelectorAll('link[data-font]')].some((x) => x.href === href)) continue;
      const l = document.createElement('link');
      l.rel = 'stylesheet';
      l.href = href;
      l.dataset.font = '';
      document.head.append(l);
    }
    root.innerHTML = m.body;
    document.querySelectorAll('[data-t]').forEach((el) => {
      el.setAttribute('contenteditable', 'plaintext-only');
      if (el.contentEditable !== 'plaintext-only') el.setAttribute('contenteditable', 'true');
      el.setAttribute('role', 'textbox');
      el.setAttribute('aria-label', el.dataset.ph);
      el.spellcheck = false;
    });
    mark(picked, false);
    window.scrollTo(0, top);
    const back = at && document.querySelector(`[data-t="${CSS.escape(at)}"]`);
    if (back) back.focus({ preventScroll: true });
  }

  window.addEventListener('message', (e) => {
    if (e.source !== window.parent || !e.data) return;
    if (e.data.type === 'draw') draw(e.data);
    if (e.data.type === 'mark') mark(String(e.data.id), true);
    if (e.data.type === 'hello') tell('ready');
  });

  /* ── 글 고치기 ── */
  const cut = (el) => {
    const max = Number(el.dataset.max);
    if (plain(el).length <= max) return;
    el.textContent = plain(el).slice(0, max);
    const r = document.createRange();
    r.selectNodeContents(el);
    r.collapse(false);
    getSelection().removeAllRanges();
    getSelection().addRange(r);
    tell('full', { max });
  };
  const send = (el, end) => tell('text', { path: el.dataset.t, value: plain(el), end });
  document.addEventListener('input', (e) => {
    const el = e.target.closest('[data-t]');
    if (!el || e.isComposing) return;
    cut(el);
    send(el, false);
  });
  document.addEventListener('compositionend', (e) => {
    const el = e.target.closest && e.target.closest('[data-t]');
    if (!el) return;
    cut(el);
    send(el, false);
  });
  document.addEventListener('focusin', (e) => {
    const el = e.target.closest('[data-t]');
    if (el) tell('start', { path: el.dataset.t });
  });
  document.addEventListener('focusout', (e) => {
    const el = e.target.closest('[data-t]');
    if (!el) return;
    if (!plain(el)) el.textContent = '';
    send(el, true);
  });
  document.addEventListener('paste', (e) => {
    const el = e.target.closest('[data-t]');
    if (!el || el.contentEditable === 'plaintext-only') return;
    e.preventDefault();
    document.execCommand('insertText', false, e.clipboardData.getData('text/plain'));
  });
  document.addEventListener('keydown', (e) => {
    const el = e.target.closest && e.target.closest('[data-t]');
    if (el && e.key === 'Enter' && !e.isComposing && !('multi' in el.dataset)) {
      e.preventDefault();
      el.blur();
    }
    if (el && e.key === 'Escape') el.blur();
    if (!el && (e.key === 'Enter' || e.key === ' ') && e.target.dataset && e.target.dataset.p) {
      e.preventDefault();
      tell('photo', { path: e.target.dataset.p });
    }
    if (!el && (e.ctrlKey || e.metaKey) && /^[zy]$/i.test(e.key)) {
      e.preventDefault();
      tell(e.shiftKey || /y/i.test(e.key) ? 'redo' : 'undo');
    }
  });

  document.addEventListener('click', (e) => {
    if (e.target.closest('a')) e.preventDefault(); /* 고치는 동안에는 단추를 눌러도 옮겨 가지 않는다 */
    const s = e.target.closest('[data-s]');
    if (s) {
      mark(s.dataset.s, false);
      tell('pick', { id: s.dataset.s });
    }
    if (e.target.closest('[data-t]')) return;
    const p =
      e.target.closest('[data-p]') || (s && !e.target.closest('.b,.tx,h1,p,dl') && s.querySelector('.bg[data-p]'));
    if (p) tell('photo', { path: p.dataset.p });
  });
  tell('ready'); /* 바깥 화면이 늦게 켜지면 hello 를 받고 다시 답한다 */
})();
