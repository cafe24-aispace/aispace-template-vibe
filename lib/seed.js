/**
 * 자가 부팅 시드 — 첫 화면이 완성품이어야 한다.
 *
 * 빌더는 "빈 입력창 하나"로 시작하면 무엇을 적어야 할지 모른다.
 * 그래서 이미 만들어진 초안 3개를 넣어 둔다. 예시를 눌러 보고,
 * 코드를 보고, 고쳐 보고 나서 자기 것을 적게 된다.
 */
const crypto = require('node:crypto');
const { SAMPLES } = require('./samples');

function hashPw(raw, salt = crypto.randomBytes(16).toString('hex')) {
  return { salt, hash: crypto.scryptSync(raw, salt, 32).toString('hex') };
}
function makeAdminPassword() {
  const raw = crypto.randomBytes(6).toString('base64url');
  return { raw, ...hashPw(raw) };
}

const PROMPTS = {
  landing: '작은 브랜드를 위한 촬영 스튜디오 랜딩. 하루 안에 끝난다는 걸 강조하고 싶어.',
  about: '네 명이 일하는 디자인 스튜디오 소개 페이지. 일하는 방식을 보여주고 싶어.',
  card: '콘텐츠 기획자 명함 페이지. 링크 몇 개랑 연락처만 있으면 돼.',
};

function buildSeed() {
  const pw = makeAdminPassword();
  const now = Date.now();
  const min = 60000;
  const iso = (t) => new Date(t).toISOString();

  const projects = SAMPLES.map((s, i) => ({
    id: i + 1,
    vid: 'sample',
    title: s.title,
    label: s.label,
    prompt: PROMPTS[s.key],
    createdAt: iso(now - min * (180 - i * 40)),
    updatedAt: iso(now - min * (180 - i * 40)),
    sample: true,
    versions: [{
      v: 1, html: s.html, at: iso(now - min * (180 - i * 40)),
      prompt: PROMPTS[s.key], model: '예시', removed: [],
    }],
  }));

  /* 랜딩 예시에는 "고친 버전"을 하나 더 둔다 — 버전 이력이 무엇인지 바로 보이게 */
  projects[0].versions.push({
    v: 2,
    html: SAMPLES[0].html.replace('작은 브랜드도 잘 찍힌 사진으로 팔린다',
      '사진 한 장이 매출을 바꿉니다'),
    at: iso(now - min * 120),
    prompt: '제목을 더 세게 바꿔줘',
    model: '예시', removed: [],
  });
  projects[0].updatedAt = iso(now - min * 120);

  return {
    settings: {
      /* 브랜드 — 에이전시가 자기 서비스처럼 보이게 만드는 지점 */
      biz_name: '스튜디오 온',
      service_name: '랜딩 초안 만들기',
      headline: '한 줄만 적으면 초안이 나옵니다',
      sub: '만들고 싶은 페이지를 한국어로 적어 주세요. 30초쯤 뒤에 초안이 나옵니다. 마음에 안 들면 고쳐 달라고 하면 됩니다.',
      brand_accent: '#c2542f',
      brand_tone: '',
      brand_rule: '',
      footer_note: '스튜디오 온이 만든 도구입니다.',

      /* 한도 — 이게 없으면 크레딧이 순식간에 빈다. 장식이 아니다. */
      limit_per_visitor: '3',
      limit_daily_total: '50',
      limit_msg: '무료 체험은 3번까지입니다. 더 만들어 보고 싶으시면 연락 주세요.',
      contact: 'hello@studioon.example.com',

      llm_api_key: '', llm_base_url: '', llm_model: '', llm_model_build: '',
      admin_pw_hash: pw.hash, admin_pw_salt: pw.salt, admin_pw_firstshow: pw.raw,
    },
    projects,
    usage: {},          /* 'YYYY-MM-DD' → 그날 생성 횟수 */
    visitors: {},       /* vid → 그 사람이 만든 횟수 */
    boots: 0,
  };
}

module.exports = { buildSeed, hashPw, makeAdminPassword };
