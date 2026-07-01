# REAL_ARTWORK_DATA_GUIDE

이 문서는 `UNFRAME OPEN CALL 01 / Afterimage`의 실제 1차 선정 작가 데이터를 정리할 때 사용하는 입력 가이드입니다.

## 목적

- 현재 mock 데이터를 실제 작품 데이터로 교체할 때 필요한 필드를 표준화합니다.
- Firestore seed 또는 로컬 fallback 데이터에 동일한 구조를 유지하기 위한 기준입니다.
- seed 전 데이터 검증과 누락 체크의 기준으로 사용합니다.

## 필수 필드

- `id`
- `artist`
- `title`
- `material`
- `size`
- `year`
- `desc`
- `image`
- `thumbnailImage`
- `isVisible`
- `order`

## 선택 필드

- `artistEn`
- `titleEn`
- `instagram`
- `website`
- `portfolioUrl`

## 필드 설명

- `id`: 작품 고유 ID. 영문/숫자/하이픈 조합을 권장합니다.
- `artist`: 작가명입니다.
- `title`: 작품명입니다.
- `material`: 재료입니다.
- `size`: 크기입니다.
- `year`: 제작연도입니다.
- `desc`: 짧은 작품 소개 또는 작가노트입니다.
- `image`: 상세 모달용 대표 이미지 URL입니다.
- `thumbnailImage`: 카드 그리드용 썸네일 이미지 URL입니다. 없으면 `image`를 대체값으로 사용합니다.
- `isVisible`: 공개 여부입니다. `true`일 때만 프리뷰 페이지에 노출하는 것을 권장합니다.
- `order`: 노출 순서입니다. 작은 숫자부터 먼저 노출됩니다.
- `artistEn`: 영문 작가명입니다.
- `titleEn`: 영문 작품명입니다.
- `instagram`: 작가 인스타그램 링크입니다.
- `website`: 작가 웹사이트 링크입니다.
- `portfolioUrl`: 포트폴리오 링크입니다.
- 이미지 URL은 imgbb 업로드 결과의 `displayUrl` 또는 `url`을 사용할 수 있습니다.
- `thumbnailImage`에는 `thumbUrl` 또는 `mediumUrl`을 사용할 수 있습니다.
- `deleteUrl`은 관리자 보관용으로만 사용하고 공개 데이터에는 넣지 않습니다.
- 관리자 이미지 업로드 탭에서 ImgBB 업로드 후 선택한 작품에 `image`/`thumbnailImage`를 바로 적용할 수 있습니다.
- `deleteUrl`은 작품 데이터에 저장하지 않습니다.
- 관리자 작품 데이터 탭에서 등록된 작품을 삭제할 수 있습니다.
- 관리자 작품 데이터 탭에서 등록된 작품 정보를 수정할 수 있습니다.
- 수정 가능한 항목은 작가명, 작품명, 재료, 크기, 연도, 작품 소개, 공개 여부, 노출 순서입니다.
- 이미지 교체는 작품/이미지 업로드 탭의 기존 작품 이미지 교체 기능을 사용합니다.
- 작품 삭제 시 Firestore artwork 문서는 삭제되지만, 이미 수집된 responses 문서는 자동 삭제되지 않습니다.
- 관리자는 응답 관리 탭에서 관람자 응답을 무효 처리하거나 복구할 수 있습니다.
- 무효 처리된 응답은 Firestore에서 삭제되지 않으며, 기본 결과 집계에서 제외됩니다.
- ImgBB에 업로드된 이미지는 자동 삭제되지 않습니다.

## 데이터 입력 권장 사항

- `id`와 `order`는 중복되지 않도록 관리합니다.
- 실제 공개용 데이터는 `image`와 `thumbnailImage`를 모두 채우는 것을 권장합니다.
- 카드 이미지와 상세 이미지가 다를 경우 `thumbnailImage`와 `image`를 분리합니다.
- 임시 데이터는 `isVisible: false`로 숨길 수 있습니다.

## 예시

```js
{
  id: 'artist-01',
  artist: '홍길동',
  title: '잔상의 표면',
  material: '캔버스에 유채',
  size: '90 x 120 cm',
  year: '2026',
  desc: '관람자의 시선이 남기는 흔적을 표면의 깊이로 전환한 작업입니다.',
  image: 'https://example.com/artwork-large.jpg',
  thumbnailImage: 'https://example.com/artwork-thumb.jpg',
  isVisible: true,
  order: 1,
}
```

## 운영 메모

- 실제 데이터 확정 후에는 `src/data/openCallAfterimageMockData.js` 또는 Firestore seed 소스로 이 구조를 옮깁니다.
- seed 실행 전에는 `src/utils/validateAfterimageArtworks.js`로 누락과 중복을 검사할 수 있습니다.
