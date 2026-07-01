function escapeCsvValue(value) {
  const text = value == null ? '' : String(value);
  return `"${text.replaceAll('"', '""').replace(/\r?\n/g, ' ')}"`;
}

function toCsvRow(values) {
  return values.map(escapeCsvValue).join(',');
}

function formatLocalDate(date) {
  const year = String(date.getFullYear());
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');

  return `${year}-${month}-${day}`;
}

function getCsvFilename(openCall) {
  const slug = openCall?.slug ?? 'afterimage';
  const title = openCall?.titleEn ?? openCall?.title ?? 'OpenCall';
  const normalizedTitle = String(title)
    .replace(/\s+/g, '_')
    .replace(/[^\w-]/g, '')
    .slice(0, 24);

  return `UNFRAME_${slug}_${normalizedTitle}_Export_${formatLocalDate(new Date())}.csv`;
}

function normalizeArtworkLabel(artwork) {
  if (!artwork) {
    return '삭제되었거나 찾을 수 없는 작품';
  }

  const artist = artwork.artist ?? artwork.artistName ?? '';
  const title = artwork.title ?? artwork.artworkTitle ?? '';
  const label = [artist, title].filter(Boolean).join(', ');

  return label || `artworkId: ${artwork.id ?? '미지정'}`;
}

function formatResponseSelection(artworkLookup, artworkId) {
  if (!artworkId) {
    return '';
  }

  const artwork = artworkLookup.get(artworkId) ?? null;
  if (artwork) {
    return normalizeArtworkLabel(artwork);
  }

  return `삭제되었거나 찾을 수 없는 작품 (artworkId: ${artworkId})`;
}

function createArtworkLookup(artworks = []) {
  return new Map(artworks.map((artwork) => [artwork.id, artwork]));
}

export function buildOpenCallCsv({ rows, feedbacks, responses = [], artworks = [], openCall, includeInvalidated = false }) {
  const responseList = includeInvalidated ? [...responses] : responses.filter((response) => response.isInvalidated !== true);
  const artworkLookup = createArtworkLookup(artworks);
  const clientIdCounts = responseList.reduce((accumulator, response) => {
    const clientId = response.clientId ?? '';
    if (!clientId) {
      return accumulator;
    }

    accumulator[clientId] = (accumulator[clientId] ?? 0) + 1;
    return accumulator;
  }, {});

  const lines = [];

  lines.push(
    toCsvRow(['순위', '공개여부', '노출순서', '작가명', '작품명', '가장오래남은작품(Q1)', '공간다시보고픈작품(Q2)', '더알고픈작가(Q3)', '합계']),
  );

  [...rows].forEach((artwork, index) => {
    lines.push(
      toCsvRow([
        index + 1,
        artwork.isVisible === false ? '비공개' : '공개',
        artwork.order ?? '',
        artwork.artist ?? artwork.artistName,
        artwork.title ?? artwork.artworkTitle,
        artwork.q1_votes,
        artwork.q2_votes,
        artwork.q3_votes,
        artwork.q1_votes + artwork.q2_votes + artwork.q3_votes,
      ]),
    );
  });

  lines.push('');
  lines.push('[수집된 관람자 정성 피드백 리스트]');
  lines.push(toCsvRow(['대상작가', '대상작품', '카테고리', '작성내용', '제출시간', 'ClientId']));

  feedbacks.forEach((feedback) => {
    lines.push(
      toCsvRow([
        feedback.artistName,
        feedback.artworkTitle,
        feedback.categoryLabel,
        feedback.content,
        feedback.createdAtLabel ?? feedback.createdAt ?? '',
        feedback.clientId ?? '',
      ]),
    );
  });

  lines.push('');
  lines.push(includeInvalidated ? '[응답 원문 - 전체]' : '[응답 원문 - 유효 응답]');
  lines.push(
    toCsvRow([
      'responseId',
      'clientId',
      'isInvalidated',
      'invalidatedReason',
      'invalidatedAt',
      'createdAt',
      'updatedAt',
      'userAgent',
      '중복가능',
      '선택1',
      '선택2',
      '선택3',
    ]),
  );

  responseList.forEach((response) => {
    const isDuplicated = (clientIdCounts[response.clientId ?? ''] ?? 0) > 1;

    lines.push(
      toCsvRow([
        response.id ?? '',
        response.clientId ?? '',
        response.isInvalidated === true ? 'true' : 'false',
        response.invalidatedReason ?? '',
        response.invalidatedAt ?? '',
        response.createdAt ?? '',
        response.updatedAt ?? '',
        response.userAgent ?? '',
        isDuplicated ? '중복 가능' : '',
        formatResponseSelection(artworkLookup, response.q1ArtworkId),
        formatResponseSelection(artworkLookup, response.q2ArtworkId),
        formatResponseSelection(artworkLookup, response.q3ArtworkId),
      ]),
    );
  });

  return `\uFEFF${lines.join('\r\n')}`;
}

export function buildOpenCallAfterimageCsv({ rows, feedbacks, responses, artworks, openCall, includeInvalidated = false }) {
  return buildOpenCallCsv({ rows, feedbacks, responses, artworks, openCall, includeInvalidated });
}

export function downloadOpenCallAfterimageCsv({ rows, feedbacks, responses, artworks, openCall, includeInvalidated = false }) {
  const csv = buildOpenCallCsv({ rows, feedbacks, responses, artworks, openCall, includeInvalidated });
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');

  anchor.href = url;
  const filenameSuffix = includeInvalidated ? 'All' : 'Valid';
  anchor.download = getCsvFilename(openCall).replace(/\.csv$/, `_${filenameSuffix}.csv`);
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
}
