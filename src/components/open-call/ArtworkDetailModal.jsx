import { useEffect, useState } from 'react';
import ModalShell from './ModalShell';
import { selectionCategoryList } from '../../data/openCallAfterimageMockData';

export default function ArtworkDetailModal({
  artwork,
  userPicks,
  artworksById,
  selectedCount,
  isReadyToSubmit,
  onClose,
  onToggleCategory,
  onOpenSubmissionModal,
  submitted,
}) {
  const [hasImageError, setHasImageError] = useState(false);

  useEffect(() => {
    setHasImageError(false);
  }, [artwork?.id]);

  if (!artwork) {
    return null;
  }

  const artistName = artwork.artist ?? artwork.artistName ?? '';
  const artworkTitle = artwork.title ?? artwork.artworkTitle ?? '';
  const imageSource = artwork.image || artwork.imageUrl || artwork.thumbnailImage || '';
  const material = artwork.material ?? artwork.medium ?? '';
  const picks = userPicks ?? {};
  const currentCount = typeof selectedCount === 'number' ? selectedCount : Object.values(picks).filter(Boolean).length;

  const submissionSummary = selectionCategoryList.map((category) => {
    const artworkId = picks[category.key];
    const pickedArtwork = artworkId ? artworksById?.get(artworkId) ?? null : null;

    return {
      ...category,
      artwork: pickedArtwork,
    };
  });

  return (
    <ModalShell
      title={artworkTitle}
      subtitle={artistName}
      onClose={onClose}
      className="modal-panel--detail"
      backdropClassName="modal-backdrop--detail"
    >
      <div className="detail-layout">
        <div className="detail-layout__media">
          {imageSource && !hasImageError ? (
            <img
              src={imageSource}
              alt={`${artistName}의 작품 ${artworkTitle}`}
              onError={() => setHasImageError(true)}
            />
          ) : (
            <div className="detail-layout__fallback">
              <span className="detail-layout__fallback-copy">이미지를 불러오지 못했습니다.</span>
              <span className="detail-layout__fallback-copy detail-layout__fallback-copy--subtle">UNFRAME OPEN CALL 01</span>
            </div>
          )}
        </div>

        <div className="detail-layout__content">
          <div className="detail-meta">
            <span>{artwork.year}</span>
            <span>{material}</span>
            <span>{artwork.size}</span>
          </div>

          <p className="detail-note">{artwork.desc ?? artwork.note}</p>

          <div className="detail-selection">
            <div className="detail-selection__heading">
              <p className="section-kicker">선택 기록</p>
              <p className="detail-selection__caption">
                3개의 항목은 서로 다른 작품을 가리켜도 되고, 한 작품이 여러 기준에 동시에 선택될 수도 있습니다.
              </p>
            </div>

            <div className="detail-choice-grid">
              {selectionCategoryList.map((category) => {
                const active = picks[category.key] === artwork.id;

                return (
                  <button
                    key={category.key}
                    type="button"
                    className={`choice-button ${active ? 'is-active' : ''}`}
                    onClick={() => onToggleCategory(category.key, artwork.id)}
                    disabled={submitted}
                    aria-pressed={active}
                  >
                    <span className="choice-button__label">{category.prompt}</span>
                    <span className="choice-button__hint">{category.shortLabel}</span>
                  </button>
                );
              })}
            </div>

            {submitted ? <p className="detail-selection__locked">기록이 완료되어 선택은 잠겨 있습니다.</p> : null}
          </div>

          <div className="detail-submit-panel">
            <div className="detail-submit-panel__heading">
              <div>
                <p className="section-kicker">현재 선택</p>
                <p className="detail-submit-panel__count">
                  <span>{currentCount}</span>/3
                </p>
              </div>

              <p className="detail-submit-panel__helper">
                {submitted
                  ? '이미 잔상이 기록되어 선택이 잠겨 있습니다.'
                  : isReadyToSubmit
                    ? '3개의 기준을 모두 선택했습니다. 바로 기록할 수 있습니다.'
                    : '3개의 기준을 모두 선택해주세요.'}
              </p>
            </div>

            <div className="detail-submit-panel__summary">
              {submissionSummary.map((item) => (
                <div className={`detail-submit-panel__summary-item ${item.artwork ? 'is-selected' : ''}`} key={item.key}>
                  <span className="detail-submit-panel__summary-label">{item.shortLabel}</span>
                  <span className="detail-submit-panel__summary-value">
                    {item.artwork ? `${item.artwork.artist ?? item.artwork.artistName} · ${item.artwork.title ?? item.artwork.artworkTitle}` : '미선택'}
                  </span>
                </div>
              ))}
            </div>

            <div className="detail-submit-panel__actions">
              {!submitted ? (
                <button
                  type="button"
                  className="primary-button"
                  onClick={onOpenSubmissionModal}
                  disabled={!isReadyToSubmit}
                >
                  잔상 기록하기
                </button>
              ) : (
                <button type="button" className="secondary-button" disabled>
                  기록 완료
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </ModalShell>
  );
}
