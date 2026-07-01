import { selectionCategories } from '../../data/openCallAfterimageMockData';

export default function SelectionBar({ artworksById, selection, onOpenSubmission, submitted = false }) {
  const items = Object.entries(selection).map(([categoryKey, artworkId]) => ({
    categoryKey,
    artwork: artworkId ? artworksById.get(artworkId) ?? null : null,
    category: selectionCategories[categoryKey],
  }));

  return (
    <div className="selection-bar">
      {submitted ? (
        <>
          <div className="selection-bar__copy selection-bar__copy--locked">
            <p className="section-kicker">잔상 기록 완료</p>
            <p className="selection-bar__locked-title">이미 잔상이 기록되었습니다.</p>
            <p className="selection-bar__helper selection-bar__helper--locked">참여해주셔서 감사합니다.</p>
          </div>
          <div className="selection-bar__actions">
            <button type="button" className="secondary-button" disabled>
              제출 완료
            </button>
          </div>
        </>
      ) : (
        <>
          <div className="selection-bar__copy">
            <p className="section-kicker">나의 잔상 목록</p>
            <div className="selection-bar__chips">
              {items.map(({ categoryKey, artwork, category }) => (
                <div className={`selection-pill ${artwork ? 'is-selected' : 'is-empty'}`} key={categoryKey}>
                  <span className="selection-card-title selection-pill__label">{category.shortLabel}</span>
                  <span
                    className={`selection-card-value selection-pill__value ${artwork ? '' : 'selection-card-empty'}`.trim()}
                  >
                    {artwork ? `${artwork.artist ?? artwork.artistName} · ${artwork.title ?? artwork.artworkTitle}` : '미선택'}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="selection-bar__actions">
            <p className="selection-bar__helper">3개 항목을 모두 선택해야 잔상 기록을 제출할 수 있습니다.</p>
            <button
              type="button"
              className="primary-button"
              onClick={onOpenSubmission}
              disabled={items.some(({ artwork }) => !artwork)}
            >
              잔상 기록하기
            </button>
          </div>
        </>
      )}
    </div>
  );
}
