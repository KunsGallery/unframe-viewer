// TODO: 실제 1차 선정 작가 데이터로 교체 필요
// TODO: image / thumbnailImage는 실제 대표작 이미지 URL로 교체
// TODO: 추후 Firebase/Supabase 연동 시 이 파일은 seed data 또는 fallback data로만 사용

export const selectionCategories = {
  q1: {
    key: 'q1',
    label: '① 잔상',
    shortLabel: '오래 남은 작품',
    prompt: '① 가장 오래 남은 작품',
  },
  q2: {
    key: 'q2',
    label: '② 마주함',
    shortLabel: '다시 보고픈 작품',
    prompt: '② 공간에서 다시 보고 싶은 작품',
  },
  q3: {
    key: 'q3',
    label: '③ 탐색',
    shortLabel: '더 알고픈 작가',
    prompt: '③ 작업 세계가 더 알고 싶은 작가',
  },
};

export const selectionCategoryList = [
  selectionCategories.q1,
  selectionCategories.q2,
  selectionCategories.q3,
];

function extendArtworkRecord(artwork, orderFallback) {
  const artist = artwork.artist ?? artwork.artistName ?? '';
  const title = artwork.title ?? artwork.artworkTitle ?? '';
  const image = artwork.image ?? artwork.imageUrl ?? '';
  const thumbnailImage = artwork.thumbnailImage ?? artwork.image ?? artwork.imageUrl ?? '';

  return {
    ...artwork,
    artist,
    artistEn: artwork.artistEn ?? '',
    title,
    titleEn: artwork.titleEn ?? '',
    material: artwork.material ?? artwork.medium ?? '',
    size: artwork.size ?? '',
    year: artwork.year ?? '',
    desc: artwork.desc ?? artwork.note ?? '',
    image,
    thumbnailImage,
    instagram: artwork.instagram ?? '',
    website: artwork.website ?? '',
    portfolioUrl: artwork.portfolioUrl ?? '',
    isVisible: artwork.isVisible ?? true,
    order: artwork.order ?? orderFallback,
    q1_votes: artwork.q1_votes ?? 0,
    q2_votes: artwork.q2_votes ?? 0,
    q3_votes: artwork.q3_votes ?? 0,
    artistName: artwork.artistName ?? artist,
    artworkTitle: artwork.artworkTitle ?? title,
    medium: artwork.medium ?? artwork.material ?? '',
    note: artwork.note ?? artwork.desc ?? '',
    imageUrl: artwork.imageUrl ?? image,
  };
}

const rawInitialArtworks = [
  {
    id: 'artwork-01',
    artistName: '김서윤',
    artworkTitle: '파문이 머문 방',
    year: '2025',
    medium: '캔버스에 혼합재료',
    size: '112 x 162 cm',
    note:
      '반복되는 파문과 잔광의 층을 쌓아, 사라진 뒤에도 남는 감각의 표면을 그려낸 작업입니다.',
    imageUrl: 'https://picsum.photos/seed/afterimage-01/800/1000',
    q1_votes: 18,
    q2_votes: 11,
    q3_votes: 9,
  },
  {
    id: 'artwork-02',
    artistName: '박재현',
    artworkTitle: '낮은 숨의 지도',
    year: '2024',
    medium: '한지 위 안료, 먹',
    size: '97 x 130 cm',
    note:
      '호흡의 속도를 따라가며 화면의 밀도를 조정한 작품으로, 한 번에 읽히지 않는 시선의 동선을 남깁니다.',
    imageUrl: 'https://picsum.photos/seed/afterimage-02/800/1000',
    q1_votes: 24,
    q2_votes: 15,
    q3_votes: 12,
  },
  {
    id: 'artwork-03',
    artistName: '이채린',
    artworkTitle: '잔광의 표면',
    year: '2023',
    medium: '디지털 프린트, 수작업 채색',
    size: '90 x 120 cm',
    note:
      '빛이 닿는 마지막 순간을 표면의 흔들림으로 번역해, 관람자의 움직임에 따라 다른 깊이를 드러냅니다.',
    imageUrl: 'https://picsum.photos/seed/afterimage-03/800/1000',
    q1_votes: 16,
    q2_votes: 19,
    q3_votes: 13,
  },
  {
    id: 'artwork-04',
    artistName: '정우진',
    artworkTitle: '유리 너머의 온도',
    year: '2025',
    medium: '아크릴, 레진, 금속박',
    size: '130 x 130 cm',
    note:
      '차갑게 보이는 물성 안에 미세한 온도를 축적시키는 실험으로, 보이지 않는 감응을 따라갑니다.',
    imageUrl: 'https://picsum.photos/seed/afterimage-04/800/1000',
    q1_votes: 20,
    q2_votes: 14,
    q3_votes: 10,
  },
  {
    id: 'artwork-05',
    artistName: '한민서',
    artworkTitle: '흰 소음의 정원',
    year: '2022',
    medium: '천 위에 염색, 실',
    size: '145 x 145 cm',
    note:
      '흰색의 미세한 차이를 수집해 정원처럼 배치한 작품으로, 가까워질수록 소리가 떠오르는 구조를 가집니다.',
    imageUrl: 'https://picsum.photos/seed/afterimage-05/800/1000',
    q1_votes: 12,
    q2_votes: 18,
    q3_votes: 11,
  },
  {
    id: 'artwork-06',
    artistName: '조현아',
    artworkTitle: '다시 눕는 빛',
    year: '2024',
    medium: '캔버스에 유채, 분채',
    size: '100 x 150 cm',
    note:
      '수평으로 누운 빛의 흐름을 따라 색면을 겹쳐 쌓아, 머무는 시간의 방향을 느리게 전환합니다.',
    imageUrl: 'https://picsum.photos/seed/afterimage-06/800/1000',
    q1_votes: 14,
    q2_votes: 13,
    q3_votes: 16,
  },
  {
    id: 'artwork-07',
    artistName: '오민재',
    artworkTitle: '어제의 윤곽',
    year: '2023',
    medium: '목판 위 채색, 모래',
    size: '80 x 110 cm',
    note:
      '이미 지나간 장면의 가장자리만 남겨두어, 기억이 윤곽으로만 돌아오는 순간을 포착합니다.',
    imageUrl: 'https://picsum.photos/seed/afterimage-07/800/1000',
    q1_votes: 26,
    q2_votes: 12,
    q3_votes: 8,
  },
  {
    id: 'artwork-08',
    artistName: '윤지호',
    artworkTitle: '머무는 그림자',
    year: '2021',
    medium: '사진, 아카이벌 피그먼트 프린트',
    size: '75 x 100 cm',
    note:
      '사물보다 늦게 남는 그림자의 시간을 따라가며, 빈 자리의 밀도를 작업의 중심으로 끌어옵니다.',
    imageUrl: 'https://picsum.photos/seed/afterimage-08/800/1000',
    q1_votes: 11,
    q2_votes: 10,
    q3_votes: 15,
  },
  {
    id: 'artwork-09',
    artistName: '강다은',
    artworkTitle: '창가의 느린 시간',
    year: '2025',
    medium: '아크릴, 종이, 연필',
    size: '118 x 168 cm',
    note:
      '창문에 머문 오후의 속도를 느리게 늘려, 관람자가 기억의 창가에 서 있는 듯한 감각을 만듭니다.',
    imageUrl: 'https://picsum.photos/seed/afterimage-09/800/1000',
    q1_votes: 21,
    q2_votes: 17,
    q3_votes: 14,
  },
  {
    id: 'artwork-10',
    artistName: '서준호',
    artworkTitle: '아직 닿지 않은 선',
    year: '2024',
    medium: '철, 와이어, 조명',
    size: '가변 설치',
    note:
      '끝나지 않은 선을 공간에 걸어두는 방식으로, 시선이 완결되기 직전의 상태를 붙잡습니다.',
    imageUrl: 'https://picsum.photos/seed/afterimage-10/800/1000',
    q1_votes: 17,
    q2_votes: 16,
    q3_votes: 18,
  },
  {
    id: 'artwork-11',
    artistName: '임소라',
    artworkTitle: '침묵의 층위',
    year: '2022',
    medium: '캔버스에 유채, 석분',
    size: '140 x 100 cm',
    note:
      '침묵을 하나의 표면이 아니라 여러 층위로 쌓인 시간으로 바라보며, 조용한 긴장을 화면에 남깁니다.',
    imageUrl: 'https://picsum.photos/seed/afterimage-11/800/1000',
    q1_votes: 13,
    q2_votes: 9,
    q3_votes: 12,
  },
  {
    id: 'artwork-12',
    artistName: '배유진',
    artworkTitle: '깜박이는 거리',
    year: '2025',
    medium: '비디오 스틸, 네온 안료',
    size: '100 x 140 cm',
    note:
      '사라질 듯 말 듯한 거리의 장면들을 겹쳐, 도시가 남기는 잔상의 호흡을 포착합니다.',
    imageUrl: 'https://picsum.photos/seed/afterimage-12/800/1000',
    q1_votes: 19,
    q2_votes: 14,
    q3_votes: 15,
  },
  {
    id: 'artwork-13',
    artistName: '신태오',
    artworkTitle: '가장자리의 호흡',
    year: '2023',
    medium: '리넨에 혼합매체',
    size: '130 x 90 cm',
    note:
      '중심보다 바깥의 미세한 떨림에 집중해, 화면 가장자리에 남는 호흡의 리듬을 기록합니다.',
    imageUrl: 'https://picsum.photos/seed/afterimage-13/800/1000',
    q1_votes: 15,
    q2_votes: 12,
    q3_votes: 13,
  },
  {
    id: 'artwork-14',
    artistName: '문하은',
    artworkTitle: '두 번 접힌 오후',
    year: '2021',
    medium: '종이, 잉크, 아크릴',
    size: '88 x 120 cm',
    note:
      '한 번의 오후를 두 번 접어 겹쳐놓은 듯한 시간감으로, 반복된 순간이 새로워지는 결을 탐색합니다.',
    imageUrl: 'https://picsum.photos/seed/afterimage-14/800/1000',
    q1_votes: 10,
    q2_votes: 11,
    q3_votes: 14,
  },
  {
    id: 'artwork-15',
    artistName: '최수빈',
    artworkTitle: '투명한 심장박동',
    year: '2024',
    medium: '아크릴 패널, 필름, 빛',
    size: '가변 설치',
    note:
      '투명한 재료 안에서 파형처럼 울리는 빛의 반응을 통해, 감정의 움직임을 시각화합니다.',
    imageUrl: 'https://picsum.photos/seed/afterimage-15/800/1000',
    q1_votes: 23,
    q2_votes: 18,
    q3_votes: 17,
  },
  {
    id: 'artwork-16',
    artistName: '장예린',
    artworkTitle: '사라지기 전의 문장',
    year: '2025',
    medium: '캔버스에 먹, 금박',
    size: '110 x 110 cm',
    note:
      '읽히기 직전 사라지는 문장의 상태를 이미지로 번역해, 말과 이미지 사이의 간극을 남깁니다.',
    imageUrl: 'https://picsum.photos/seed/afterimage-16/800/1000',
    q1_votes: 22,
    q2_votes: 13,
    q3_votes: 19,
  },
  {
    id: 'artwork-17',
    artistName: '이도현',
    artworkTitle: '망설임의 풍경',
    year: '2022',
    medium: '캔버스에 유채, 파스텔',
    size: '125 x 170 cm',
    note:
      '결정되기 전의 망설임을 풍경처럼 넓혀, 아직 이름 붙지 않은 감정을 오래 바라보게 합니다.',
    imageUrl: 'https://picsum.photos/seed/afterimage-17/800/1000',
    q1_votes: 14,
    q2_votes: 15,
    q3_votes: 10,
  },
  {
    id: 'artwork-18',
    artistName: '홍채원',
    artworkTitle: '천천히 번지는 밤',
    year: '2024',
    medium: '사진, 레진 코팅',
    size: '96 x 144 cm',
    note:
      '밤이 천천히 번지는 속도를 따라가며, 시선이 어둠에 적응하는 과정을 섬세하게 포착합니다.',
    imageUrl: 'https://picsum.photos/seed/afterimage-18/800/1000',
    q1_votes: 18,
    q2_votes: 16,
    q3_votes: 18,
  },
  {
    id: 'artwork-19',
    artistName: '김나윤',
    artworkTitle: '오래된 파도',
    year: '2023',
    medium: '캔버스에 안료, 모래',
    size: '150 x 150 cm',
    note:
      '이미 도착한 파도의 끝에서 계속 밀려오는 감각을 형상화해, 오래된 리듬의 여운을 붙잡습니다.',
    imageUrl: 'https://picsum.photos/seed/afterimage-19/800/1000',
    q1_votes: 27,
    q2_votes: 20,
    q3_votes: 16,
  },
  {
    id: 'artwork-20',
    artistName: '황지민',
    artworkTitle: '빛의 잔향',
    year: '2025',
    medium: '혼합매체, 아크릴, 유리',
    size: '120 x 160 cm',
    note:
      '빛이 사라진 뒤에도 남는 미세한 울림을 시각적 잔향으로 옮겨, 화면의 끝까지 감각을 머물게 합니다.',
    imageUrl: 'https://picsum.photos/seed/afterimage-20/800/1000',
    q1_votes: 25,
    q2_votes: 19,
    q3_votes: 14,
  },
];

export const initialArtworks = rawInitialArtworks.map((artwork, index) => extendArtworkRecord(artwork, index + 1));

export const initialFeedbacks = [
  {
    id: 'feedback-01',
    artistName: '김서윤',
    artworkTitle: '파문이 머문 방',
    category: 'q1',
    categoryLabel: '① 가장 오래 남은 작품',
    content:
      '조용한 화면인데도 입구를 지나고 나서까지 이미지가 따라왔습니다. 작품의 잔상이 공간 전체를 천천히 묶는 느낌이었습니다.',
    createdAt: '2026-06-18T09:00:00.000Z',
  },
  {
    id: 'feedback-02',
    artistName: '이채린',
    artworkTitle: '잔광의 표면',
    category: 'q2',
    categoryLabel: '② 공간에서 다시 보고 싶은 작품',
    content:
      '한 번 지나치면 끝나는 장면이 아니라, 다시 서서 보고 싶게 만드는 표면의 밀도가 좋았습니다.',
    createdAt: '2026-06-18T09:24:00.000Z',
  },
  {
    id: 'feedback-03',
    artistName: '윤지호',
    artworkTitle: '머무는 그림자',
    category: 'q3',
    categoryLabel: '③ 작업 세계가 더 알고 싶은 작가',
    content:
      '작가가 그림자와 빈 공간을 어떻게 다루는지 더 보고 싶었습니다. 작업 방식이 궁금해지는 전시였습니다.',
    createdAt: '2026-06-18T10:11:00.000Z',
  },
  {
    id: 'feedback-04',
    artistName: '정우진',
    artworkTitle: '유리 너머의 온도',
    category: 'q1',
    categoryLabel: '① 가장 오래 남은 작품',
    content:
      '재료가 차가운데 화면은 이상하게 따뜻했습니다. 보자마자 바로 의미를 알기보다, 시간이 지나며 뒤늦게 남는 작품이었습니다.',
    createdAt: '2026-06-19T13:01:00.000Z',
  },
  {
    id: 'feedback-05',
    artistName: '장예린',
    artworkTitle: '사라지기 전의 문장',
    category: 'q2',
    categoryLabel: '② 공간에서 다시 보고 싶은 작품',
    content:
      '문장과 이미지가 사라지는 경계가 인상적이었습니다. 다시 가서 천천히 읽어보고 싶은 작업입니다.',
    createdAt: '2026-06-20T15:47:00.000Z',
  },
  {
    id: 'feedback-06',
    artistName: '김나윤',
    artworkTitle: '오래된 파도',
    category: 'q1',
    categoryLabel: '① 가장 오래 남은 작품',
    content:
      '작품 앞에 서 있으니 오래된 기억의 리듬이 같이 흔들리는 것 같았습니다. 잔향이 길게 남는 타입의 작업입니다.',
    createdAt: '2026-06-21T11:20:00.000Z',
  },
];

export function cloneArtworks(source = initialArtworks) {
  return source.map((artwork, index) => extendArtworkRecord(artwork, artwork.order ?? index + 1));
}

export function cloneFeedbacks(source = initialFeedbacks) {
  return source.map((feedback) => ({ ...feedback }));
}

export function getInitialOpenCallAfterimageState() {
  return {
    artworks: cloneArtworks(),
    feedbacks: cloneFeedbacks(),
    submitted: {
      submitted: false,
      submittedAt: null,
    },
  };
}

export function getCategoryLabel(categoryKey) {
  return selectionCategories[categoryKey]?.label ?? categoryKey;
}

export function getCategoryPrompt(categoryKey) {
  return selectionCategories[categoryKey]?.prompt ?? categoryKey;
}

export function getCategoryShortLabel(categoryKey) {
  return selectionCategories[categoryKey]?.shortLabel ?? categoryKey;
}
