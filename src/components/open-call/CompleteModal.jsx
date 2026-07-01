import ModalShell from './ModalShell';

export default function CompleteModal({ onClose }) {
  return (
    <ModalShell
      title="당신의 잔상이 기록되었습니다."
      subtitle="제출 완료"
      onClose={onClose}
      className="modal-panel--complete"
      backdropClassName="modal-backdrop--complete"
    >
      <p className="complete-copy">{"선택은 단순한 순위 경쟁을 넘어,\n작품이 관람자에게 가닿은 방식을 보여주는 하나의 아카이브가 됩니다."}</p>

      <p className="complete-copy complete-copy--subtle">
        {"UNFRAME은 기록된 시선을 바탕으로\n작가와 작품을 더 깊이 소개할 방법을 이어가겠습니다."}
      </p>

      <div className="modal-actions modal-actions--single">
        <button type="button" className="primary-button" onClick={onClose}>
          프리뷰 다시 보기
        </button>
      </div>
    </ModalShell>
  );
}
