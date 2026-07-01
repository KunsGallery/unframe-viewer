import { useState } from 'react';
import ModalShell from './ModalShell';
import { selectionCategoryList } from '../../data/openCallAfterimageMockData';

export default function SubmissionModal({ artworksById, selection, onClose, onSubmit }) {
  const [reason, setReason] = useState('');

  return (
    <ModalShell
      title="당신의 잔상 기록"
      subtitle="제출 전 확인"
      onClose={onClose}
      className="modal-panel--submission"
      backdropClassName="modal-backdrop--submission"
    >
      <p className="submission-intro">제출하기 전, 선택한 작품을 마지막으로 확인해주세요.</p>

      <div className="submission-summary">
        {selectionCategoryList.map((category) => {
          const artwork = selection[category.key] ? artworksById.get(selection[category.key]) : null;

          return (
            <div className="submission-summary__row" key={category.key}>
              <span className="submission-summary__label">{category.prompt}</span>
              <span className="submission-summary__value">
                {artwork ? `${artwork.artist ?? artwork.artistName} · ${artwork.title ?? artwork.artworkTitle}` : '미선택'}
              </span>
            </div>
          );
        })}
      </div>

      <label className="submission-field">
        <span className="submission-field__label">선택하신 이유를 들려주세요. 선택사항</span>
        <textarea
          className="submission-field__textarea"
          value={reason}
          onChange={(event) => setReason(event.target.value)}
          placeholder="남겨주신 메시지는 작가와 작품을 더 깊이 소개하기 위한 UNFRAME의 큐레이션 소스로 소중히 활용됩니다."
          rows={6}
        />
      </label>

      <p className="submission-note">
        선택 이유는 선택 사항입니다. 기록된 내용은 관람자 반응 아카이브로 보존됩니다.
      </p>

      <div className="modal-actions">
        <button type="button" className="secondary-button" onClick={onClose}>
          돌아가기
        </button>
        <button type="button" className="primary-button" onClick={() => onSubmit(reason)}>
          잔상 제출하기
        </button>
      </div>
    </ModalShell>
  );
}
