import { useEffect, useMemo, useState } from 'react';
import ModalShell from '../ModalShell';
import { updateOpenCallArtwork } from '../../../utils/openCallFirestore';

function createInitialFormState(artwork) {
  return {
    artist: artwork?.artist ?? artwork?.artistName ?? '',
    artistEn: artwork?.artistEn ?? '',
    title: artwork?.title ?? artwork?.artworkTitle ?? '',
    titleEn: artwork?.titleEn ?? '',
    material: artwork?.material ?? artwork?.medium ?? '',
    size: artwork?.size ?? '',
    year: artwork?.year ?? '',
    desc: artwork?.desc ?? artwork?.note ?? '',
    instagram: artwork?.instagram ?? '',
    website: artwork?.website ?? '',
    portfolioUrl: artwork?.portfolioUrl ?? '',
    order: `${artwork?.order ?? 1}`,
    isVisible: artwork?.isVisible !== false,
  };
}

function buildUpdatePayload(formState) {
  return {
    artist: formState.artist.trim(),
    artistEn: formState.artistEn.trim(),
    title: formState.title.trim(),
    titleEn: formState.titleEn.trim(),
    material: formState.material.trim(),
    size: formState.size.trim(),
    year: formState.year.trim(),
    desc: formState.desc.trim(),
    instagram: formState.instagram.trim(),
    website: formState.website.trim(),
    portfolioUrl: formState.portfolioUrl.trim(),
    order: Number(formState.order),
    isVisible: formState.isVisible,
  };
}

function getValidationError(formState) {
  const requiredFields = ['artist', 'title', 'material', 'size', 'year', 'desc'];

  if (requiredFields.some((field) => !formState[field].trim())) {
    return '필수 항목을 모두 입력해주세요.';
  }

  const orderValue = Number(formState.order);
  if (!Number.isFinite(orderValue) || !Number.isInteger(orderValue) || orderValue < 1) {
    return '노출 순서는 숫자로 입력해주세요.';
  }

  return '';
}

export default function ArtworkEditModal({ artwork, eventId, onArtworkUpdated, onClose, notify }) {
  const [formData, setFormData] = useState(() => createInitialFormState(artwork));
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState('');

  const imageSummary = useMemo(
    () => ({
      imageUrl: artwork?.image ?? artwork?.imageUrl ?? '',
      thumbnailUrl: artwork?.thumbnailImage ?? artwork?.image ?? artwork?.imageUrl ?? '',
    }),
    [artwork],
  );

  useEffect(() => {
    setFormData(createInitialFormState(artwork));
    setError('');
    setIsSaving(false);
  }, [artwork]);

  if (!artwork) {
    return null;
  }

  const handleFieldChange = (field, value) => {
    setFormData((current) => ({
      ...current,
      [field]: value,
    }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    const validationError = getValidationError(formData);
    if (validationError) {
      setError(validationError);
      return;
    }

    setIsSaving(true);
    setError('');

    let shouldClose = false;

    try {
      const updates = buildUpdatePayload(formData);
      await updateOpenCallArtwork(eventId, artwork.id, updates);
      onArtworkUpdated?.(artwork.id, updates);
      notify?.('작품 정보가 수정되었습니다.', 'success');
      shouldClose = true;
    } catch (saveError) {
      if (saveError?.code === 'permission-denied') {
        setError('Firestore 권한 문제로 작품 정보를 수정하지 못했습니다. 관리자 Google 계정과 Firestore Rules를 확인해주세요.');
        notify?.('Firestore 권한 문제로 작품 정보를 수정하지 못했습니다. 관리자 Google 계정과 Firestore Rules를 확인해주세요.', 'warning');
      } else if (saveError instanceof Error && saveError.message) {
        setError(saveError.message);
        notify?.(saveError.message, 'warning');
      } else {
        setError('작품 정보 수정 중 문제가 발생했습니다.');
        notify?.('작품 정보 수정 중 문제가 발생했습니다.', 'warning');
      }
    } finally {
      setIsSaving(false);
    }

    if (shouldClose) {
      onClose();
    }
  };

  return (
    <ModalShell title="작품 정보 수정" subtitle="작품 데이터" onClose={onClose} maxWidth={1080} className="modal-panel--artwork-edit">
      <form className="artwork-edit-modal" onSubmit={handleSubmit}>
        <div className="artwork-edit-modal__intro">
          <p className="artwork-edit-modal__copy">
            이미지 변경은 작품/이미지 업로드 탭의 기존 작품 이미지 교체 기능을 사용하세요.
          </p>
          <p className="artwork-edit-modal__note">
            공개 여부를 끄면 관리자에는 남아 있지만 공개 프리뷰에는 보이지 않습니다.
          </p>
        </div>

        <div className="admin-form-grid">
          <label className="admin-form-field">
            <span className="submission-field__label">작가명 *</span>
            <input
              className="admin-form-field__input"
              type="text"
              value={formData.artist}
              onChange={(event) => handleFieldChange('artist', event.target.value)}
            />
          </label>

          <label className="admin-form-field">
            <span className="submission-field__label">영문 작가명</span>
            <input
              className="admin-form-field__input"
              type="text"
              value={formData.artistEn}
              onChange={(event) => handleFieldChange('artistEn', event.target.value)}
            />
          </label>

          <label className="admin-form-field">
            <span className="submission-field__label">작품명 *</span>
            <input
              className="admin-form-field__input"
              type="text"
              value={formData.title}
              onChange={(event) => handleFieldChange('title', event.target.value)}
            />
          </label>

          <label className="admin-form-field">
            <span className="submission-field__label">영문 작품명</span>
            <input
              className="admin-form-field__input"
              type="text"
              value={formData.titleEn}
              onChange={(event) => handleFieldChange('titleEn', event.target.value)}
            />
          </label>

          <label className="admin-form-field">
            <span className="submission-field__label">재료 *</span>
            <input
              className="admin-form-field__input"
              type="text"
              value={formData.material}
              onChange={(event) => handleFieldChange('material', event.target.value)}
            />
          </label>

          <label className="admin-form-field">
            <span className="submission-field__label">크기 *</span>
            <input
              className="admin-form-field__input"
              type="text"
              value={formData.size}
              onChange={(event) => handleFieldChange('size', event.target.value)}
            />
          </label>

          <label className="admin-form-field">
            <span className="submission-field__label">제작연도 *</span>
            <input
              className="admin-form-field__input"
              type="text"
              value={formData.year}
              onChange={(event) => handleFieldChange('year', event.target.value)}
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
            <span className="submission-field__label">작품 소개 *</span>
            <textarea
              className="admin-form-field__textarea"
              rows={5}
              value={formData.desc}
              onChange={(event) => handleFieldChange('desc', event.target.value)}
            />
          </label>

          <label className="admin-form-field">
            <span className="submission-field__label">인스타그램</span>
            <input
              className="admin-form-field__input"
              type="text"
              value={formData.instagram}
              onChange={(event) => handleFieldChange('instagram', event.target.value)}
            />
          </label>

          <label className="admin-form-field">
            <span className="submission-field__label">웹사이트</span>
            <input
              className="admin-form-field__input"
              type="url"
              value={formData.website}
              onChange={(event) => handleFieldChange('website', event.target.value)}
            />
          </label>

          <label className="admin-form-field">
            <span className="submission-field__label">포트폴리오 URL</span>
            <input
              className="admin-form-field__input"
              type="url"
              value={formData.portfolioUrl}
              onChange={(event) => handleFieldChange('portfolioUrl', event.target.value)}
            />
          </label>

          <label className="admin-form-field admin-form-field--switch">
            <span>
              <span className="submission-field__label">공개 페이지에 노출</span>
              <span className="admin-form-field__hint">
                비공개로 변경하면 관리자에는 남아 있지만 공개 프리뷰에는 보이지 않습니다.
              </span>
            </span>
            <input
              type="checkbox"
              checked={formData.isVisible}
              onChange={(event) => handleFieldChange('isVisible', event.target.checked)}
            />
          </label>
        </div>

        <div className="artwork-edit-modal__image-summary">
          <p className="submission-field__label">이미지 정보</p>
          <p className="artwork-edit-modal__hint">
            이미지 변경은 별도 업로드 탭에서 처리합니다. 현재 대표/썸네일 URL은 읽기 전용으로 참고만 해주세요.
          </p>
          <div className="artwork-edit-modal__image-grid">
            <div>
              <span>대표 이미지</span>
              <code>{imageSummary.imageUrl || '미지정'}</code>
            </div>
            <div>
              <span>썸네일 이미지</span>
              <code>{imageSummary.thumbnailUrl || '미지정'}</code>
            </div>
          </div>
        </div>

        {error ? <p className="artwork-edit-modal__error">{error}</p> : null}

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
