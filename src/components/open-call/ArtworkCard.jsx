import { useState } from 'react';
import { getCategoryLabel } from '../../data/openCallAfterimageMockData';

export default function ArtworkCard({ artwork, selectedCategories, onOpen }) {
  const [hasImageError, setHasImageError] = useState(false);
  const activeTags = selectedCategories.map((categoryKey) => getCategoryLabel(categoryKey));
  const artistName = artwork.artist ?? artwork.artistName ?? '';
  const artworkTitle = artwork.title ?? artwork.artworkTitle ?? '';
  const imageSource = artwork.thumbnailImage || artwork.image || artwork.imageUrl || '';

  return (
    <button type="button" className={`artwork-card ${activeTags.length > 0 ? 'is-highlighted' : ''}`} onClick={onOpen}>
      <div className="artwork-card__media">
        {!hasImageError ? (
          <img
            src={imageSource}
            alt={`${artistName}의 작품 ${artworkTitle}`}
            loading="lazy"
            onError={() => setHasImageError(true)}
          />
        ) : (
          <div className="artwork-card__fallback">
            <span className="artwork-card__fallback-copy">이미지를 불러오지 못했습니다.</span>
            <span className="artwork-card__fallback-copy artwork-card__fallback-copy--subtle">UNFRAME OPEN CALL 01</span>
            <span className="artwork-card__fallback-line" />
            <span className="artwork-card__fallback-line artwork-card__fallback-line--short" />
          </div>
        )}
        <div className="artwork-card__media-overlay" />
        {activeTags.length > 0 ? (
          <div className="artwork-card__tags">
            {activeTags.map((tag) => (
              <span className="artwork-badge" key={tag}>
                {tag}
              </span>
            ))}
          </div>
        ) : null}
      </div>

      <div className="artwork-card__body">
        <p className="artwork-card__artist">{artistName}</p>
        <h3 className="artwork-card__title">{artworkTitle}</h3>
        <div className="artwork-card__meta">
          <span>{artwork.year}</span>
          <span>{artwork.material ?? artwork.medium}</span>
        </div>
      </div>
    </button>
  );
}
