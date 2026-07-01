import { useEffect, useMemo, useState } from 'react';
import ImgBbUploadPanel from '../../components/open-call/admin/ImgBbUploadPanel';
import { createOpenCallEvent } from '../../utils/openCallFirestore';
import {
  buildOpenCallEventId,
  getNextOpenCallOrder,
  getOpenCallAdminPath,
  getOpenCallViewerPath,
  getDefaultOpenCall,
  normalizeOpenCallSlug,
  sortOpenCallEvents,
  isReservedPathSegment,
} from '../../config/openCallEvents';

const adminTabs = [
  { key: 'list', label: '오픈콜 프리뷰 목록' },
  { key: 'create', label: '새 오픈콜 만들기' },
  { key: 'upload', label: '파일 업로드' },
];

const listFilters = [
  { key: 'active', label: '운영 중' },
  { key: 'archived', label: '아카이브' },
  { key: 'all', label: '전체' },
];

function createInitialEventForm(nextOrder = 1) {
  return {
    slug: '',
    label: '',
    title: '',
    titleEn: '',
    description: '',
    order: `${nextOrder}`,
    isPublished: true,
  };
}

function formatOpenCallDateTime(value) {
  if (!value) {
    return '미정';
  }

  const rawDate =
    typeof value?.toDate === 'function'
      ? value.toDate()
      : value instanceof Date
        ? value
        : typeof value === 'string' || typeof value === 'number'
          ? new Date(value)
          : null;

  if (!(rawDate instanceof Date) || Number.isNaN(rawDate.getTime())) {
    return '미정';
  }

  const year = rawDate.getFullYear();
  const month = String(rawDate.getMonth() + 1).padStart(2, '0');
  const day = String(rawDate.getDate()).padStart(2, '0');
  const hour = String(rawDate.getHours()).padStart(2, '0');
  const minute = String(rawDate.getMinutes()).padStart(2, '0');

  return `${year}.${month}.${day} ${hour}:${minute}`;
}

function getEventStatusLabel(openCall) {
  if (openCall?.isArchived) {
    return '아카이브';
  }

  return openCall?.isPublished !== false ? '공개' : '비공개';
}

function getEventStatusClass(openCall) {
  if (openCall?.isArchived) {
    return 'is-archived';
  }

  return openCall?.isPublished !== false ? 'is-published' : 'is-draft';
}

function getEmptyListMessage(filterKey) {
  if (filterKey === 'active') {
    return {
      title: '운영 중인 오픈콜이 없습니다.',
      copy: '새 오픈콜 만들기 탭에서 첫 오픈콜을 생성해주세요.',
    };
  }

  if (filterKey === 'archived') {
    return {
      title: '아카이브된 오픈콜이 없습니다.',
      copy: '',
    };
  }

  return {
    title: '생성된 오픈콜이 없습니다.',
    copy: '',
  };
}

export default function OpenCallAdminHome({
  openCalls,
  onNavigate,
  onEventCreated,
  onEditOpenCall,
  onArchiveOpenCall,
  onRestoreOpenCall,
  notify,
}) {
  const [activeTab, setActiveTab] = useState('list');
  const [listFilter, setListFilter] = useState('active');
  const [selectedSlug, setSelectedSlug] = useState('');
  const [formData, setFormData] = useState(() => createInitialEventForm(getNextOpenCallOrder(openCalls)));
  const [error, setError] = useState('');
  const [isCreating, setIsCreating] = useState(false);

  const sortedOpenCalls = useMemo(() => sortOpenCallEvents(openCalls), [openCalls]);
  const operatingOpenCalls = useMemo(
    () => sortedOpenCalls.filter((openCall) => openCall.isArchived !== true),
    [sortedOpenCalls],
  );
  const archivedOpenCalls = useMemo(
    () => sortedOpenCalls.filter((openCall) => openCall.isArchived === true),
    [sortedOpenCalls],
  );
  const visibleOpenCalls = useMemo(() => {
    if (listFilter === 'archived') {
      return archivedOpenCalls;
    }

    if (listFilter === 'all') {
      return sortedOpenCalls;
    }

    return operatingOpenCalls;
  }, [archivedOpenCalls, listFilter, operatingOpenCalls, sortedOpenCalls]);
  const nextOrder = useMemo(() => getNextOpenCallOrder(sortedOpenCalls), [sortedOpenCalls]);
  const defaultOpenCall = useMemo(
    () => operatingOpenCalls[0] ?? sortedOpenCalls[0] ?? null,
    [operatingOpenCalls, sortedOpenCalls],
  );
  const selectedOpenCall = useMemo(
    () => sortedOpenCalls.find((openCall) => openCall.slug === selectedSlug) ?? defaultOpenCall,
    [defaultOpenCall, selectedSlug, sortedOpenCalls],
  );
  const selectedOpenCallLabel = selectedOpenCall ? `${selectedOpenCall.slug} - ${selectedOpenCall.title}` : '선택된 오픈콜 없음';

  useEffect(() => {
    if (selectedSlug && !sortedOpenCalls.some((openCall) => openCall.slug === selectedSlug)) {
      setSelectedSlug(defaultOpenCall?.slug ?? '');
    }
  }, [defaultOpenCall?.slug, selectedSlug, sortedOpenCalls]);

  useEffect(() => {
    if (!selectedSlug && selectedOpenCall) {
      setSelectedSlug(selectedOpenCall.slug);
    }
  }, [selectedOpenCall, selectedSlug]);

  useEffect(() => {
    if (activeTab !== 'create') {
      return;
    }

    setFormData((current) => {
      const isDirty = Boolean(current.slug || current.label || current.title || current.titleEn || current.description);

      if (isDirty) {
        return current;
      }

      return createInitialEventForm(nextOrder);
    });
  }, [activeTab, nextOrder]);

  const handleFieldChange = (field, value) => {
    setFormData((current) => ({
      ...current,
      [field]: value,
    }));
  };

  const handleCreateOpenCall = async () => {
    if (isCreating) {
      return;
    }

    const slug = normalizeOpenCallSlug(formData.slug);
    if (!slug) {
      setError('slug는 영문 소문자, 숫자, 하이픈만 사용할 수 있습니다.');
      return;
    }

    if (isReservedPathSegment(slug)) {
      setError('이 slug는 사용할 수 없습니다.');
      return;
    }

    if (!formData.label.trim()) {
      setError('label을 입력해주세요.');
      return;
    }

    if (!formData.title.trim()) {
      setError('title을 입력해주세요.');
      return;
    }

    const orderValue = Number(formData.order);
    if (!Number.isInteger(orderValue) || orderValue < 1) {
      setError('order는 1 이상의 정수여야 합니다.');
      return;
    }

    setIsCreating(true);
    setError('');

    try {
      const createdEvent = await createOpenCallEvent({
        slug,
        label: formData.label.trim(),
        title: formData.title.trim(),
        titleEn: formData.titleEn.trim(),
        description: formData.description.trim(),
        order: orderValue,
        isPublished: formData.isPublished,
      });

      onEventCreated?.(createdEvent);
      notify?.('오픈콜이 생성되었습니다.', 'success');
      setFormData(createInitialEventForm(orderValue + 1));
      setActiveTab('list');
      setListFilter('active');
    } catch (createError) {
      console.error('[UNFRAME] Open call creation failed.', createError);
      const nextErrorMessage =
        createError?.code === 'permission-denied'
          ? 'Firestore 권한 문제로 오픈콜을 생성하지 못했습니다. 관리자 Google 계정과 Firestore Rules를 확인해주세요.'
          : createError instanceof Error
            ? createError.message
            : '오픈콜 생성 중 문제가 발생했습니다.';
      setError(nextErrorMessage);
      notify?.(nextErrorMessage, 'warning');
    } finally {
      setIsCreating(false);
    }
  };

  const handleCreateTabReset = () => {
    setFormData(createInitialEventForm(nextOrder));
    setError('');
  };

  const handleArchiveAction = async (openCall) => {
    if (!openCall) {
      return;
    }

    if (openCall.isArchived) {
      if (!window.confirm('이 오픈콜을 다시 운영 목록으로 복구하시겠습니까?')) {
        return;
      }

      try {
        await onRestoreOpenCall?.(openCall.eventId);
        notify?.('오픈콜이 복구되었습니다.', 'success');
      } catch (archiveError) {
        console.error('[UNFRAME] Open call restore failed.', archiveError);
        if (archiveError?.code === 'permission-denied') {
          notify?.('Firestore 권한 문제로 오픈콜 상태를 변경하지 못했습니다. 관리자 Google 계정과 Firestore Rules를 확인해주세요.', 'warning');
        } else {
          notify?.('오픈콜 상태 변경 중 문제가 발생했습니다.', 'warning');
        }
      }
      return;
    }

    if (!window.confirm('이 오픈콜을 아카이브하시겠습니까?\n작품과 관람자 반응은 삭제되지 않으며, 관리자 기본 목록에서만 숨겨집니다.')) {
      return;
    }

    try {
      await onArchiveOpenCall?.(openCall.eventId);
      notify?.('오픈콜이 아카이브되었습니다.', 'success');
    } catch (archiveError) {
      console.error('[UNFRAME] Open call archive failed.', archiveError);
      if (archiveError?.code === 'permission-denied') {
        notify?.('Firestore 권한 문제로 오픈콜 상태를 변경하지 못했습니다. 관리자 Google 계정과 Firestore Rules를 확인해주세요.', 'warning');
      } else {
        notify?.('오픈콜 상태 변경 중 문제가 발생했습니다.', 'warning');
      }
    }
  };

  return (
    <div className="page-shell">
      <section className="admin-home-hero">
        <div>
          <p className="hero-panel__eyebrow english-serif">UNFRAME Admin</p>
          <h1 className="hero-panel__title serif-title">오픈콜 프리뷰 관리</h1>
          <p className="hero-panel__lede">오픈콜 목록, 생성 준비, 파일 업로드 진입점을 하나의 허브로 모았습니다.</p>
        </div>
      </section>

      <nav className="admin-tabbar" aria-label="관리자 홈 탭">
        {adminTabs.map((tab) => (
          <button
            key={tab.key}
            type="button"
            className={`admin-tabbar__item ${activeTab === tab.key ? 'is-active' : ''}`}
            onClick={() => {
              setActiveTab(tab.key);
              if (tab.key === 'create') {
                handleCreateTabReset();
              }
            }}
          >
            {tab.label}
          </button>
        ))}
      </nav>

      {activeTab === 'list' ? (
        <section className="content-section">
          <div className="section-heading">
            <div>
              <p className="section-kicker">오픈콜 프리뷰 목록</p>
              <h2 className="section-title">현재 등록된 오픈콜</h2>
            </div>
          </div>

          <div className="admin-filterbar" role="tablist" aria-label="오픈콜 상태 필터">
            {listFilters.map((filter) => (
              <button
                key={filter.key}
                type="button"
                className={`admin-filterbar__item ${listFilter === filter.key ? 'is-active' : ''}`}
                onClick={() => setListFilter(filter.key)}
              >
                {filter.label}
              </button>
            ))}
          </div>

          {visibleOpenCalls.length === 0 ? (
            <div className="empty-state">
              <p className="empty-state__title">{getEmptyListMessage(listFilter).title}</p>
              {getEmptyListMessage(listFilter).copy ? <p className="empty-state__copy">{getEmptyListMessage(listFilter).copy}</p> : null}
            </div>
          ) : (
            <div className="admin-event-grid">
              {visibleOpenCalls.map((openCall) => (
                <article className="admin-event-card" key={openCall.eventId}>
                  <div className="admin-event-card__head">
                    <p className="section-kicker">{openCall.label}</p>
                    <span className={`admin-event-card__status ${getEventStatusClass(openCall)}`}>{getEventStatusLabel(openCall)}</span>
                  </div>
                  <h3 className="admin-event-card__title">{[openCall.title, openCall.titleEn].filter(Boolean).join(' / ')}</h3>
                  <p className="admin-event-card__meta">slug / {openCall.slug}</p>
                  <p className="admin-event-card__meta">eventId / {openCall.eventId}</p>
                  <p className="admin-event-card__meta">order / {openCall.order}</p>
                  <p className="admin-event-card__meta">createdAt / {formatOpenCallDateTime(openCall.createdAt)}</p>
                  <p className="admin-event-card__meta">updatedAt / {formatOpenCallDateTime(openCall.updatedAt)}</p>
                  <p className="admin-event-card__meta">archivedAt / {formatOpenCallDateTime(openCall.archivedAt)}</p>
                  <div className="admin-event-card__actions">
                    <button type="button" className="secondary-button" onClick={() => onEditOpenCall?.(openCall)}>
                      정보 수정
                    </button>
                    <button type="button" className="secondary-button" onClick={() => onNavigate(getOpenCallAdminPath(openCall.slug))}>
                      관리하기
                    </button>
                    <button type="button" className="primary-button" onClick={() => onNavigate(getOpenCallViewerPath(openCall.slug))}>
                      공개 페이지 열기
                    </button>
                    <button type="button" className="secondary-button" onClick={() => handleArchiveAction(openCall)} disabled={!onArchiveOpenCall || !onRestoreOpenCall}>
                      {openCall.isArchived ? '복구' : '아카이브'}
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      ) : null}

      {activeTab === 'create' ? (
        <section className="content-section">
          <div className="section-heading">
            <div>
              <p className="section-kicker">새 오픈콜 만들기</p>
              <h2 className="section-title">Firestore event 생성</h2>
              <p className="section-description">slug와 기본 메타데이터를 입력하면 openCallEvents 문서가 생성됩니다.</p>
            </div>
          </div>

          <div className="admin-form-grid">
            <label className="admin-form-field">
              <span className="submission-field__label">slug</span>
              <input
                className="admin-form-field__input"
                type="text"
                value={formData.slug}
                onChange={(event) => handleFieldChange('slug', event.target.value)}
                placeholder="afterimage"
              />
            </label>

            <label className="admin-form-field">
              <span className="submission-field__label">label</span>
              <input
                className="admin-form-field__input"
                type="text"
                value={formData.label}
                onChange={(event) => handleFieldChange('label', event.target.value)}
                placeholder="UNFRAME OPEN CALL 02"
              />
            </label>

            <label className="admin-form-field">
              <span className="submission-field__label">title</span>
              <input
                className="admin-form-field__input"
                type="text"
                value={formData.title}
                onChange={(event) => handleFieldChange('title', event.target.value)}
                placeholder="새 오픈콜 제목"
              />
            </label>

            <label className="admin-form-field">
              <span className="submission-field__label">titleEn</span>
              <input
                className="admin-form-field__input"
                type="text"
                value={formData.titleEn}
                onChange={(event) => handleFieldChange('titleEn', event.target.value)}
                placeholder="English Title"
              />
            </label>

            <label className="admin-form-field admin-form-field--full">
              <span className="submission-field__label">description</span>
              <textarea
                className="submission-field__textarea admin-form-field__textarea"
                rows={4}
                value={formData.description}
                onChange={(event) => handleFieldChange('description', event.target.value)}
                placeholder="오픈콜 설명"
              />
            </label>

            <label className="admin-form-field">
              <span className="submission-field__label">order</span>
              <input
                className="admin-form-field__input"
                type="number"
                min="1"
                step="1"
                value={formData.order}
                onChange={(event) => handleFieldChange('order', event.target.value)}
              />
              <span className="admin-form-field__hint">현재 등록된 오픈콜 기준으로 자동 제안됩니다. 필요 시 직접 수정할 수 있습니다.</span>
            </label>

            <label className="admin-form-field admin-form-field--switch">
              <span className="submission-field__label">isPublished</span>
              <input
                type="checkbox"
                checked={formData.isPublished}
                onChange={(event) => handleFieldChange('isPublished', event.target.checked)}
              />
            </label>
          </div>

          {error ? <p className="admin-form-note">{error}</p> : null}

          <div className="admin-form-actions">
            <button type="button" className="primary-button" onClick={handleCreateOpenCall} disabled={isCreating}>
              {isCreating ? '생성 중...' : '오픈콜 생성'}
            </button>
            <p className="admin-form-note">
              생성되면 eventId는 <code>{buildOpenCallEventId(normalizeOpenCallSlug(formData.slug)) || 'slug-year'}</code> 형태로 저장됩니다.
            </p>
          </div>
        </section>
      ) : null}

      {activeTab === 'upload' ? (
        <section className="content-section">
          <div className="section-heading">
            <div>
              <p className="section-kicker">파일 업로드</p>
              <h2 className="section-title">오픈콜 선택 후 업로드</h2>
              <p className="section-description">오픈콜을 선택한 뒤 해당 컨텍스트의 이미지 업로드 패널을 사용하세요.</p>
            </div>
          </div>

          <div className="admin-upload-selector">
            <label className="admin-form-field">
              <span className="submission-field__label">오픈콜 선택</span>
              <select
                className="admin-form-field__input"
                value={selectedOpenCall?.slug ?? ''}
                onChange={(event) => setSelectedSlug(event.target.value)}
              >
                {sortedOpenCalls.map((openCall) => (
                  <option key={openCall.eventId} value={openCall.slug}>
                    {openCall.slug} - {openCall.title}
                  </option>
                ))}
              </select>
            </label>
            <p className="admin-form-note">현재 선택: {selectedOpenCallLabel}</p>
          </div>

          {selectedOpenCall ? (
            <ImgBbUploadPanel
              eventId={selectedOpenCall.eventId}
              openCallSlug={selectedOpenCall.slug}
              openCall={selectedOpenCall}
              artworks={[]}
              notify={notify}
            />
          ) : null}
        </section>
      ) : null}
    </div>
  );
}
