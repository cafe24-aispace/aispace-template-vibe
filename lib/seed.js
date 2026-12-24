/**
 * 처음 켤 때 채워 넣는 예시와, "무엇을 만들어 드리나요"에서 고르는 세 가지 구성.
 * 구성마다 업종, 묻는 것, 의뢰할 때 받는 것, 부르는 말, 예시 의뢰가 다르다. 예시의 이름과 연락처는 모두 지어낸 값이다.
 */
const crypto = require('node:crypto');
const { compose, cleanAnswers } = require('./compose');
const { TRADES } = require('./trades');
const { josa } = require('./html');

/** 시안을 만들 때 묻는 것. key 가 정해져 있고 켜고 끄거나 말을 바꿀 수 있다. 업종과 이름은 늘 묻는다 */
const ASK = {
  trade: { q: '어떤 곳의 홈페이지인가요?', hint: '고른 업종에 맞춰 글과 사진을 넣어 드립니다.' },
  name: { q: '이름이 무엇인가요?', hint: '간판이나 명함에 적는 이름이면 됩니다. 아직 정하지 않았으면 비워 두세요.' },
  when: { q: '언제 하나요?', hint: '정해지지 않았으면 비워 두세요.' },
  focus: { q: '가장 먼저 보여 주고 싶은 것은 무엇인가요?', hint: '첫 화면의 제목과 사진이 달라집니다.' },
  mood: { q: '어떤 분위기가 좋으세요?', hint: '고른 분위기에 맞춰 배치와 글꼴, 색을 정합니다.' },
  sections: { q: '어떤 내용이 필요하세요?', hint: '첫 화면과 문의는 늘 들어갑니다. 나중에 넣거나 뺄 수 있습니다.' },
  contact: { q: '손님이 어떻게 연락하면 좋을까요?', hint: '번호와 주소는 시안을 고칠 때 넣습니다.' },
};
const questions = (changes, more = []) => [
  ...Object.entries(ASK).map(([key, x]) => ({ key, ...x, on: key !== 'when', ...(changes[key] || {}) })),
  ...more.map((x, i) => ({ key: `x${i + 1}`, on: true, required: false, options: [], ...x })),
];
const asks = (list) =>
  list.map(([label, type, options = [], required = false], i) => ({
    key: `a${i + 1}`,
    label,
    type,
    options,
    required,
  }));

const KINDS = {
  studio: {
    title: '웹 제작사',
    hint: '고객이 홈페이지 시안을 먼저 만들어 보고 의뢰합니다.',
    palette: 'coal',
    word: '의뢰',
    box: '의뢰함',
    thing: '홈페이지',
    who: '고객',
    sort: '업종',
    site: {
      name: '한칸 스튜디오',
      service: '홈페이지 시안 만들기',
      contact: '02-0000-0000',
      headline: '질문 여섯 개에 답하면\n홈페이지 시안 세 가지가 나옵니다',
      sub: '마음에 드는 것을 골라 글과 사진을 바꿔 보세요. 그대로 의뢰하시면 그 모양에서 제작을 시작합니다.',
      after: '남겨 주신 연락처로 견적과 일정을 알려 드립니다.',
    },
    trades: ['cafe', 'beauty', 'clinic', 'academy', 'interior', 'stay', 'shop', 'event'],
    questions: questions({}),
    methods: {
      phone: { name: '전화', hint: '누르면 바로 전화가 걸립니다' },
      link: { name: '예약 페이지나 채널', hint: '쓰고 계신 주소로 보냅니다' },
      form: { name: '문의 양식', hint: '홈페이지에서 글을 남깁니다' },
    },
    asks: asks([
      [
        '예산',
        'select',
        ['100만 원 아래', '100만 ~ 300만 원', '300만 ~ 500만 원', '500만 원 넘게', '아직 모르겠습니다'],
        true,
      ],
      ['지금 쓰는 홈페이지 주소', 'text'],
      ['글과 사진이 준비되어 있나요', 'select', ['모두 있습니다', '사진만 있습니다', '새로 준비해야 합니다']],
    ]),
    status: { new: '새 의뢰', talk: '상담', make: '제작', done: '완료' },
    purpose: '의뢰 확인과 상담, 견적과 제작 안내 연락',
    keep: '제작을 마친 날부터 1년',
    orders: [
      {
        a: {
          trade: 'stay',
          name: '물가의 방',
          focus: '창밖 풍경',
          mood: 'fine',
          sections: ['about', 'photos', 'menu', 'faq', 'visit'],
          method: 'phone',
        },
        i: 0,
        who: ['김서연', 1001],
        ago: 3,
        date: 24,
        f: ['300만 ~ 500만 원', '', '사진만 있습니다'],
        status: 'new',
        wish: '사진은 작년에 찍어 둔 것이 있습니다. 예약은 지금처럼 전화로만 받으려고 합니다.',
        set: { 'visit.address': '강원도 화천군 예시길 88', 'contact.value': '010-0000-1001' },
        notes: [['함께 일하는 사람', 'hero', '첫 사진을 저녁 풍경으로 바꾸면 좋겠습니다.']],
      },
      {
        a: {
          trade: 'academy',
          name: '한뼘 피아노',
          focus: '처음 배우는 분',
          mood: 'warm',
          sections: ['about', 'menu', 'steps', 'faq', 'visit'],
          method: 'phone',
        },
        i: 0,
        who: ['박준호', 1002],
        ago: 20,
        date: 31,
        f: ['100만 ~ 300만 원', '', '새로 준비해야 합니다'],
        status: 'new',
        wish: '학부모님들이 휴대전화로 많이 보십니다. 글씨가 컸으면 좋겠습니다.',
        set: { 'menu.0.price': '110,000원', 'menu.1.price': '190,000원' },
      },
      {
        a: {
          trade: 'interior',
          name: '반듯한 집',
          focus: '시공 사례',
          mood: 'bold',
          sections: ['photos', 'about', 'menu', 'steps', 'faq'],
          method: 'form',
        },
        i: 0,
        who: ['이하늘', 1003],
        ago: 52,
        date: 40,
        f: ['500만 원 넘게', 'https://example.com', '모두 있습니다'],
        status: 'talk',
        wish: '시공 사진이 이백 장쯤 있습니다. 나중에 직접 올릴 수 있어야 합니다.',
        memo: '사진 올리는 방법을 물어보심. 관리 화면 견적을 따로 드리기.',
        say: '사진을 올리는 방법까지 넣어 견적을 새로 드리겠습니다.',
      },
      {
        a: {
          trade: 'shop',
          name: '손끝 상점',
          focus: '만드는 과정',
          mood: 'calm',
          sections: ['menu', 'about', 'photos', 'faq'],
          method: 'link',
        },
        i: 2,
        who: ['정유진', 1004],
        ago: 98,
        date: 18,
        f: ['100만 ~ 300만 원', '', '사진만 있습니다'],
        status: 'talk',
        wish: '쇼핑몰은 따로 있고 소개 페이지만 필요합니다.',
      },
      {
        a: {
          trade: 'cafe',
          name: '담벼락 커피',
          focus: '매일 굽는 빵과 디저트',
          mood: 'warm',
          sections: ['about', 'menu', 'photos', 'visit'],
          method: 'phone',
        },
        i: 0,
        who: ['최민석', 1005],
        ago: 210,
        date: 9,
        f: ['100만 원 아래', '', '모두 있습니다'],
        status: 'make',
        wish: '메뉴를 자주 바꿉니다.',
        memo: '메뉴 사진 여덟 장 받음. 금요일에 첫 화면 보여 드리기.',
        say: '금요일에 첫 화면을 보여 드리겠습니다.',
      },
      {
        a: {
          trade: 'clinic',
          name: '가온 의원',
          focus: '충분한 설명',
          mood: 'calm',
          sections: ['menu', 'about', 'steps', 'faq', 'visit'],
          method: 'phone',
        },
        i: 0,
        who: ['윤소미', 1006],
        ago: 620,
        date: -6,
        f: ['300만 ~ 500만 원', '', '모두 있습니다'],
        status: 'done',
        wish: '점심시간이 잘 보여야 합니다.',
        memo: '검색 등록까지 마침.',
      },
    ],
    drafts: [
      ['cafe', 'fine', 5],
      ['beauty', 'fine', 9],
      ['shop', 'warm', 28],
      ['stay', 'bold', 47],
      ['academy', 'bold', 75],
    ],
  },
  promo: {
    title: '행사, 프로모션 대행',
    hint: '행사 이름과 날짜를 넣은 안내 페이지 시안을 만들어 보고 의뢰합니다.',
    palette: 'rust',
    word: '의뢰',
    box: '의뢰함',
    thing: '행사 안내 페이지',
    who: '고객',
    sort: '행사 종류',
    site: {
      name: '모임터 기획',
      service: '행사 페이지 시안 만들기',
      contact: '02-0000-0000',
      headline: '행사 이름과 날짜를 적으면\n안내 페이지 시안이 나옵니다',
      sub: '포스터를 만들기 전에 페이지부터 보세요. 고른 시안을 팀에 보여 주고 의견을 모은 뒤 의뢰하시면 됩니다.',
      after: '행사 날짜를 보고 가능한 일정부터 알려 드립니다.',
    },
    trades: ['event', 'popup', 'exhibit', 'seminar'],
    questions: questions(
      {
        trade: { q: '어떤 행사를 알리나요?', hint: '행사에 맞춰 순서와 안내 글을 넣어 드립니다.' },
        name: { q: '행사 이름이 무엇인가요?', hint: '임시 이름도 괜찮습니다.' },
        when: { q: '언제 여나요?', hint: '예: 5월 셋째 토요일, 17:00. 정해지지 않았으면 비워 두세요.', on: true },
        focus: { q: '무엇을 보고 오게 할까요?', hint: '첫 화면의 제목과 사진이 달라집니다.' },
        sections: { on: false } /* 행사 종류에 맞는 구역이 들어간다. 설정에서 켜면 고객이 고른다 */,
        contact: { q: '참가 신청은 어떻게 받나요?', hint: '주소와 번호는 시안을 고칠 때 넣습니다.' },
      },
      [
        {
          q: '몇 분쯤 오시나요?',
          hint: '견적을 내고 신청 받는 방법을 정할 때 참고합니다.',
          type: 'select',
          options: ['50명 아래', '50 ~ 200명', '200 ~ 1,000명', '1,000명 넘게'],
        },
      ],
    ),
    methods: {
      phone: { name: '전화', hint: '누르면 바로 전화가 걸립니다' },
      link: { name: '신청 페이지', hint: '쓰고 계신 신청 주소로 보냅니다' },
      form: { name: '신청 양식', hint: '페이지에서 이름과 인원을 남깁니다' },
    },
    asks: asks([
      ['주최하는 곳', 'text', [], true],
      [
        '예산',
        'select',
        ['200만 원 아래', '200만 ~ 500만 원', '500만 ~ 1,000만 원', '1,000만 원 넘게', '아직 모르겠습니다'],
        true,
      ],
      ['함께 필요한 것', 'select', ['페이지만', '포스터와 배너까지', '현장 안내물까지']],
    ]),
    status: { new: '새 의뢰', talk: '기획 상담', make: '제작', done: '공개' },
    purpose: '의뢰 확인과 상담, 견적과 행사 준비 안내 연락',
    keep: '행사가 끝난 날부터 6개월',
    orders: [
      {
        a: {
          trade: 'event',
          name: '강변 여름밤',
          when: '셋째 토요일, 17:00',
          focus: '무대와 출연자',
          mood: 'bold',
          sections: ['about', 'menu', 'photos', 'faq', 'visit'],
          method: 'form',
          extra: { x1: '200 ~ 1,000명' },
        },
        i: 0,
        who: ['강태윤', 2001],
        ago: 2,
        date: 21,
        f: ['예시구 문화과', '500만 ~ 1,000만 원', '포스터와 배너까지'],
        status: 'new',
        wish: '출연자는 다음 주에 정해집니다. 자리를 비워 두고 먼저 공개하고 싶습니다.',
        notes: [
          ['결정하는 사람', 'hero', '구 이름이 첫 화면에 보여야 합니다.'],
          ['함께 일하는 사람', 'menu', '시간이 바뀔 수 있다고 적어 주세요.'],
        ],
      },
      {
        a: {
          trade: 'popup',
          name: '열흘 가게',
          when: '첫째 주 금요일부터 열흘',
          focus: '먼저 만나는 신상품',
          mood: 'bold',
          sections: ['menu', 'about', 'photos', 'faq', 'visit'],
          method: 'link',
          extra: { x1: '1,000명 넘게' },
        },
        i: 1,
        who: ['임재현', 2002],
        ago: 26,
        date: 14,
        f: ['손끝 상점', '200만 ~ 500만 원', '현장 안내물까지'],
        status: 'new',
        wish: '예약 페이지는 이미 있습니다. 그쪽으로 넘겨 주세요.',
      },
      {
        a: {
          trade: 'exhibit',
          name: '느린 사물들',
          when: '다음 달 초부터 두 달',
          focus: '작품',
          mood: 'fine',
          sections: ['about', 'photos', 'menu', 'faq', 'visit'],
          method: 'phone',
          extra: { x1: '1,000명 넘게' },
        },
        i: 0,
        who: ['한지우', 2003],
        ago: 70,
        date: 33,
        f: ['예시미술관', '500만 ~ 1,000만 원', '포스터와 배너까지'],
        status: 'talk',
        wish: '작품 사진은 잘리지 않게 넣어 주세요.',
        memo: '작품 사진 열두 점 받기로 함. 저작권 표기 확인.',
        say: '작품 사진을 받으면 배치를 다시 잡아 보여 드리겠습니다.',
      },
      {
        a: {
          trade: 'seminar',
          name: '작은 브랜드 하루 학교',
          when: '마지막 금요일, 10:00',
          focus: '연사',
          mood: 'calm',
          sections: ['about', 'menu', 'steps', 'faq', 'visit'],
          method: 'link',
          extra: { x1: '50 ~ 200명' },
        },
        i: 0,
        who: ['오세훈', 2004],
        ago: 140,
        date: 12,
        f: ['바른 상사', '200만 원 아래', '페이지만'],
        status: 'make',
        wish: '시간표를 자주 고칠 것 같습니다.',
        memo: '연사 여섯 명 가운데 네 명 확정.',
        say: '확정된 연사부터 넣어 화요일에 보여 드리겠습니다.',
      },
      {
        a: {
          trade: 'event',
          name: '골목 책 장터',
          when: '둘째 일요일, 11:00',
          focus: '먹거리와 장터',
          mood: 'warm',
          sections: ['about', 'menu', 'faq', 'visit'],
          method: 'phone',
          extra: { x1: '200 ~ 1,000명' },
        },
        i: 1,
        who: ['배수빈', 2005],
        ago: 300,
        date: 4,
        f: ['예시동 상인회', '200만 원 아래', '포스터와 배너까지'],
        status: 'make',
        wish: '참여하는 가게 이름을 모두 넣고 싶습니다.',
      },
      {
        a: {
          trade: 'seminar',
          name: '처음 만드는 뉴스레터',
          when: '지난달 셋째 목요일',
          focus: '주제',
          mood: 'bold',
          sections: ['about', 'menu', 'faq'],
          method: 'link',
          extra: { x1: '50명 아래' },
        },
        i: 0,
        who: ['신동혁', 2006],
        ago: 900,
        date: -20,
        f: ['수요일의 서재', '200만 원 아래', '페이지만'],
        status: 'done',
        wish: '',
        memo: '행사 끝남. 후기 자리에 넣을 글을 받기로 함.',
      },
    ],
    drafts: [
      ['event', 'warm', 4],
      ['popup', 'warm', 11],
      ['seminar', 'calm', 30],
      ['exhibit', 'calm', 52],
    ],
  },
  inhouse: {
    title: '사내 디자인팀',
    hint: '다른 부서가 필요한 페이지를 먼저 만들어 보고 요청합니다.',
    palette: 'sea',
    word: '요청',
    box: '요청함',
    thing: '페이지',
    who: '요청하는 분',
    sort: '페이지 종류',
    site: {
      name: '디자인팀',
      service: '사내 페이지 요청',
      contact: '내선 0000',
      headline: '필요한 페이지를\n먼저 만들어 보고 요청하세요',
      sub: '말로 설명하기 어려운 것을 시안으로 보여 주세요. 고친 그대로 받아 이어서 작업합니다.',
      after: '맡을 사람이 정해지면 이 페이지에 적겠습니다.',
    },
    trades: ['guide', 'recruit', 'training', 'gathering'],
    questions: questions(
      {
        trade: { q: '무엇을 알리는 페이지인가요?', hint: '고른 것에 맞춰 차례와 글을 넣어 드립니다.' },
        name: { q: '제목을 무엇이라고 할까요?', hint: '나중에 바꿀 수 있습니다.' },
        focus: { q: '읽는 사람이 무엇부터 알아야 하나요?', hint: '첫 화면의 제목과 사진이 달라집니다.' },
        mood: { q: '어떤 느낌이면 좋을까요?' },
        sections: { on: false },
        contact: { q: '읽고 나서 무엇을 하면 되나요?', hint: '주소와 번호는 시안을 고칠 때 넣습니다.' },
      },
      [
        {
          q: '누가 읽나요?',
          hint: '디자인팀이 글을 다듬을 때 참고합니다.',
          type: 'select',
          options: ['전 직원', '새로 들어온 분', '우리 부서만', '회사 밖에서도'],
          required: true,
        },
      ],
    ),
    methods: {
      phone: { name: '담당자에게 전화', hint: '내선 번호를 적습니다' },
      link: { name: '사내 게시판이나 시스템', hint: '정해진 주소로 보냅니다' },
      form: { name: '신청 양식', hint: '페이지에서 바로 적습니다' },
    },
    asks: asks([
      ['부서', 'text', [], true],
      ['쓰는 곳', 'select', ['사내 게시판', '메신저로 공유', '휴게실 화면', '채용 사이트', '그 밖'], true],
      ['글을 다듬어 드릴까요', 'select', ['이대로 써 주세요', '다듬어 주세요', '아직 쓰는 중입니다']],
    ]),
    status: { new: '새 요청', talk: '내용 확인', make: '작업', done: '전달' },
    purpose: '요청 확인과 작업 진행 안내',
    keep: '전달한 날부터 6개월',
    orders: [
      {
        a: {
          trade: 'guide',
          name: '유연 근무 안내',
          focus: '무엇이 달라지는지',
          mood: 'calm',
          sections: ['menu', 'steps', 'faq', 'about'],
          method: 'link',
          extra: { x1: '전 직원' },
        },
        i: 0,
        who: ['문가영', 3001],
        ago: 1,
        date: 8,
        f: ['인사팀', '사내 게시판', '다듬어 주세요'],
        status: 'new',
        wish: '다음 달 첫날부터 시행합니다. 표가 가장 먼저 보였으면 합니다.',
        set: { 'menu.0.price': '07:30 ~ 10:30' },
        notes: [['결정하는 사람', 'menu', '승인하는 사람은 본부장으로 바꿔 주세요.']],
      },
      {
        a: {
          trade: 'gathering',
          name: '가을 나들이',
          focus: '함께하는 시간',
          mood: 'warm',
          sections: ['about', 'menu', 'photos', 'faq', 'visit'],
          method: 'form',
          extra: { x1: '전 직원' },
        },
        i: 0,
        who: ['류시원', 3002],
        ago: 18,
        date: 10,
        f: ['총무팀', '메신저로 공유', '이대로 써 주세요'],
        status: 'new',
        wish: '도시락 수를 세어야 해서 신청 받는 칸이 꼭 필요합니다.',
      },
      {
        a: {
          trade: 'recruit',
          name: '화면 디자이너를 찾습니다',
          focus: '일하는 방식',
          mood: 'bold',
          sections: ['about', 'menu', 'steps', 'faq'],
          method: 'link',
          extra: { x1: '회사 밖에서도' },
        },
        i: 0,
        who: ['고은지', 3003],
        ago: 44,
        date: 6,
        f: ['채용팀', '채용 사이트', '다듬어 주세요'],
        status: 'talk',
        wish: '팀 사진을 다음 주에 찍습니다.',
        memo: '팀 사진 받은 뒤 첫 화면 교체.',
        say: '팀 사진을 받으면 바로 시작하겠습니다.',
      },
      {
        a: {
          trade: 'training',
          name: '문서 잘 쓰는 법',
          focus: '배우는 내용',
          mood: 'bold',
          sections: ['menu', 'about', 'steps', 'faq'],
          method: 'form',
          extra: { x1: '새로 들어온 분' },
        },
        i: 0,
        who: ['남우진', 3004],
        ago: 90,
        date: 3,
        f: ['교육팀', '휴게실 화면', '이대로 써 주세요'],
        status: 'make',
        wish: '휴게실 화면은 가로가 아주 깁니다.',
        memo: '휴게실 화면용 가로 이미지도 함께 만들기.',
        say: '휴게실 화면에 맞춘 것까지 목요일에 드리겠습니다.',
      },
      {
        a: {
          trade: 'guide',
          name: '새 출입증 받는 법',
          focus: '신청하는 방법',
          mood: 'warm',
          sections: ['steps', 'faq'],
          method: 'phone',
          extra: { x1: '전 직원' },
        },
        i: 1,
        who: ['조하린', 3005],
        ago: 160,
        date: 1,
        f: ['보안팀', '사내 게시판', '이대로 써 주세요'],
        status: 'make',
        wish: '세 단계만 보이면 충분합니다.',
      },
      {
        a: {
          trade: 'training',
          name: '처음 일주일 안내',
          focus: '누가 들으면 좋은지',
          mood: 'calm',
          sections: ['menu', 'steps', 'faq'],
          method: 'link',
          extra: { x1: '새로 들어온 분' },
        },
        i: 0,
        who: ['백승우', 3006],
        ago: 700,
        date: -15,
        f: ['인사팀', '메신저로 공유', '다듬어 주세요'],
        status: 'done',
        wish: '',
        memo: '분기마다 고쳐 쓰기로 함.',
      },
    ],
    drafts: [
      ['guide', 'bold', 7],
      ['recruit', 'calm', 22],
      ['gathering', 'bold', 36],
    ],
  },
};

const hours = (n) => new Date(Date.now() - n * 3600000).toISOString();
const dayAfter = (n) => new Date(Date.now() + 9 * 3600000 + n * 86400000).toISOString().slice(0, 10);
const hex = () => crypto.randomBytes(12).toString('hex');

/** 고객이 고친 것처럼 예시 시안의 글을 바꾼다. 열쇠는 "구역.칸" 또는 "구역.번째.칸" */
function rewrite(doc, set = {}) {
  for (const [key, value] of Object.entries(set)) {
    const [kind, a, b] = key.split('.');
    const s = doc.sections.find((x) => x.kind === kind);
    if (!s) continue;
    if (b) {
      if (s.items[a]) s.items[a][b] = value;
    } else s.t[a] = value;
  }
  return doc;
}

/** 구성에 맞는 예시 의뢰와 시안 */
function samples(kind) {
  const K = KINDS[kind];
  const orders = K.orders.map((x, i) => {
    const answers = cleanAnswers(x.a);
    const doc = rewrite(compose(answers, x.i), x.set);
    const at = hours(x.ago);
    const spot = (k) => (doc.sections.find((s) => s.kind === k) || {}).id || '';
    const steps = ['new', 'talk', 'make', 'done'];
    const reached = steps.slice(1, steps.indexOf(x.status) + 1);
    return {
      id: i + 1,
      token: hex(),
      draft_id: 0,
      sample: true,
      name: x.who[0],
      phone: `010-0000-${x.who[1]}`,
      date: dayAfter(x.date),
      wish: x.wish,
      fields: Object.fromEntries(K.asks.map((f, n) => [f.key, x.f[n]]).filter(([, v]) => v)),
      status: x.status,
      need: x.status === 'new' || x.status === 'talk' ? x.status : '',
      told: {},
      memo: x.memo || '',
      say: x.say || '',
      answers,
      doc,
      before: [],
      comments: (x.notes || []).map(([view, k, text], n) => ({
        id: n + 1,
        view,
        where: k === 'hero' ? '첫 화면' : TRADES[answers.trade].nav,
        section: spot(k),
        text,
        done: false,
        at: hours(x.ago + 1),
      })),
      history: [
        ...reached
          .map((s, n) => ({
            at: hours(Math.max(1, x.ago - 12 * (n + 1))),
            what: `${K.status[s]} 단계로 옮겼습니다`,
            who: '관리자',
          }))
          .reverse(),
        { at, what: `${josa(K.word, '을', '를')} 받았습니다`, who: '고객' },
      ],
      created_at: at,
    };
  });
  const drafts = K.drafts.map(([trade, mood, ago], i) => ({
    id: i + 1,
    token: hex(),
    share: '',
    shared: false,
    vid: '',
    sample: true,
    answers: cleanAnswers({ trade, mood }),
    picked: i % 2 === 0,
    cur: i % 3,
    docs: {},
    rev: 1 + i * 3,
    uploads: 0,
    ai: 0,
    comments: [],
    created_at: hours(ago),
    updated_at: hours(ago - 0.5),
  }));
  return { orders, drafts };
}

/** 고른 구성의 문구, 업종, 묻는 것 */
function content(kind) {
  const K = KINDS[kind];
  return {
    site: {
      kind,
      ...K.site,
      word: K.word,
      box: K.box,
      thing: K.thing,
      who: K.who /* 시안을 만드는 분을 부르는 말 */,
      sort: K.sort /* 업종을 부르는 말 */,
      status: { ...K.status },
      palette: K.palette,
      trades: [...K.trades],
      limit: 3,
      keep_days: 30,
      allow_file: true,
      ai_daily: 100,
    },
    questions: structuredClone(K.questions),
    asks: structuredClone(K.asks),
  };
}

function buildSeed() {
  const kind = KINDS[process.env.TEMPLATE_KIND] ? process.env.TEMPLATE_KIND : 'studio';
  return {
    ...content(kind),
    ...samples(kind),
    settings: {
      admin_pw_salt: '',
      admin_pw_hash: '',
      secret: '',
      started: '',
      base_url: '',
      llm_base_url: '',
      llm_model: '',
      llm_api_key: '',
    },
    ai_used: { day: '', n: 0 },
  };
}

module.exports = { KINDS, buildSeed, content, samples };
