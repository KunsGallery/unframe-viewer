function isNonEmptyString(value) {
  return typeof value === 'string' && value.trim().length > 0;
}

function collectDuplicateIndexes(map) {
  return Array.from(map.values()).filter((indexes) => indexes.length > 1);
}

export function validateAfterimageArtworks(artworks) {
  if (!Array.isArray(artworks)) {
    return [
      {
        index: -1,
        id: '',
        issues: ['작품 데이터는 배열이어야 합니다.'],
      },
    ];
  }

  const problemsByIndex = new Map();
  const idIndexMap = new Map();
  const orderIndexMap = new Map();

  const addIssue = (index, id, issue) => {
    const existing = problemsByIndex.get(index) ?? {
      index,
      id: id ?? '',
      issues: [],
    };

    existing.id = id ?? existing.id;
    existing.issues.push(issue);
    problemsByIndex.set(index, existing);
  };

  artworks.forEach((artwork, index) => {
    const id = isNonEmptyString(artwork?.id) ? artwork.id.trim() : '';

    if (!artwork || typeof artwork !== 'object') {
      addIssue(index, id, '작품 항목은 객체여야 합니다.');
      return;
    }

    if (!isNonEmptyString(artwork.id)) {
      addIssue(index, id, 'id가 필요합니다.');
    }

    if (!isNonEmptyString(artwork.artist)) {
      addIssue(index, id, 'artist가 필요합니다.');
    }

    if (!isNonEmptyString(artwork.title)) {
      addIssue(index, id, 'title이 필요합니다.');
    }

    if (!isNonEmptyString(artwork.material)) {
      addIssue(index, id, 'material이 필요합니다.');
    }

    if (!isNonEmptyString(artwork.size)) {
      addIssue(index, id, 'size가 필요합니다.');
    }

    if (!isNonEmptyString(artwork.year)) {
      addIssue(index, id, 'year가 필요합니다.');
    }

    if (!isNonEmptyString(artwork.desc)) {
      addIssue(index, id, 'desc가 필요합니다.');
    }

    if (!isNonEmptyString(artwork.image) && !isNonEmptyString(artwork.imageUrl)) {
      addIssue(index, id, 'image가 필요합니다.');
    }

    if (typeof artwork.isVisible !== 'boolean') {
      addIssue(index, id, 'isVisible은 boolean이어야 합니다.');
    }

    if (!Number.isInteger(artwork.order)) {
      addIssue(index, id, 'order는 정수여야 합니다.');
    }

    if (id) {
      const idIndexes = idIndexMap.get(id) ?? [];
      idIndexes.push(index);
      idIndexMap.set(id, idIndexes);
    }

    if (Number.isInteger(artwork.order)) {
      const orderIndexes = orderIndexMap.get(artwork.order) ?? [];
      orderIndexes.push(index);
      orderIndexMap.set(artwork.order, orderIndexes);
    }
  });

  collectDuplicateIndexes(idIndexMap).forEach((indexes) => {
    const duplicateId = artworks[indexes[0]]?.id ?? '';

    indexes.forEach((index) => {
      addIssue(index, duplicateId, `id "${duplicateId}"가 중복됩니다.`);
    });
  });

  collectDuplicateIndexes(orderIndexMap).forEach((indexes) => {
    const duplicateOrder = artworks[indexes[0]]?.order;

    indexes.forEach((index) => {
      addIssue(index, artworks[index]?.id ?? '', `order "${duplicateOrder}"가 중복됩니다.`);
    });
  });

  return Array.from(problemsByIndex.values()).sort((left, right) => left.index - right.index);
}
