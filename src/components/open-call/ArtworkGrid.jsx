import ArtworkCard from './ArtworkCard';

export default function ArtworkGrid({ artworks, selection, onOpenArtwork }) {
  return (
    <section className="content-section">
      <div className="section-heading">
        <div>
          <p className="section-kicker">Preview Works</p>
          <h2 className="section-title">1차 선정작 프리뷰</h2>
        </div>
        <p className="section-description">
          카드는 잔상 기록 상태에 따라 태그가 표시됩니다.
        </p>
      </div>

      <div className="artwork-grid">
        {artworks.map((artwork) => {
          const selectedCategories = Object.entries(selection)
            .filter(([, artworkId]) => artworkId === artwork.id)
            .map(([categoryKey]) => categoryKey);

          return (
            <ArtworkCard
              key={artwork.id}
              artwork={artwork}
              selectedCategories={selectedCategories}
              onOpen={() => onOpenArtwork(artwork)}
            />
          );
        })}
      </div>
    </section>
  );
}
