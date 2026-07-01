import { useEffect, useState } from 'react';
import ModalShell from '../ModalShell';

function createFormState(event) {
  return {
    label: event?.label ?? '',
    title: event?.title ?? '',
    titleEn: event?.titleEn ?? '',
    description: event?.description ?? '',
    order: `${event?.order ?? 1}`,
    isPublished: event?.isPublished !== false,
  };
}

function getValidationError(formState, event) {
  const requiredFields = [formState.label, formState.title, event?.slug, event?.eventId, formState.order];

  if (requiredFields.some((value) => !`${value ?? ''}`.trim())) {
    return '필수 항목을 모두 입력해주세요.';
  }

  const orderValue = Number(formState.order);
  if (!Number.isFinite(orderValue) || !Number.isInteger(orderValue)) {
    return '노출 순서는 숫자로 입력해주세요.';
  }

  return '';
}

export default function OpenCallEventEditModal({ event, isOpen, onClose, onSave, notify }) {
  const [formData, setFormData] = useState(() => createFormState(event));
  const [error, setError] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    setFormData(createFormState(event));
    setError('');
    setIsSaving(false);
  }, [event, isOpen]);

  if (!isOpen || !event) {
    return null;
  }

  const handleFieldChange = (field, value) => {
    setFormData((current) => ({
      ...current,
      [field]: value,
    }));
  };

  const handleSubmit = async (submitEvent) => {
    submitEvent.preventDefault();

    const validationError = getValidationError(formData, event);
    if (validationError) {
      setError(validationError);
      return;
    }

    setError('');
    setIsSaving(true);

    try {
      await onSave?.({
        eventId: event.eventId,
        updates: {
          label: formData.label.trim(),
          title: formData.title.trim(),
          titleEn: formData.titleEn.trim(),
          description: formData.description.trim(),
          order: Number(formData.order),
          isPublished: Boolean(formData.isPublished),
        },
      });

      onClose?.();
    } catch (saveError) {
      if (saveError?.code === 'permission-denied') {
        const message = 'Firestore 권한 문제로 오픈콜 정보를 수정하지 못했습니다. 관리자 Google 계정과 Firestore Rules를 확인해주세요.';
        setError(message);
        notify?.(message, 'warning');
      } else if (saveError instanceof Error && saveError.message) {
        setError(saveError.message);
        notify?.(saveError.message, 'warning');
      } else {
        const message = '오픈콜 정보 수정 중 문제가 발생했습니다.';
        setError(message);
        notify?.(message, 'warning');
      }
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <ModalShell
      title="오픈콜 정보 수정"
      subtitle={event.label ?? 'UNFRAME OPEN CALL'}
      onClose={onClose}
      maxWidth={980}
      className="modal-panel--artwork-edit modal-panel--event-edit"
    >
      <form className="artwork-edit-modal" onSubmit={handleSubmit}>
        <div className="artwork-edit-modal__intro">
          <p className="artwork-edit-modal__copy">
            비공개로 변경하면 관리자에서는 관리할 수 있지만, 공개 페이지에는 준비 중 안내가 표시됩니다.
          </p>
          <p className="artwork-edit-modal__note">slug와 eventId는 경로 안정성을 위해 읽기 전용으로 유지됩니다.</p>
        </div>

        <div className="admin-form-grid">
          <label className="admin-form-field">
            <span className="submission-field__label">slug</span>
            <input className="admin-form-field__input" type="text" value={event.slug ?? ''} readOnly />
          </label>

          <label className="admin-form-field">
            <span className="submission-field__label">eventId</span>
            <input className="admin-form-field__input" type="text" value={event.eventId ?? ''} readOnly />
          </label>

          <label className="admin-form-field">
            <span className="submission-field__label">라벨 *</span>
            <input
              className="admin-form-field__input"
              type="text"
              value={formData.label}
              onChange={(event) => handleFieldChange('label', event.target.value)}
            />
          </label>

          <label className="admin-form-field">
            <span className="submission-field__label">국문 제목 *</span>
            <input
              className="admin-form-field__input"
              type="text"
              value={formData.title}
              onChange={(event) => handleFieldChange('title', event.target.value)}
            />
          </label>

          <label className="admin-form-field">
            <span className="submission-field__label">영문 제목</span>
            <input
              className="admin-form-field__input"
              type="text"
              value={formData.titleEn}
              onChange={(event) => handleFieldChange('titleEn', event.target.value)}
            />
          </label>

          <label className="admin-form-field">
            <span className="submission-field__label">노출 순서 *</span>
            <input
              className="admin-form-field__input"
              type="number"
              min="1"
              step="1"
              value={formData.order}
              onChange={(event) => handleFieldChange('order', event.target.value)}
            />
          </label>

          <label className="admin-form-field admin-form-field--full">
            <span className="submission-field__label">소개 문구</span>
            <textarea
              className="admin-form-field__textarea"
              rows={5}
              value={formData.description}
              onChange={(event) => handleFieldChange('description', event.target.value)}
            />
          </label>

          <label className="admin-form-field admin-form-field--switch admin-form-field--full">
            <span>
              <span className="submission-field__label">공개 페이지 활성화</span>
              <span className="admin-form-field__hint">
                비공개로 변경하면 관리자에서는 관리할 수 있지만, 공개 페이지에는 준비 중 안내가 표시됩니다.
              </span>
            </span>
            <input
              type="checkbox"
              checked={formData.isPublished}
              onChange={(event) => handleFieldChange('isPublished', event.target.checked)}
            />
          </label>
        </div>

        {error ? <p className="admin-form-note">{error}</p> : null}

        <div className="modal-actions">
          <button type="button" className="secondary-button" onClick={onClose} disabled={isSaving}>
            취소
          </button>
          <button type="submit" className="primary-button" disabled={isSaving}>
            {isSaving ? '저장 중...' : '저장하기'}
          </button>
        </div>
      </form>
    </ModalShell>
  );
}
