import { useMemo, useState } from 'react';

const responseFilters = [
  { key: 'valid', label: '유효 응답' },
  { key: 'invalid', label: '무효 응답' },
  { key: 'all', label: '전체' },
];

function formatResponseDateTime(value) {
  if (!value) {
    return '미지정';
  }

  return new Date(value).toLocaleString('ko-KR', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function getArtworkLabel(artwork) {
  if (!artwork) {
    return '삭제되었거나 찾을 수 없는 작품';
  }

  const artist = artwork.artist ?? artwork.artistName ?? '';
  const title = artwork.title ?? artwork.artworkTitle ?? '';
  const combined = [artist, title].filter(Boolean).join(', ');

  return combined || `artworkId: ${artwork.id ?? '미지정'}`;
}

function getSelectionLabel(artworksById, artworkId) {
  if (!artworkId) {
    return '미지정';
  }

  const artwork = artworksById.get(artworkId) ?? null;
  if (artwork) {
    return getArtworkLabel(artwork);
  }

  return `삭제되었거나 찾을 수 없는 작품\nartworkId: ${artworkId}`;
}

function sortResponses(left, right) {
  const leftCreatedAt = left.createdAt ?? '';
  const rightCreatedAt = right.createdAt ?? '';

  if (leftCreatedAt !== rightCreatedAt) {
    return rightCreatedAt.localeCompare(leftCreatedAt);
  }

  return (right.id ?? '').localeCompare(left.id ?? '');
}

export default function ResponseManagementPanel({ eventId, responses = [], artworks = [], onResponseUpdated, notify }) {
  const [responseFilter, setResponseFilter] = useState('valid');
  const [updatingResponseId, setUpdatingResponseId] = useState('');
  // TODO: Add admin-only bulk invalidation for test responses after confirmation UX is defined.

  const artworksById = useMemo(() => new Map(artworks.map((artwork) => [artwork.id, artwork])), [artworks]);

  const totalResponses = responses.length;
  const validResponses = useMemo(() => responses.filter((response) => response.isInvalidated !== true), [responses]);
  const invalidResponses = useMemo(() => responses.filter((response) => response.isInvalidated === true), [responses]);

  const filteredResponses = useMemo(() => {
    const source =
      responseFilter === 'valid'
        ? validResponses
        : responseFilter === 'invalid'
          ? invalidResponses
          : responses;

    return [...source].sort(sortResponses);
  }, [invalidResponses, responseFilter, responses, validResponses]);

  const clientIdCounts = useMemo(() => {
    return responses.reduce((accumulator, response) => {
      const clientId = response.clientId ?? '';
      if (!clientId) {
        return accumulator;
      }

      accumulator[clientId] = (accumulator[clientId] ?? 0) + 1;
      return accumulator;
    }, {});
  }, [responses]);

  const handleInvalidate = async (response) => {
    if (!onResponseUpdated || updatingResponseId) {
      return;
    }

    const reasonInput = window.prompt('무효 처리 사유를 입력해주세요. 예: 테스트 제출, 중복 제출, 오류 응답', '');
    if (reasonInput === null) {
      return;
    }

    const confirmed = window.confirm('이 응답을 무효 처리하시겠습니까?\n무효 처리된 응답은 결과 집계에서 제외됩니다.');
    if (!confirmed) {
      return;
    }

    const reason = reasonInput.trim();

    setUpdatingResponseId(response.id);

    try {
      await onResponseUpdated(response.id, {
        isInvalidated: true,
        invalidatedReason: reason,
      });
      notify('응답이 무효 처리되었습니다.', 'success');
    } catch (error) {
      if (error?.code === 'permission-denied') {
        notify('Firestore 권한 문제로 응답 상태를 변경하지 못했습니다. 관리자 Google 계정과 Firestore Rules를 확인해주세요.', 'warning');
      } else {
        notify('응답 무효 처리 중 문제가 발생했습니다.', 'warning');
      }
    } finally {
      setUpdatingResponseId((current) => (current === response.id ? '' : current));
    }
  };

  const handleRestore = async (response) => {
    if (!onResponseUpdated || updatingResponseId) {
      return;
    }

    const confirmed = window.confirm(
      '이 응답을 다시 유효 응답으로 복구하시겠습니까?\n복구된 응답은 결과 집계에 다시 포함됩니다.',
    );

    if (!confirmed) {
      return;
    }

    setUpdatingResponseId(response.id);

    try {
      await onResponseUpdated(response.id, {
        isInvalidated: false,
      });
      notify('응답이 복구되었습니다.', 'success');
    } catch (error) {
      if (error?.code === 'permission-denied') {
        notify('Firestore 권한 문제로 응답 상태를 변경하지 못했습니다. 관리자 Google 계정과 Firestore Rules를 확인해주세요.', 'warning');
      } else {
        notify('응답 복구 중 문제가 발생했습니다.', 'warning');
      }
    } finally {
      setUpdatingResponseId((current) => (current === response.id ? '' : current));
    }
  };

  const title = `전체 ${totalResponses}건 · 유효 ${validResponses.length}건 · 무효 ${invalidResponses.length}건`;

  return (
    <section className="content-section">
      <div className="section-heading">
        <div>
          <p className="section-kicker">응답 관리</p>
          <h2 className="section-title">관람자 응답 상태 관리</h2>
          <p className="section-description">무효 처리된 응답은 삭제되지 않으며, 기본 결과 집계에서 제외됩니다.</p>
        </div>
      </div>

      <div className="admin-preview-grid">
        <article className="admin-preview-card">
          <p className="section-kicker">응답 요약</p>
          <h3 className="admin-preview-card__title">{title}</h3>
          <ul className="admin-preview-card__list">
            <li>eventId {eventId ?? '미지정'}</li>
            <li>유효 응답은 기본 집계와 유효 CSV에 반영됩니다.</li>
            <li>무효 응답은 삭제되지 않고 복구할 수 있습니다.</li>
          </ul>
        </article>
      </div>

      <div className="admin-filterbar" role="tablist" aria-label="응답 상태 필터">
        {responseFilters.map((filter) => (
          <button
            key={filter.key}
            type="button"
            className={`admin-filterbar__item ${responseFilter === filter.key ? 'is-active' : ''}`}
            onClick={() => setResponseFilter(filter.key)}
          >
            {filter.label}
          </button>
        ))}
      </div>

      {filteredResponses.length === 0 ? (
        <div className="empty-state">
          <p className="empty-state__title">표시할 응답이 없습니다.</p>
          <p className="empty-state__copy">선택한 필터 조건에 맞는 응답이 아직 없습니다.</p>
        </div>
      ) : (
        <div className="table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th>상태</th>
                <th>제출 시간</th>
                <th>clientId</th>
                <th>선택 1</th>
                <th>선택 2</th>
                <th>선택 3</th>
                <th>무효 사유</th>
                <th>관리</th>
              </tr>
            </thead>
            <tbody>
              {filteredResponses.map((response) => {
                const isInvalidated = response.isInvalidated === true;
                const isDuplicated = (clientIdCounts[response.clientId ?? ''] ?? 0) > 1;
                const actionLabel = isInvalidated ? '복구' : '무효 처리';
                const isUpdating = updatingResponseId === response.id;

                return (
                  <tr key={response.id} className={isInvalidated ? 'admin-table__row--inactive' : ''}>
                    <td>
                      <div className="response-status-stack">
                        <span className={`artwork-badge ${isInvalidated ? 'response-badge--invalid' : 'response-badge--valid'}`}>
                          {isInvalidated ? '무효' : '유효'}
                        </span>
                        {isDuplicated ? <span className="artwork-badge response-badge--duplicate">중복 가능</span> : null}
                      </div>
                    </td>
                    <td>{formatResponseDateTime(response.createdAt)}</td>
                    <td>
                      <div className="response-cell-stack">
                        <span className="response-cell__value">{response.clientId || '미지정'}</span>
                        {isDuplicated ? <span className="response-cell__helper">중복 가능</span> : null}
                      </div>
                    </td>
                    <td>
                      <div className="response-selection">
                        <span className="response-selection__label">① 가장 오래 남은 작품</span>
                        <span className="response-selection__value">{getSelectionLabel(artworksById, response.q1ArtworkId)}</span>
                      </div>
                    </td>
                    <td>
                      <div className="response-selection">
                        <span className="response-selection__label">② 다시 보고 싶은 작품</span>
                        <span className="response-selection__value">{getSelectionLabel(artworksById, response.q2ArtworkId)}</span>
                      </div>
                    </td>
                    <td>
                      <div className="response-selection">
                        <span className="response-selection__label">③ 더 알고 싶은 작가</span>
                        <span className="response-selection__value">{getSelectionLabel(artworksById, response.q3ArtworkId)}</span>
                      </div>
                    </td>
                    <td>
                      <div className="response-cell-stack">
                        <span className="response-cell__value">{response.invalidatedReason ? response.invalidatedReason : '없음'}</span>
                        {isInvalidated && response.invalidatedAt ? (
                          <span className="response-cell__helper">무효 시각 {formatResponseDateTime(response.invalidatedAt)}</span>
                        ) : null}
                      </div>
                    </td>
                    <td>
                      <div className="admin-table__actions">
                        {isInvalidated ? (
                          <button
                            type="button"
                            className="secondary-button"
                            onClick={() => handleRestore(response)}
                            disabled={isUpdating || !onResponseUpdated}
                          >
                            {isUpdating ? '처리 중...' : '복구'}
                          </button>
                        ) : (
                          <button
                            type="button"
                            className="secondary-button admin-danger-button"
                            onClick={() => handleInvalidate(response)}
                            disabled={isUpdating || !onResponseUpdated}
                          >
                            {isUpdating ? '처리 중...' : actionLabel}
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
