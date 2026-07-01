export default function AdminStatsCards({ totalParticipants, topArtwork, feedbackCount, feedbackRate }) {
  return (
    <section className="admin-stats">
      <article className="admin-stat-card">
        <p className="section-kicker">총 누적 기록 수</p>
        <strong className="admin-stat-card__value">{totalParticipants}명 참여</strong>
        <p className="admin-stat-card__hint">q1/q2/q3 합산을 3으로 나눈 값 기준</p>
      </article>

      <article className="admin-stat-card">
        <p className="section-kicker">최대 잔상 점유작</p>
        <strong className="admin-stat-card__value">
          {topArtwork ? `${topArtwork.artist ?? topArtwork.artistName} - ${topArtwork.title ?? topArtwork.artworkTitle} (${topArtwork.q1_votes}표)` : '집계 중'}
        </strong>
        <p className="admin-stat-card__hint">q1_votes가 가장 높은 작품</p>
      </article>

      <article className="admin-stat-card">
        <p className="section-kicker">피드백 작성률</p>
        <strong className="admin-stat-card__value">{feedbackRate}%</strong>
        <p className="admin-stat-card__hint">정성 피드백 {feedbackCount}건</p>
      </article>
    </section>
  );
}
