import { useEffect, useMemo, useState } from 'react';
import AdminFeedbackList from '../../components/open-call/AdminFeedbackList';
import AdminResultsTable from '../../components/open-call/AdminResultsTable';
import AdminStatsCards from '../../components/open-call/AdminStatsCards';
import ArtworkEditModal from '../../components/open-call/admin/ArtworkEditModal';
import ResponseManagementPanel from '../../components/open-call/admin/ResponseManagementPanel';
import ImgBbUploadPanel from '../../components/open-call/admin/ImgBbUploadPanel';
import { getOpenCallAdminPath, getOpenCallViewerPath } from '../../config/openCallEvents';
import { downloadOpenCallAfterimageCsv } from '../../utils/openCallCsv';

const detailTabs = [
  { key: 'preview', label: '프리뷰 관리' },
  { key: 'artworks', label: '작품 데이터' },
  { key: 'register', label: '작품 등록' },
  { key: 'responses', label: '응답 관리' },
  { key: 'results', label: '결과 집계' },
];

export default function OpenCallAfterimageAdmin({
  openCall,
  eventId,
  openCallSlug,
  artworks,
  responses,
  submitted,
  dataError,
  firebaseConfigured,
  firebaseNotice,
  adminUserLabel,
  responsesLoading,
  onLogout,
  onClearLocalSubmission,
  onNavigate,
  onEditOpenCall,
  onArchiveOpenCall,
  onRestoreOpenCall,
  onResponseUpdated,
  onArtworkCreated,
  onArtworkUpdated,
  onArtworkDeleted,
  notify,
}) {
  const [activeTab, setActiveTab] = useState('results');
  const [deletingArtworkId, setDeletingArtworkId] = useState('');
  const [editingArtworkId, setEditingArtworkId] = useState('');
  const [isUpdatingOpenCallStatus, setIsUpdatingOpenCallStatus] = useState(false);

  const responseList = Array.isArray(responses) ? responses : [];
  const validResponses = useMemo(
    () => responseList.filter((response) => response.isInvalidated !== true),
    [responseList],
  );
  const linkedArtworkIds = useMemo(() => {
    const ids = new Set();

    responseList.forEach((response) => {
      if (response.q1ArtworkId) {
        ids.add(response.q1ArtworkId);
      }

      if (response.q2ArtworkId) {
        ids.add(response.q2ArtworkId);
      }

      if (response.q3ArtworkId) {
        ids.add(response.q3ArtworkId);
      }
    });

    return ids;
  }, [responseList]);

  const countsByArtworkId = validResponses.reduce((accumulator, response) => {
    if (response.q1ArtworkId) {
      accumulator[response.q1ArtworkId] = accumulator[response.q1ArtworkId] ?? { q1: 0, q2: 0, q3: 0 };
      accumulator[response.q1ArtworkId].q1 += 1;
    }

    if (response.q2ArtworkId) {
      accumulator[response.q2ArtworkId] = accumulator[response.q2ArtworkId] ?? { q1: 0, q2: 0, q3: 0 };
      accumulator[response.q2ArtworkId].q2 += 1;
    }

    if (response.q3ArtworkId) {
      accumulator[response.q3ArtworkId] = accumulator[response.q3ArtworkId] ?? { q1: 0, q2: 0, q3: 0 };
      accumulator[response.q3ArtworkId].q3 += 1;
    }

    return accumulator;
  }, {});

  const rows = [...artworks]
    .map((artwork) => {
      const counts = countsByArtworkId[artwork.id] ?? { q1: 0, q2: 0, q3: 0 };

      return {
        ...artwork,
        q1_votes: counts.q1,
        q2_votes: counts.q2,
        q3_votes: counts.q3,
        total: counts.q1 + counts.q2 + counts.q3,
      };
    })
    .sort((left, right) => {
      if (right.total !== left.total) {
        return right.total - left.total;
      }

      return right.q1_votes - left.q1_votes;
    })
    .map((row, index) => ({
      ...row,
      rank: index + 1,
    }));

  const totalParticipants = validResponses.length;
  const topArtwork = [...rows].sort((left, right) => right.q1_votes - left.q1_votes)[0] ?? null;
  const feedbacks = validResponses
    .filter((response) => Boolean(response.reason && response.reason.trim()))
    .map((response) => {
      const targetArtwork = artworks.find((artwork) => artwork.id === response.q1ArtworkId) ?? null;
      const createdAtLabel = response.createdAt
        ? new Date(response.createdAt).toLocaleString('ko-KR', {
            year: 'numeric',
            month: '2-digit',
            day: '2-digit',
            hour: '2-digit',
            minute: '2-digit',
          })
        : '';

      return {
        id: response.id,
        artistName: targetArtwork?.artist ?? targetArtwork?.artistName ?? '미지정 작품',
        artworkTitle: targetArtwork?.title ?? targetArtwork?.artworkTitle ?? '미지정 작품',
        categoryLabel: '① 가장 오래 남은 작품',
        content: response.reason.trim(),
        createdAt: response.createdAt ?? null,
        createdAtLabel,
        clientId: response.clientId ?? '',
      };
    });
  const feedbackRate = totalParticipants > 0 ? Math.min(100, Math.round((feedbacks.length / totalParticipants) * 100)) : 0;

  const handleCsvDownload = () => {
    downloadOpenCallAfterimageCsv({ rows, feedbacks, responses: validResponses, artworks, openCall, includeInvalidated: false });
    notify('유효 응답 CSV 다운로드를 시작했습니다.');
  };

  const handleFullCsvDownload = () => {
    downloadOpenCallAfterimageCsv({ rows, feedbacks, responses: responseList, artworks, openCall, includeInvalidated: true });
    notify('전체 CSV 다운로드를 시작했습니다.');
  };

  const handleClearLocalSubmission = () => {
    const confirmed = window.confirm('현재 브라우저의 제출 상태만 초기화할까요?');
    if (!confirmed) {
      return;
    }

    onClearLocalSubmission();
  };

  const previewLink = openCall ? getOpenCallViewerPath(openCall.slug) : '/afterimage';
  const adminLink = openCall ? getOpenCallAdminPath(openCall.slug) : '/admin';

  const artworkTableRows = useMemo(
    () =>
      [...artworks]
        .sort((left, right) => (left.order ?? 0) - (right.order ?? 0))
        .map((artwork) => ({
          ...artwork,
          visibility: artwork.isVisible !== false ? '공개' : '비공개',
          thumbnailImage: artwork.thumbnailImage ?? artwork.image ?? artwork.imageUrl ?? '',
          material: artwork.material ?? artwork.medium ?? '',
          size: artwork.size ?? '',
          year: artwork.year ?? '',
          imageStatus: artwork.thumbnailImage || artwork.image || artwork.imageUrl ? '이미지 있음' : '이미지 없음',
          hasLinkedResponses: linkedArtworkIds.has(artwork.id),
        })),
    [artworks, linkedArtworkIds],
  );

  const editingArtwork = useMemo(
    () => artworks.find((artwork) => artwork.id === editingArtworkId) ?? null,
    [artworks, editingArtworkId],
  );

  useEffect(() => {
    if (editingArtworkId && !editingArtwork) {
      setEditingArtworkId('');
    }
  }, [editingArtwork, editingArtworkId]);

  // TODO: If artwork deletion should also clean related responses, add a separate admin-only cleanup flow.
  const handleDeleteArtwork = async (artwork) => {
    if (!onArtworkDeleted || deletingArtworkId) {
      return;
    }

    const hasLinkedResponses = artwork.hasLinkedResponses;
    const confirmMessage = hasLinkedResponses
      ? `이 작품에는 이미 관람자 반응이 연결되어 있습니다.\n작품을 삭제하면 공개 페이지에서는 사라지지만, 기존 집계 데이터에는 작품 정보가 누락될 수 있습니다.\n\n그래도 삭제하시겠습니까?`
      : `이 작품을 삭제하시겠습니까?\n삭제 후 공개 페이지와 관리자 작품 목록에서 제거됩니다.`;

    if (!window.confirm(confirmMessage)) {
      return;
    }

    setDeletingArtworkId(artwork.id);

    try {
      await onArtworkDeleted(artwork.id);
      notify('작품이 삭제되었습니다.', 'success');
    } catch (error) {
      if (error?.code === 'permission-denied') {
        notify('Firestore 권한 문제로 작품을 삭제하지 못했습니다. 관리자 Google 계정과 Firestore Rules를 확인해주세요.', 'warning');
      } else {
        notify('작품 삭제 중 문제가 발생했습니다.', 'warning');
      }
    } finally {
      setDeletingArtworkId((current) => (current === artwork.id ? '' : current));
    }
  };

  const handleOpenEditArtwork = (artworkId) => {
    if (deletingArtworkId) {
      return;
    }

    setEditingArtworkId(artworkId);
  };

  const handleCloseEditArtwork = () => {
    setEditingArtworkId('');
  };

  const handleToggleOpenCallStatus = async () => {
    if (!openCall || isUpdatingOpenCallStatus) {
      return;
    }

    const currentEventId = eventId ?? openCall.eventId ?? openCall.id ?? '';
    if (!currentEventId) {
      notify('오픈콜 상태를 변경할 수 없습니다.', 'warning');
      return;
    }

    const isArchived = openCall.isArchived === true;
    const confirmed = window.confirm(
      isArchived
        ? '이 오픈콜을 다시 운영 목록으로 복구하시겠습니까?'
        : '이 오픈콜을 아카이브하시겠습니까?\n작품과 관람자 반응은 삭제되지 않으며, 관리자 기본 목록에서만 숨겨집니다.',
    );

    if (!confirmed) {
      return;
    }

    setIsUpdatingOpenCallStatus(true);

    try {
      if (isArchived) {
        if (!onRestoreOpenCall) {
          throw new Error('restore-handler-missing');
        }

        await onRestoreOpenCall(currentEventId);
        notify('오픈콜이 복구되었습니다.', 'success');
      } else {
        if (!onArchiveOpenCall) {
          throw new Error('archive-handler-missing');
        }

        await onArchiveOpenCall(currentEventId);
        notify('오픈콜이 아카이브되었습니다.', 'success');
      }
    } catch (error) {
      if (error?.code === 'permission-denied') {
        notify('Firestore 권한 문제로 오픈콜 상태를 변경하지 못했습니다. 관리자 Google 계정과 Firestore Rules를 확인해주세요.', 'warning');
      } else {
        notify('오픈콜 상태 변경 중 문제가 발생했습니다.', 'warning');
      }
    } finally {
      setIsUpdatingOpenCallStatus(false);
    }
  };

  return (
    <div className="page-shell">
      <section className="admin-hero">
        <div>
          <p className="hero-panel__eyebrow english-serif">{openCall?.label ?? 'UNFRAME OPEN CALL'}</p>
          <h1 className="hero-panel__title serif-title">{openCall ? `${openCall.title} 관리자` : '관리자 대시보드'}</h1>
          <p className="hero-panel__lede">{openCall?.description ?? 'Firestore responses 기반 관람자 반응 통합 관리'}</p>
          {openCall ? (
            <ul className="admin-preview-card__list">
              <li>공개 상태 {openCall.isPublished !== false ? '공개' : '비공개'}</li>
              <li>운영 상태 {openCall.isArchived ? '아카이브' : '운영 중'}</li>
            </ul>
          ) : null}
          {adminUserLabel ? <p className="admin-hero__user">관리자: {adminUserLabel}</p> : null}
        </div>

        <div className="admin-actions">
          {onLogout ? (
            <button type="button" className="secondary-button" onClick={onLogout}>
              로그아웃
            </button>
          ) : null}
          <button type="button" className="primary-button" onClick={handleCsvDownload} disabled={rows.length === 0}>
            CSV 다운로드
          </button>
          <button type="button" className="secondary-button" onClick={handleFullCsvDownload} disabled={responseList.length === 0}>
            전체 CSV 다운로드
          </button>
          <button type="button" className="secondary-button" onClick={handleClearLocalSubmission}>
            로컬 제출 상태 초기화
          </button>
        </div>
      </section>

      <section className="content-section">
        <div className="section-heading">
          <div>
            <p className="section-kicker">현재 event</p>
            <h2 className="section-title">관리 중인 오픈콜 정보</h2>
          </div>
        </div>

        {openCall?.isArchived ? (
          <div className="admin-status admin-status--warning">
            이 오픈콜은 아카이브 상태입니다. 공개 여부와 관계없이 관리자 기본 목록에서는 숨겨집니다.
          </div>
        ) : null}

        <div className="admin-preview-grid">
          <article className="admin-preview-card">
            <p className="section-kicker">{openCall?.label ?? 'UNFRAME OPEN CALL'}</p>
            <h3 className="admin-preview-card__title">
              {openCall ? [openCall.title, openCall.titleEn].filter(Boolean).join(' / ') : '오픈콜 정보 없음'}
            </h3>
            <ul className="admin-preview-card__list">
              <li>slug {openCall?.slug ?? '미지정'}</li>
              <li>eventId {openCall?.eventId ?? '미지정'}</li>
              <li>공개 상태 {openCall?.isPublished !== false ? '공개' : '비공개'}</li>
              <li>운영 상태 {openCall?.isArchived ? '아카이브' : '운영 중'}</li>
              <li>order {openCall?.order ?? '미지정'}</li>
            </ul>
            <div className="admin-preview-card__actions">
              <button type="button" className="secondary-button" onClick={() => onEditOpenCall?.(openCall)} disabled={!openCall || isUpdatingOpenCallStatus}>
                오픈콜 정보 수정
              </button>
              <button
                type="button"
                className="secondary-button"
                onClick={handleToggleOpenCallStatus}
                disabled={!openCall || isUpdatingOpenCallStatus || (!onArchiveOpenCall && !onRestoreOpenCall)}
              >
                {isUpdatingOpenCallStatus ? '처리 중...' : openCall?.isArchived ? '복구' : '아카이브'}
              </button>
              <button type="button" className="primary-button" onClick={() => onNavigate?.(previewLink)} disabled={!openCall || isUpdatingOpenCallStatus}>
                공개 페이지 열기
              </button>
            </div>
          </article>
        </div>
      </section>

      <nav className="admin-tabbar" aria-label="오픈콜 관리자 탭">
        {detailTabs.map((tab) => (
          <button
            key={tab.key}
            type="button"
            className={`admin-tabbar__item ${activeTab === tab.key ? 'is-active' : ''}`}
            onClick={() => setActiveTab(tab.key)}
          >
            {tab.label}
          </button>
        ))}
      </nav>

      <div className="admin-status admin-status--warning">
        Firestore Rules 설정에 따라 관리자 집계 데이터가 보이지 않을 수 있습니다. 실제 공개 전에는 관리자 인증과 responses read 권한을 반드시 점검해주세요.
      </div>

      {!firebaseConfigured ? <div className="admin-status admin-status--warning">{firebaseNotice}</div> : null}

      {responsesLoading ? <div className="admin-status">관리자 responses를 불러오는 중입니다.</div> : null}

      {dataError ? <div className="admin-status admin-status--warning">{dataError}</div> : null}

      {submitted ? (
        <div className="admin-status">
          현재 관람자 제출 상태가 잠겨 있습니다. 로컬 제출 상태 초기화로 다시 열 수 있습니다.
        </div>
      ) : null}

      {activeTab === 'preview' ? (
        <section className="content-section">
          <div className="section-heading">
            <div>
              <p className="section-kicker">프리뷰 관리</p>
              <h2 className="section-title">공개 링크와 집계 상태</h2>
            </div>
          </div>

          <div className="admin-preview-grid">
            <article className="admin-preview-card">
              <p className="section-kicker">공개 페이지</p>
              <h3 className="admin-preview-card__title">{previewLink}</h3>
              <div className="admin-preview-card__actions">
                <button type="button" className="primary-button" onClick={() => onNavigate?.(previewLink)}>
                  공개 페이지 열기
                </button>
                <button type="button" className="secondary-button" onClick={() => onNavigate?.(adminLink)}>
                  관리자 상세 보기
                </button>
              </div>
            </article>

            <article className="admin-preview-card">
              <p className="section-kicker">현재 상태</p>
              <ul className="admin-preview-card__list">
                <li>작품 수 {artworks.length}</li>
                <li>기록 수 {responseList.length}</li>
                <li>공개 여부 {openCall?.isPublished ? '공개' : '비공개'}</li>
              </ul>
            </article>
          </div>
        </section>
      ) : null}

      {activeTab === 'artworks' ? (
        <section className="content-section">
          <div className="section-heading">
            <div>
              <p className="section-kicker">작품 데이터</p>
              <h2 className="section-title">작품 리스트</h2>
              <p className="section-description">
                작품을 삭제하면 공개 페이지에서 즉시 사라집니다. 이미 등록된 관람자 반응은 자동 삭제되지 않습니다.
              </p>
              <p className="admin-form-note">
                작품 문서를 삭제해도 ImgBB에 업로드된 이미지는 자동 삭제되지 않습니다. ImgBB deleteUrl을 통한 원본 이미지 삭제는
                별도 운영 절차로 관리합니다.
              </p>
            </div>
          </div>

          {artworkTableRows.length === 0 ? (
            <div className="empty-state">
              <p className="empty-state__title">아직 등록된 작품이 없습니다.</p>
              <p className="empty-state__copy">작품/이미지 업로드 탭에서 첫 작품을 등록해주세요.</p>
            </div>
          ) : (
            <div className="table-wrap">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>order</th>
                    <th>공개 여부</th>
                    <th>thumbnail</th>
                    <th>작가명</th>
                    <th>작품명</th>
                    <th>재료</th>
                    <th>크기</th>
                    <th>연도</th>
                    <th>이미지 상태</th>
                    <th>관리</th>
                  </tr>
                </thead>
                <tbody>
                  {artworkTableRows.map((row) => (
                    <tr key={row.id} className={row.isVisible === false ? 'admin-table__row--inactive' : ''}>
                      <td>{row.order}</td>
                      <td>{row.visibility}</td>
                      <td>
                        <div className="admin-artwork-thumb">
                          {row.thumbnailImage ? (
                            <img src={row.thumbnailImage} alt="작품 썸네일" />
                          ) : (
                            <span>이미지 없음</span>
                          )}
                        </div>
                      </td>
                      <td>{row.artist}</td>
                      <td>{row.title}</td>
                      <td>{row.material || '미입력'}</td>
                      <td>{row.size || '미입력'}</td>
                      <td>{row.year || '미입력'}</td>
                      <td>{row.imageStatus}</td>
                      <td>
                        <div className="admin-table__actions">
                          <button
                            type="button"
                            className="secondary-button admin-edit-button"
                            onClick={() => handleOpenEditArtwork(row.id)}
                            disabled={Boolean(deletingArtworkId) || Boolean(editingArtworkId) && editingArtworkId !== row.id}
                          >
                            수정
                          </button>
                          <button
                            type="button"
                            className="secondary-button admin-danger-button"
                            onClick={() => handleDeleteArtwork(row)}
                            disabled={Boolean(deletingArtworkId) || responsesLoading || !onArtworkDeleted}
                            title={responsesLoading ? '관람자 반응을 불러오는 중입니다.' : undefined}
                          >
                            {deletingArtworkId === row.id ? '삭제 중...' : '삭제'}
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      ) : null}

      {editingArtwork ? (
        <ArtworkEditModal
          artwork={editingArtwork}
          eventId={eventId}
          onArtworkUpdated={onArtworkUpdated}
          onClose={handleCloseEditArtwork}
          notify={notify}
        />
      ) : null}

      {activeTab === 'register' ? (
        <ImgBbUploadPanel
          eventId={eventId}
          openCallSlug={openCallSlug ?? openCall?.slug ?? ''}
          openCall={openCall}
          artworks={artworks}
          onArtworkCreated={onArtworkCreated}
          onArtworkUpdated={onArtworkUpdated}
          notify={notify}
        />
      ) : null}

      {activeTab === 'results' ? (
        <>
          <AdminStatsCards
            totalParticipants={totalParticipants}
            topArtwork={topArtwork}
            feedbackCount={feedbacks.length}
            feedbackRate={feedbackRate}
          />

          <div className="admin-status">
            무효 처리된 응답은 기본 집계에서 제외됩니다. 집계 기준: 유효 응답 {validResponses.length}건 / 전체 응답 {responseList.length}건
          </div>

          {responsesLoading ? null : validResponses.length === 0 ? (
            <div className="empty-state">
              <p className="empty-state__title">아직 집계할 유효 응답이 없습니다.</p>
            </div>
          ) : (
            <>
              <AdminResultsTable rows={rows} />
              <AdminFeedbackList feedbacks={feedbacks} />
            </>
          )}
        </>
      ) : null}

      {activeTab === 'responses' ? (
        <ResponseManagementPanel
          eventId={eventId}
          responses={responseList}
          artworks={artworks}
          onResponseUpdated={onResponseUpdated}
          notify={notify}
        />
      ) : null}
    </div>
  );
}
