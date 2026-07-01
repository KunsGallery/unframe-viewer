import { useEffect, useMemo, useState } from 'react';
import { createOpenCallArtwork, getNextArtworkOrder, updateOpenCallArtwork } from '../../../utils/openCallFirestore';
import { uploadImageToImgbb } from '../../../utils/imgbbUpload';

function createInitialArtworkForm(nextOrder = 1) {
  return {
    artist: '',
    artistEn: '',
    title: '',
    titleEn: '',
    material: '',
    size: '',
    year: '',
    desc: '',
    order: `${nextOrder}`,
    isVisible: true,
    instagram: '',
    website: '',
    portfolioUrl: '',
  };
}

function getArtworkLabel(artwork, fallbackIndex = 0) {
  const order = artwork.order ?? fallbackIndex + 1;
  const artist = artwork.artist ?? artwork.artistName ?? '작가명 없음';
  const title = artwork.title ?? artwork.artworkTitle ?? '작품명 없음';

  return `${order}. ${artist} - ${title}`;
}

function getArtworkPreviewUrl(artwork) {
  return artwork.thumbnailImage || artwork.image || artwork.imageUrl || '';
}

function buildArtworkPayload(formState, latestResult) {
  return {
    artist: formState.artist.trim(),
    artistEn: formState.artistEn.trim(),
    title: formState.title.trim(),
    titleEn: formState.titleEn.trim(),
    material: formState.material.trim(),
    size: formState.size.trim(),
    year: formState.year.trim(),
    desc: formState.desc.trim(),
    order: formState.order,
    isVisible: formState.isVisible,
    instagram: formState.instagram.trim(),
    website: formState.website.trim(),
    portfolioUrl: formState.portfolioUrl.trim(),
    image: latestResult.imageUrl,
    thumbnailImage: latestResult.thumbnailUrl,
  };
}

function getCreateValidationError(formState, latestResult) {
  if (!latestResult?.imageUrl) {
    return '이미지를 먼저 업로드해주세요.';
  }

  if (!formState.artist.trim()) {
    return '작가명을 입력해주세요.';
  }

  if (!formState.title.trim()) {
    return '작품명을 입력해주세요.';
  }

  if (!formState.material.trim()) {
    return '재료를 입력해주세요.';
  }

  if (!formState.size.trim()) {
    return '크기를 입력해주세요.';
  }

  if (!formState.year.trim()) {
    return '제작연도를 입력해주세요.';
  }

  if (!formState.desc.trim()) {
    return '작품 소개를 입력해주세요.';
  }

  const orderValue = Number(formState.order);
  if (!Number.isFinite(orderValue) || !Number.isInteger(orderValue) || orderValue < 1) {
    return '노출 순서는 1 이상의 숫자여야 합니다.';
  }

  return '';
}

export default function ImgBbUploadPanel({
  eventId,
  openCallSlug,
  artworks = [],
  onArtworkCreated,
  onArtworkUpdated,
  openCall,
  notify,
}) {
  const [mode, setMode] = useState('create');
  const [selectedArtworkId, setSelectedArtworkId] = useState('');
  const [formData, setFormData] = useState(() => createInitialArtworkForm(getNextArtworkOrder(artworks)));
  const [selectedFile, setSelectedFile] = useState(null);
  const [fileInputKey, setFileInputKey] = useState(0);
  const [uploadName, setUploadName] = useState('');
  const [previewUrl, setPreviewUrl] = useState('');
  const [isUploading, setIsUploading] = useState(false);
  const [isApplying, setIsApplying] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');

  const apiKey = import.meta.env.VITE_IMGBB_API_KEY ?? '';
  const isImgbbConfigured = Boolean(apiKey.trim());
  const nextArtworkOrder = useMemo(() => getNextArtworkOrder(artworks), [artworks]);

  useEffect(() => {
    if (!selectedFile) {
      setPreviewUrl('');
      return undefined;
    }

    const objectUrl = URL.createObjectURL(selectedFile);
    setPreviewUrl(objectUrl);

    return () => URL.revokeObjectURL(objectUrl);
  }, [selectedFile]);

  useEffect(() => {
    if (!selectedArtworkId) {
      return;
    }

    if (!artworks.some((artwork) => artwork.id === selectedArtworkId)) {
      setSelectedArtworkId('');
    }
  }, [artworks, selectedArtworkId]);

  useEffect(() => {
    setMode('create');
    setSelectedArtworkId('');
    setFormData(createInitialArtworkForm(nextArtworkOrder));
    setSelectedFile(null);
    setFileInputKey((current) => current + 1);
    setUploadName('');
    setPreviewUrl('');
    setIsUploading(false);
    setIsApplying(false);
    setResult(null);
    setError('');
  }, [eventId, nextArtworkOrder, openCallSlug]);

  const openCallLabel = useMemo(() => {
    if (openCall?.slug) {
      return `${openCall.slug} - ${openCall.title}`;
    }

    if (openCallSlug) {
      return openCallSlug;
    }

    if (eventId) {
      return eventId;
    }

    return '선택된 오픈콜 없음';
  }, [eventId, openCall, openCallSlug]);

  const sortedArtworks = useMemo(
    () =>
      [...artworks]
        .sort((left, right) => (left.order ?? 0) - (right.order ?? 0))
        .map((artwork, index) => ({
          ...artwork,
          previewUrl: getArtworkPreviewUrl(artwork),
          label: getArtworkLabel(artwork, index),
        })),
    [artworks],
  );

  const selectedArtwork = useMemo(
    () => sortedArtworks.find((artwork) => artwork.id === selectedArtworkId) ?? null,
    [selectedArtworkId, sortedArtworks],
  );

  const latestResult = useMemo(() => {
    if (!result) {
      return null;
    }

    return {
      ...result,
      imageUrl: result.displayUrl || result.url || '',
      thumbnailUrl: result.thumbUrl || result.mediumUrl || result.displayUrl || result.url || '',
    };
  }, [result]);

  const isCreateMode = mode === 'create';
  const isUpdateMode = mode === 'update';
  const canUpload = Boolean(selectedFile) && isImgbbConfigured && !isUploading;
  const createValidationError = getCreateValidationError(formData, latestResult);
  const canCreateArtwork = isCreateMode && Boolean(eventId) && !createValidationError && !isApplying;
  const canUpdateArtwork = isUpdateMode && Boolean(eventId) && Boolean(selectedArtwork) && Boolean(latestResult?.imageUrl) && !isApplying;

  const handleModeChange = (nextMode) => {
    setMode(nextMode);
    setError('');
    setResult(null);
    setSelectedFile(null);
    setFileInputKey((current) => current + 1);
    setUploadName('');
    setPreviewUrl('');
    setSelectedArtworkId('');

    if (nextMode === 'create') {
      setFormData(createInitialArtworkForm(nextArtworkOrder));
    }
  };

  const handleFieldChange = (field, value) => {
    setFormData((current) => ({
      ...current,
      [field]: value,
    }));
  };

  const handleFileChange = (event) => {
    const nextFile = event.target.files?.[0] ?? null;
    setSelectedFile(nextFile);
    setResult(null);
    setError('');
  };

  const handleUpload = async () => {
    if (!isImgbbConfigured) {
      setError('ImgBB API key가 설정되지 않아 이미지 업로드를 사용할 수 없습니다.');
      return;
    }

    if (!selectedFile) {
      setError('먼저 이미지를 선택해주세요.');
      return;
    }

    setIsUploading(true);
    setError('');

    try {
      const uploaded = await uploadImageToImgbb(selectedFile, {
        name: uploadName.trim() || selectedFile.name,
        apiKey,
      });

      setResult(uploaded);
      notify?.('이미지 업로드가 완료되었습니다.', 'success');
    } catch (uploadError) {
      setError(uploadError instanceof Error ? uploadError.message : 'imgbb 업로드에 실패했습니다.');
      notify?.('이미지 업로드에 실패했습니다.', 'error');
    } finally {
      setIsUploading(false);
    }
  };

  const handleCreateArtwork = async () => {
    if (!eventId) {
      setError('작품을 등록할 오픈콜 정보가 없습니다.');
      return;
    }

    const validationError = getCreateValidationError(formData, latestResult);
    if (validationError) {
      setError(validationError);
      return;
    }

    setIsApplying(true);
    setError('');

    try {
      const createdArtwork = await createOpenCallArtwork(eventId, buildArtworkPayload(formData, latestResult));

      onArtworkCreated?.(createdArtwork);
      notify?.('작품이 등록되었습니다. 다음 작품의 노출 순서가 자동으로 준비되었습니다.', 'success');

      setFormData(createInitialArtworkForm((Number(createdArtwork.order) || nextArtworkOrder) + 1));
      setSelectedFile(null);
      setFileInputKey((current) => current + 1);
      setUploadName('');
      setPreviewUrl('');
      setResult(null);
      setError('');
    } catch (createError) {
      console.error('[UNFRAME] Artwork creation failed.', createError);
      const nextErrorMessage =
        createError?.code === 'permission-denied'
          ? 'Firestore 권한 문제로 작품을 저장하지 못했습니다. 관리자 Google 계정과 Firestore Rules를 확인해주세요.'
          : createError instanceof Error
            ? createError.message
            : '작품 등록 중 문제가 발생했습니다.';
      setError(nextErrorMessage);
      notify?.('작품 등록 중 문제가 발생했습니다.', 'error');
    } finally {
      setIsApplying(false);
    }
  };

  const handleApplyArtwork = async () => {
    if (!selectedArtwork) {
      setError('먼저 교체할 작품을 선택해주세요.');
      return;
    }

    if (!latestResult?.imageUrl) {
      setError('이미지를 먼저 업로드해주세요.');
      return;
    }

    if (!eventId) {
      setError('작품을 업데이트할 오픈콜 정보가 없습니다.');
      return;
    }

    setIsApplying(true);
    setError('');

    try {
      await updateOpenCallArtwork(eventId, selectedArtwork.id, {
        image: latestResult.imageUrl,
        thumbnailImage: latestResult.thumbnailUrl,
      });

      onArtworkUpdated?.(selectedArtwork.id, {
        image: latestResult.imageUrl,
        thumbnailImage: latestResult.thumbnailUrl,
      });

      notify?.('작품 이미지가 업데이트되었습니다.', 'success');
      setSelectedFile(null);
      setFileInputKey((current) => current + 1);
      setUploadName('');
      setPreviewUrl('');
      setResult(null);
    } catch (applyError) {
      console.error('[UNFRAME] Artwork image update failed.', applyError);
      const nextErrorMessage =
        applyError?.code === 'permission-denied'
          ? 'Firestore 권한 문제로 작품을 저장하지 못했습니다. 관리자 Google 계정과 Firestore Rules를 확인해주세요.'
          : applyError instanceof Error
            ? applyError.message
            : '작품 이미지 업데이트 중 문제가 발생했습니다.';
      setError(nextErrorMessage);
      notify?.('작품 이미지 업데이트 중 문제가 발생했습니다.', 'error');
    } finally {
      setIsApplying(false);
    }
  };

  const copyToClipboard = async (text) => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      setError('클립보드 복사에 실패했습니다.');
    }
  };

  return (
    <section className="content-section admin-upload-panel">
      <div className="section-heading">
        <div>
          <p className="section-kicker">작품 등록</p>
          <h2 className="section-title">작품/이미지 업로드</h2>
          <p className="section-description">
            새 작품을 등록하거나, 기존 작품의 대표 이미지만 교체할 수 있습니다.
          </p>
        </div>
      </div>

      <div className="admin-upload-panel__summary">
        <p className="admin-upload-panel__label">현재 오픈콜</p>
        <strong className="admin-upload-panel__value">{openCallLabel}</strong>
      </div>

      <div className="admin-upload-panel__mode-switch" role="tablist" aria-label="작품 등록 모드">
        <button
          type="button"
          className={`admin-upload-panel__mode-button ${isCreateMode ? 'is-active' : ''}`}
          onClick={() => handleModeChange('create')}
        >
          새 작품 등록
        </button>
        <button
          type="button"
          className={`admin-upload-panel__mode-button ${isUpdateMode ? 'is-active' : ''}`}
          onClick={() => handleModeChange('update')}
        >
          기존 작품 이미지 교체
        </button>
      </div>

      {isCreateMode ? (
        <div className="admin-upload-panel__form">
          <div className="admin-upload-panel__grid">
            <label className="admin-upload-panel__field">
              <span className="submission-field__label">작가명 *</span>
              <input
                className="admin-upload-panel__input"
                type="text"
                value={formData.artist}
                onChange={(event) => handleFieldChange('artist', event.target.value)}
                placeholder="작가명"
              />
            </label>

            <label className="admin-upload-panel__field">
              <span className="submission-field__label">영문 작가명</span>
              <input
                className="admin-upload-panel__input"
                type="text"
                value={formData.artistEn}
                onChange={(event) => handleFieldChange('artistEn', event.target.value)}
                placeholder="Artist Name"
              />
            </label>

            <label className="admin-upload-panel__field">
              <span className="submission-field__label">작품명 *</span>
              <input
                className="admin-upload-panel__input"
                type="text"
                value={formData.title}
                onChange={(event) => handleFieldChange('title', event.target.value)}
                placeholder="작품명"
              />
            </label>

            <label className="admin-upload-panel__field">
              <span className="submission-field__label">영문 작품명</span>
              <input
                className="admin-upload-panel__input"
                type="text"
                value={formData.titleEn}
                onChange={(event) => handleFieldChange('titleEn', event.target.value)}
                placeholder="Artwork Title"
              />
            </label>

            <label className="admin-upload-panel__field">
              <span className="submission-field__label">재료 *</span>
              <input
                className="admin-upload-panel__input"
                type="text"
                value={formData.material}
                onChange={(event) => handleFieldChange('material', event.target.value)}
                placeholder="캔버스에 유채"
              />
            </label>

            <label className="admin-upload-panel__field">
              <span className="submission-field__label">크기 *</span>
              <input
                className="admin-upload-panel__input"
                type="text"
                value={formData.size}
                onChange={(event) => handleFieldChange('size', event.target.value)}
                placeholder="112 x 162 cm"
              />
            </label>

            <label className="admin-upload-panel__field">
              <span className="submission-field__label">제작연도 *</span>
              <input
                className="admin-upload-panel__input"
                type="text"
                value={formData.year}
                onChange={(event) => handleFieldChange('year', event.target.value)}
                placeholder="2025"
              />
            </label>

            <label className="admin-upload-panel__field">
              <span className="submission-field__label">노출 순서 *</span>
              <input
                className="admin-upload-panel__input"
                type="number"
                min="1"
                step="1"
                value={formData.order}
                onChange={(event) => handleFieldChange('order', event.target.value)}
              />
              <span className="admin-form-field__hint">현재 등록된 작품 수를 기준으로 자동 입력됩니다. 필요 시 직접 수정할 수 있습니다.</span>
            </label>

            <label className="admin-upload-panel__field admin-upload-panel__field--full">
              <span className="submission-field__label">작품 소개 *</span>
              <textarea
                className="admin-upload-panel__textarea"
                rows={5}
                value={formData.desc}
                onChange={(event) => handleFieldChange('desc', event.target.value)}
                placeholder="작품 소개"
              />
            </label>

            <label className="admin-upload-panel__field">
              <span className="submission-field__label">인스타그램</span>
              <input
                className="admin-upload-panel__input"
                type="text"
                value={formData.instagram}
                onChange={(event) => handleFieldChange('instagram', event.target.value)}
                placeholder="https://instagram.com/..."
              />
            </label>

            <label className="admin-upload-panel__field">
              <span className="submission-field__label">웹사이트</span>
              <input
                className="admin-upload-panel__input"
                type="url"
                value={formData.website}
                onChange={(event) => handleFieldChange('website', event.target.value)}
                placeholder="https://..."
              />
            </label>

            <label className="admin-upload-panel__field">
              <span className="submission-field__label">포트폴리오 URL</span>
              <input
                className="admin-upload-panel__input"
                type="url"
                value={formData.portfolioUrl}
                onChange={(event) => handleFieldChange('portfolioUrl', event.target.value)}
                placeholder="https://..."
              />
            </label>

            <label className="admin-upload-panel__field admin-upload-panel__field--switch">
              <span className="submission-field__label">공개 여부 *</span>
              <input
                type="checkbox"
                checked={formData.isVisible}
                onChange={(event) => handleFieldChange('isVisible', event.target.checked)}
              />
            </label>
          </div>
        </div>
      ) : (
        <div className="admin-upload-panel__field">
          <span className="submission-field__label">기존 작품 선택</span>
          {sortedArtworks.length > 0 ? (
            <select
              className="admin-upload-panel__input"
              value={selectedArtworkId}
              onChange={(event) => setSelectedArtworkId(event.target.value)}
            >
              <option value="">작품을 선택해주세요.</option>
              {sortedArtworks.map((artwork) => (
                <option key={artwork.id} value={artwork.id}>
                  {artwork.label}
                </option>
              ))}
            </select>
          ) : (
            <div className="admin-upload-panel__empty">아직 등록된 작품이 없어 이미지 교체 대상을 선택할 수 없습니다.</div>
          )}
        </div>
      )}

      <div className="admin-upload-panel__grid">
        <label className="admin-upload-panel__field">
          <span className="submission-field__label">대표 이미지 파일 *</span>
          <input
            key={fileInputKey}
            className="admin-upload-panel__file"
            type="file"
            accept="image/*"
            onChange={handleFileChange}
          />
        </label>

        <label className="admin-upload-panel__field">
          <span className="submission-field__label">업로드 파일명</span>
          <input
            className="admin-upload-panel__input"
            type="text"
            value={uploadName}
            onChange={(event) => setUploadName(event.target.value)}
            placeholder="선택 사항"
          />
        </label>
      </div>

      <div className="admin-upload-panel__preview">
        {previewUrl ? <img src={previewUrl} alt="업로드 미리보기" /> : <p>파일을 선택하면 미리보기가 나타납니다.</p>}
      </div>

      {!isImgbbConfigured ? (
        <p className="admin-upload-panel__notice">
          ImgBB API key가 설정되지 않아 이미지 업로드를 사용할 수 없습니다.
        </p>
      ) : null}

      {error ? <p className="admin-upload-panel__error">{error}</p> : null}

      <div className="admin-upload-panel__actions">
        <button type="button" className="primary-button" onClick={handleUpload} disabled={!canUpload}>
          {isUploading ? '업로드 중...' : '이미지 업로드'}
        </button>

        {isCreateMode ? (
          <button type="button" className="secondary-button" onClick={handleCreateArtwork} disabled={!canCreateArtwork}>
            {isApplying ? '등록 중...' : '작품 등록하기'}
          </button>
        ) : (
          <button type="button" className="secondary-button" onClick={handleApplyArtwork} disabled={!canUpdateArtwork}>
            {isApplying ? '적용 중...' : '이미지 교체하기'}
          </button>
        )}
      </div>

      {latestResult ? (
        <div className="admin-upload-panel__result">
          <p className="admin-upload-panel__success">업로드 완료</p>
          <div className="admin-upload-panel__result-row">
            <span>대표 이미지 URL</span>
            <div>
              <code>{latestResult.imageUrl}</code>
              <button
                type="button"
                className="secondary-button"
                onClick={() => copyToClipboard(latestResult.imageUrl)}
                disabled={!latestResult.imageUrl}
              >
                대표 URL 복사
              </button>
            </div>
          </div>
          <div className="admin-upload-panel__result-row">
            <span>썸네일 URL</span>
            <div>
              <code>{latestResult.thumbnailUrl}</code>
              <button
                type="button"
                className="secondary-button"
                onClick={() => copyToClipboard(latestResult.thumbnailUrl)}
                disabled={!latestResult.thumbnailUrl}
              >
                썸네일 URL 복사
              </button>
            </div>
          </div>
          <div className="admin-upload-panel__result-row">
            <span>삭제 URL</span>
            <div>
              <code>{latestResult.deleteUrl}</code>
              <button
                type="button"
                className="secondary-button"
                onClick={() => copyToClipboard(latestResult.deleteUrl)}
                disabled={!latestResult.deleteUrl}
              >
                삭제 URL 복사
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </section>
  );
}
