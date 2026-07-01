export default function AdminFeedbackList({ feedbacks }) {
  if (feedbacks.length === 0) {
    return null;
  }

  return (
    <section className="content-section">
      <div className="section-heading">
        <div>
          <p className="section-kicker">관람자 선택 이유</p>
          <h2 className="section-title">정성 피드백 목록</h2>
        </div>
      </div>

      <div className="feedback-grid">
        {feedbacks.map((feedback) => (
          <article className="feedback-card" key={feedback.id}>
            <div className="feedback-card__meta">
              <div>
                <p className="feedback-card__artist">{feedback.artistName}</p>
                <h3 className="feedback-card__title">{feedback.artworkTitle}</h3>
              </div>
              <span className="feedback-card__category">{feedback.categoryLabel}</span>
            </div>
            <p className="feedback-card__content">{feedback.content}</p>
            {feedback.createdAtLabel ? <p className="feedback-card__timestamp">{feedback.createdAtLabel}</p> : null}
          </article>
        ))}
      </div>
    </section>
  );
}
