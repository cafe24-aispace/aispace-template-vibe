/**
 * 초안 생성 — 프롬프트를 받아 HTML 한 장을 만든다. 의존성 0.
 *
 * 만드는 것의 범위를 좁게 고정한다.
 *   · HTML + CSS 한 장. 자바스크립트 없음.
 *   · 외부 자원(폰트·이미지·스크립트) 없음. 시스템 글꼴과 CSS 도형만.
 * 랜딩 초안에 JS 가 필요하지 않고, 없으면 위험도 사라진다. 좁히는 게 기능이다.
 *
 * 키가 없으면 준비된 예시를 돌려준다 — 흐름을 끝까지 체험할 수 있게.
 */
const ai = require('./ai');
const sanitize = require('./sanitize');
const samples = require('./samples');

const SYSTEM = [
  '너는 한 장짜리 웹페이지 초안을 만드는 디자이너다. 한국어 사이트를 만든다.',
  '',
  '반드시 지킬 것:',
  '1. 완결된 HTML 문서 하나만 출력한다. 설명·인사·코드펜스를 붙이지 않는다.',
  '2. CSS 는 <head> 안 <style> 블록 하나에 넣는다.',
  '3. 자바스크립트를 쓰지 않는다. <script> 를 절대 넣지 않는다.',
  '4. 외부 자원을 쓰지 않는다. 외부 폰트·이미지·CDN 링크 금지.',
  '   글꼴은 시스템 스택을 쓴다: -apple-system, BlinkMacSystemFont, "Segoe UI",',
  '   "Apple SD Gothic Neo", "Malgun Gothic", sans-serif',
  '   그림이 필요하면 CSS 그라디언트·도형으로 만든다. <img> 대신 <div> 를 쓴다.',
  '5. 좁은 화면에서 깨지지 않게 한다. 한글은 word-break:keep-all 로 어절 단위로 끊는다.',
  '6. 글은 실제로 읽을 수 있는 내용으로 쓴다. "여기에 텍스트" 같은 자리표시 문구를 쓰지 않는다.',
  '7. 색은 강조색 하나를 정해 절제해서 쓴다. 무지개처럼 쓰지 않는다.',
].join('\n');

/** 브랜드 설정을 프롬프트에 얹는다 — 내 서비스처럼 보이게 하는 지점 */
function brandHint(s) {
  const out = [];
  if (s.brand_accent) out.push(`강조색은 ${s.brand_accent} 를 쓴다.`);
  if (s.brand_tone) out.push(`분위기는 ${s.brand_tone} 으로 한다.`);
  if (s.brand_rule) out.push(String(s.brand_rule).trim());
  return out.length ? '\n\n추가 지침:\n' + out.map((x) => '- ' + x).join('\n') : '';
}

/**
 * 만든다.
 * @param {string} prompt 사용자가 적은 것
 * @param {object} settings
 * @param {{base?:string, instruction?:string}} opts base 가 있으면 고치기(재생성)
 */
async function build(prompt, settings, opts = {}) {
  const cfg = ai.resolveConfig(settings);
  const p = String(prompt || '').trim();
  if (!p && !opts.instruction) {
    return { ok: false, error: '무엇을 만들지 한 줄만 적어 주세요.' };
  }

  /* 키가 없으면 준비된 예시로 흐름을 끝까지 체험하게 한다 */
  if (!ai.isConfigured(cfg)) {
    const s = samples.pick(p);
    const res = sanitize.clean(s.html);
    return {
      ok: true, mocked: true, html: res.html, removed: res.removed,
      title: s.title, model: '예시',
      note: '지금은 준비된 예시를 보여주고 있습니다. 설정에서 AI 키를 넣으면 적은 대로 만들어 줍니다.',
    };
  }

  const messages = [{ role: 'system', content: SYSTEM }];
  if (opts.base) {
    messages.push({ role: 'assistant', content: opts.base });
    messages.push({
      role: 'user',
      content: `위 페이지를 이렇게 고쳐 주세요: ${opts.instruction || p}\n`
        + '고친 전체 HTML 을 다시 출력하세요. 나머지는 그대로 두세요.' + brandHint(settings),
    });
  } else {
    messages.push({ role: 'user', content: `${p}${brandHint(settings)}` });
  }

  const r = await ai.chat(messages, {
    settings,
    model: settings.llm_model_build || undefined,
    temperature: 0.6,
    /* 넉넉하게 잡는다. 추론형 모델로 라우팅되면 추론 토큰이 이 예산을 함께 먹는다.
       실측: 4000 → CSS 중간에서 끊김 · 8000 → 여전히 끊김 · 14000 → 완결.
       모자라면 방문자는 반쪽 페이지를 받고 횟수만 잃는다. */
    maxTokens: 14000,
    mock: null,
  });
  if (!r.ok) return { ok: false, error: r.error };
  if (!r.content || !/<[a-z]/i.test(r.content)) {
    return { ok: false, error: 'AI가 페이지를 만들지 못했습니다. 조금 더 구체적으로 적어 보세요.' };
  }

  const res = sanitize.clean(r.content);

  /* 끝까지 안 나온 결과는 저장하지 않는다.
     반쪽 페이지를 주고 횟수를 깎는 것이 가장 나쁜 결과다. (횟수는 호출부에서 성공 뒤에만 센다) */
  if (!/<\/body\s*>/i.test(res.html) || !/<\/html\s*>/i.test(res.html)) {
    return {
      ok: false, truncated: true,
      error: '페이지가 끝까지 만들어지지 않았습니다. 요청을 조금 더 짧게 적고 다시 눌러 주세요. '
        + '(만들기 횟수는 차감되지 않았습니다)',
    };
  }
  return {
    ok: true, mocked: false, html: res.html, removed: res.removed,
    title: titleOf(res.html) || p.slice(0, 40),
    model: settings.llm_model_build || cfg.model,
  };
}

const titleOf = (html) => {
  const m = /<title[^>]*>([\s\S]*?)<\/title>/i.exec(String(html || ''));
  return m ? m[1].replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim() : null;
};

module.exports = { build, titleOf, SYSTEM };
