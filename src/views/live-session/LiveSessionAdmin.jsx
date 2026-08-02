import { useMemo, useState } from 'react';
import LiveQrCode from '../../features/live-session/LiveQrCode';
import useLiveSessionData from '../../features/live-session/useLiveSessionData';
import {
  LIVE_ACTIVITY_STATUSES,
  LIVE_ACTIVITY_TYPES,
  LIVE_SESSION_STATUSES,
  aggregateLiveResponses,
  getLiveSessionJoinPath,
  getLiveSessionScreenPath,
} from '../../features/live-session/liveSessionModel';
import {
  createLiveActivity,
  updateLiveActivity,
  updateLiveResponseModeration,
  updateLiveSession,
} from '../../utils/liveSessionFirestore';

function getAbsoluteUrl(path) {
  return typeof window === 'undefined' ? path : `${window.location.origin}${path}`;
}

const emptyActivityForm = {
  type: 'single-choice',
  prompt: '',
  description: '',
  optionsText: '첫 번째 선택지\n두 번째 선택지',
};

export default function LiveSessionAdmin({ code, onNavigate, notify }) {
  const {
    session,
    activities,
    currentActivity,
    responses,
    participants,
    loading,
    error,
  } = useLiveSessionData(code, { includePrivate: true });
  const [form, setForm] = useState(emptyActivityForm);
  const [isSaving, setIsSaving] = useState(false);
  const [actionId, setActionId] = useState('');
  const [localError, setLocalError] = useState('');
  const result = useMemo(
    () => aggregateLiveResponses(currentActivity, responses),
    [currentActivity, responses],
  );
  const currentResponses = useMemo(
    () => responses.filter((response) => response.activityId === currentActivity?.id),
    [currentActivity?.id, responses],
  );

  if (loading) {
    return <div className="admin-status">라이브 진행 콘솔을 준비하고 있습니다.</div>;
  }

  if (error || !session) {
    return <div className="admin-status admin-status--warning">{error || '세션을 찾을 수 없습니다.'}</div>;
  }

  const joinPath = getLiveSessionJoinPath(session.code);
  const screenPath = getLiveSessionScreenPath(session.code);
  const joinUrl = getAbsoluteUrl(joinPath);

  const handleCreateActivity = async (event) => {
    event.preventDefault();
    if (isSaving) {
      return;
    }

    setIsSaving(true);
    setLocalError('');
    try {
      await createLiveActivity(session.code, {
        type: form.type,
        prompt: form.prompt,
        description: form.description,
        options: form.type === 'single-choice' ? form.optionsText.split('\n') : [],
      });
      setForm(emptyActivityForm);
      notify?.('질문이 추가되었습니다.', 'success');
    } catch (createError) {
      setLocalError(createError?.message ?? '질문을 추가하지 못했습니다.');
    } finally {
      setIsSaving(false);
    }
  };

  const runAction = async (id, action) => {
    if (actionId) {
      return;
    }

    setActionId(id);
    setLocalError('');
    try {
      await action();
    } catch (actionError) {
      console.error('[UNFRAME LIVE] Admin action failed.', actionError);
      setLocalError(actionError?.message ?? '상태를 변경하지 못했습니다.');
    } finally {
      setActionId('');
    }
  };

  const handleOpenLobby = () => runAction('lobby', async () => {
    if (currentActivity?.status === LIVE_ACTIVITY_STATUSES.OPEN) {
      await updateLiveActivity(session.code, currentActivity.id, {
        status: LIVE_ACTIVITY_STATUSES.CLOSED,
        showResults: false,
      });
    }

    await updateLiveSession(session.code, {
      status: LIVE_SESSION_STATUSES.LOBBY,
      currentActivityId: '',
      showResults: false,
    });
  });

  const handleStartActivity = (activity) => runAction(`start-${activity.id}`, async () => {
    if (currentActivity && currentActivity.id !== activity.id && currentActivity.status === LIVE_ACTIVITY_STATUSES.OPEN) {
      await updateLiveActivity(session.code, currentActivity.id, {
        status: LIVE_ACTIVITY_STATUSES.CLOSED,
        showResults: false,
      });
    }

    await updateLiveActivity(session.code, activity.id, {
      status: LIVE_ACTIVITY_STATUSES.OPEN,
      showResults: false,
    });
    await updateLiveSession(session.code, {
      status: LIVE_SESSION_STATUSES.LIVE,
      currentActivityId: activity.id,
      showResults: false,
    });
  });

  const handleCloseActivity = (activity) => runAction(`close-${activity.id}`, async () => {
    await updateLiveActivity(session.code, activity.id, { status: LIVE_ACTIVITY_STATUSES.CLOSED });
  });

  const handleRevealActivity = (activity) => runAction(`reveal-${activity.id}`, async () => {
    await updateLiveActivity(session.code, activity.id, { showResults: true });
    await updateLiveSession(session.code, { showResults: true });
  });

  const handleHideResults = (activity) => runAction(`hide-results-${activity.id}`, async () => {
    await updateLiveActivity(session.code, activity.id, { showResults: false });
    await updateLiveSession(session.code, { showResults: false });
  });

  const handleEndSession = () => runAction('end', async () => {
    if (!window.confirm('라이브 세션을 종료할까요? 참여자 화면에는 종료 메시지가 표시됩니다.')) {
      return;
    }
    if (currentActivity?.status === LIVE_ACTIVITY_STATUSES.OPEN) {
      await updateLiveActivity(session.code, currentActivity.id, { status: LIVE_ACTIVITY_STATUSES.CLOSED });
    }
    await updateLiveSession(session.code, {
      status: LIVE_SESSION_STATUSES.ENDED,
      showResults: false,
    });
  });

  const handleModeration = (response, updates) => runAction(`response-${response.id}`, async () => {
    await updateLiveResponseModeration(session.code, response.id, updates);
  });

  return (
    <div className="page-shell live-console">
      <section className="admin-hero live-console__hero">
        <div>
          <p className="hero-panel__eyebrow english-serif">UNFRAME LIVE · {session.code}</p>
          <h1 className="hero-panel__title serif-title">{session.title}</h1>
          <p className="hero-panel__lede">{session.description || '라이브 세션 진행 콘솔'}</p>
          <div className="live-console__metrics"><span><strong>{participants.length}</strong> 참여자</span><span><strong>{responses.length}</strong> 전체 응답</span><span><strong>{activities.length}</strong> 질문</span></div>
        </div>
        <div className="live-console__qr-panel">
          <LiveQrCode value={joinUrl} label="참여 QR코드" size={148} />
          <strong>{session.code}</strong>
          <span>{joinUrl.replace(/^https?:\/\//, '')}</span>
        </div>
      </section>

      <section className="live-console__toolbar">
        <span className={`live-session-status is-${session.status}`}>{session.status}</span>
        <div>
          <button type="button" className="secondary-button" onClick={() => onNavigate?.('/admin/live')}>세션 목록</button>
          <a className="secondary-button" href={joinPath} target="_blank" rel="noreferrer">참여 화면</a>
          <a className="primary-button" href={screenPath} target="_blank" rel="noreferrer">공용 스크린 열기</a>
          {session.status !== LIVE_SESSION_STATUSES.ENDED ? <button type="button" className="secondary-button" onClick={handleOpenLobby} disabled={Boolean(actionId)}>로비 열기</button> : null}
          {session.status !== LIVE_SESSION_STATUSES.ENDED ? <button type="button" className="secondary-button admin-danger-button" onClick={handleEndSession} disabled={Boolean(actionId)}>세션 종료</button> : null}
        </div>
      </section>

      {localError ? <div className="admin-status admin-status--warning">{localError}</div> : null}

      <section className="content-section">
        <div className="section-heading"><div><p className="section-kicker">Current activity</p><h2 className="section-title">현재 진행</h2></div></div>
        {!currentActivity ? (
          <div className="empty-state"><p className="empty-state__title">현재 선택된 질문이 없습니다.</p><p className="empty-state__copy">질문 목록에서 시작 버튼을 누르면 참여자와 공용 화면이 동시에 전환됩니다.</p></div>
        ) : (
          <div className="live-current-grid">
            <article className="live-current-card"><span>{currentActivity.type}</span><h3>{currentActivity.prompt}</h3><p>{currentActivity.status} · 응답 {result.total}건 · 결과 {currentActivity.showResults ? '공개' : '비공개'}</p><div className="live-current-card__actions">{currentActivity.status === LIVE_ACTIVITY_STATUSES.OPEN ? <button type="button" className="secondary-button" onClick={() => handleCloseActivity(currentActivity)} disabled={Boolean(actionId)}>응답 마감</button> : null}{currentActivity.showResults ? <button type="button" className="secondary-button" onClick={() => handleHideResults(currentActivity)} disabled={Boolean(actionId)}>결과 숨김</button> : <button type="button" className="primary-button" onClick={() => handleRevealActivity(currentActivity)} disabled={Boolean(actionId) || result.total === 0}>결과 공개</button>}</div></article>
            <article className="live-current-card live-current-card--responses"><span>실시간 응답</span><strong>{result.total}</strong><p>참여자 {participants.length}명 중 응답 {result.total}건</p></article>
          </div>
        )}
      </section>

      <section className="content-section">
        <div className="section-heading"><div><p className="section-kicker">Question builder</p><h2 className="section-title">질문 추가</h2></div></div>
        <form className="live-admin-form" onSubmit={handleCreateActivity}>
          <label><span>질문 유형</span><select value={form.type} onChange={(event) => setForm((current) => ({ ...current, type: event.target.value }))}>{LIVE_ACTIVITY_TYPES.map((type) => <option key={type.value} value={type.value}>{type.label}</option>)}</select></label>
          <label className="live-admin-form__wide"><span>질문</span><input value={form.prompt} onChange={(event) => setForm((current) => ({ ...current, prompt: event.target.value }))} placeholder="참여자에게 보여줄 질문" /></label>
          <label className="live-admin-form__wide"><span>짧은 설명</span><input value={form.description} onChange={(event) => setForm((current) => ({ ...current, description: event.target.value }))} placeholder="선택 사항" /></label>
          {form.type === 'single-choice' ? <label className="live-admin-form__wide"><span>선택지 · 줄마다 하나씩</span><textarea rows={5} value={form.optionsText} onChange={(event) => setForm((current) => ({ ...current, optionsText: event.target.value }))} /></label> : null}
          <div className="live-admin-form__wide live-admin-form__actions"><button type="submit" className="primary-button" disabled={isSaving}>{isSaving ? '추가 중...' : '질문 추가'}</button></div>
        </form>
      </section>

      <section className="content-section">
        <div className="section-heading"><div><p className="section-kicker">Run of show</p><h2 className="section-title">질문 목록</h2></div></div>
        {activities.length === 0 ? <div className="empty-state"><p className="empty-state__title">아직 질문이 없습니다.</p></div> : (
          <div className="live-activity-list">
            {activities.map((activity, index) => {
              const activityResult = aggregateLiveResponses(activity, responses);
              return <article className={`live-activity-row ${activity.id === currentActivity?.id ? 'is-current' : ''}`} key={activity.id}><div className="live-activity-row__index">{String(index + 1).padStart(2, '0')}</div><div><span>{activity.type} · {activity.status}</span><h3>{activity.prompt}</h3><p>{activityResult.total}건 응답</p></div><div className="live-activity-row__actions"><button type="button" className="primary-button" onClick={() => handleStartActivity(activity)} disabled={Boolean(actionId) || session.status === LIVE_SESSION_STATUSES.ENDED}>{actionId === `start-${activity.id}` ? '전환 중...' : activity.id === currentActivity?.id && activity.status === LIVE_ACTIVITY_STATUSES.OPEN ? '진행 중' : '이 질문 시작'}</button></div></article>;
            })}
          </div>
        )}
      </section>

      {currentActivity ? (
        <section className="content-section">
          <div className="section-heading"><div><p className="section-kicker">Response control</p><h2 className="section-title">응답 관리</h2><p className="section-description">{currentActivity.type === 'single-choice' ? '숨긴 응답은 실시간 집계에서 제외됩니다.' : '승인된 답변만 공용 화면에 표시됩니다.'}</p></div></div>
          {currentResponses.length === 0 ? <div className="empty-state"><p className="empty-state__title">아직 도착한 답변이 없습니다.</p></div> : (
            <div className="live-moderation-grid">
              {currentResponses.sort((left, right) => (right.createdAt ?? '').localeCompare(left.createdAt ?? '')).map((response) => (
                <article className={`live-moderation-card is-${response.moderationStatus} ${response.isHidden ? 'is-hidden' : ''}`} key={response.id}><div><span>{response.nickname || '익명'} · {response.moderationStatus}</span><p>{response.type === 'single-choice' ? currentActivity.options[response.choiceIndex] ?? '알 수 없는 선택지' : response.text}</p></div><div>{response.type !== 'single-choice' ? <button type="button" className="primary-button" onClick={() => handleModeration(response, { moderationStatus: 'approved', isHidden: false })} disabled={Boolean(actionId)}>승인</button> : null}<button type="button" className="secondary-button" onClick={() => handleModeration(response, { isHidden: !response.isHidden })} disabled={Boolean(actionId)}>{response.isHidden ? '집계 복구' : '숨김'}</button></div></article>
              ))}
            </div>
          )}
        </section>
      ) : null}
    </div>
  );
}
