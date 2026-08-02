import { useEffect, useMemo, useState } from 'react';
import {
  LIVE_THEMES,
  generateLiveSessionCode,
  getLiveSessionAdminPath,
  getLiveSessionJoinPath,
} from '../../features/live-session/liveSessionModel';
import { createLiveSession, subscribeLiveSessions } from '../../utils/liveSessionFirestore';

export default function LiveSessionAdminHome({ openCalls = [], onNavigate, notify }) {
  const [sessions, setSessions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [isCreating, setIsCreating] = useState(false);
  const [form, setForm] = useState(() => ({
    code: generateLiveSessionCode(),
    title: '',
    description: '',
    theme: 'gallery',
    sourceOpenCallEventId: '',
  }));

  useEffect(() => {
    const unsubscribe = subscribeLiveSessions(
      (nextSessions) => {
        setSessions(nextSessions);
        setLoading(false);
      },
      (subscriptionError) => {
        console.warn('[UNFRAME LIVE] Session list subscription failed.', subscriptionError);
        setError('라이브 세션 목록을 불러오지 못했습니다.');
        setLoading(false);
      },
    );

    return unsubscribe;
  }, []);

  const activeSessions = useMemo(
    () => sessions.filter((session) => session.status !== 'ended'),
    [sessions],
  );

  const handleChange = (field, value) => {
    setForm((current) => ({ ...current, [field]: value }));
  };

  const handleCreate = async (event) => {
    event.preventDefault();
    if (isCreating) {
      return;
    }

    setIsCreating(true);
    setError('');
    try {
      const created = await createLiveSession(form);
      notify?.('라이브 세션이 생성되었습니다.', 'success');
      onNavigate?.(getLiveSessionAdminPath(created.code));
    } catch (createError) {
      console.error('[UNFRAME LIVE] Session creation failed.', createError);
      setError(createError?.message ?? '라이브 세션을 만들지 못했습니다.');
    } finally {
      setIsCreating(false);
    }
  };

  return (
    <div className="page-shell live-admin-home">
      <section className="admin-home-hero live-admin-hero">
        <div>
          <p className="hero-panel__eyebrow english-serif">UNFRAME LIVE</p>
          <h1 className="hero-panel__title serif-title">현장의 대화를 여는 라이브 세션</h1>
          <p className="hero-panel__lede">QR 입장부터 실시간 투표, 질문, 공용 스크린까지 한곳에서 운영합니다.</p>
        </div>
        <div className="live-admin-hero__stat"><strong>{activeSessions.length}</strong><span>진행 가능한 세션</span></div>
      </section>

      <section className="content-section">
        <div className="section-heading">
          <div><p className="section-kicker">Create session</p><h2 className="section-title">새 라이브 세션</h2></div>
        </div>
        <form className="live-admin-form" onSubmit={handleCreate}>
          <label><span>세션 제목</span><input value={form.title} onChange={(event) => handleChange('title', event.target.value)} placeholder="예: UNFRAME 여름 살롱" /></label>
          <label><span>입장 코드</span><div className="live-code-input"><input value={form.code} maxLength={8} onChange={(event) => handleChange('code', event.target.value.toUpperCase())} /><button type="button" className="secondary-button" onClick={() => handleChange('code', generateLiveSessionCode())}>새 코드</button></div></label>
          <label className="live-admin-form__wide"><span>소개</span><textarea value={form.description} onChange={(event) => handleChange('description', event.target.value)} rows={3} placeholder="앞 화면과 참여자 입장 화면에 표시됩니다." /></label>
          <label><span>화면 테마</span><select value={form.theme} onChange={(event) => handleChange('theme', event.target.value)}>{LIVE_THEMES.map((theme) => <option key={theme.value} value={theme.value}>{theme.label}</option>)}</select></label>
          <label><span>연결할 오픈콜</span><select value={form.sourceOpenCallEventId} onChange={(event) => handleChange('sourceOpenCallEventId', event.target.value)}><option value="">연결하지 않음</option>{openCalls.map((openCall) => <option key={openCall.eventId} value={openCall.eventId}>{openCall.title} · {openCall.eventId}</option>)}</select></label>
          {error ? <p className="live-admin-error live-admin-form__wide">{error}</p> : null}
          <div className="live-admin-form__wide live-admin-form__actions"><button type="submit" className="primary-button" disabled={isCreating}>{isCreating ? '생성 중...' : '세션 만들기'}</button></div>
        </form>
      </section>

      <section className="content-section">
        <div className="section-heading"><div><p className="section-kicker">Live sessions</p><h2 className="section-title">세션 목록</h2></div></div>
        {loading ? <div className="admin-status">세션을 불러오는 중입니다.</div> : sessions.length === 0 ? <div className="empty-state"><p className="empty-state__title">아직 만든 라이브 세션이 없습니다.</p></div> : (
          <div className="live-session-grid">
            {sessions.map((session) => (
              <article className="live-session-card" key={session.code}>
                <div className="live-session-card__top"><span className={`live-session-status is-${session.status}`}>{session.status}</span><strong>{session.code}</strong></div>
                <h3>{session.title}</h3>
                <p>{session.description || '소개 없음'}</p>
                <div className="live-session-card__actions"><button type="button" className="primary-button" onClick={() => onNavigate?.(getLiveSessionAdminPath(session.code))}>진행 콘솔</button><button type="button" className="secondary-button" onClick={() => onNavigate?.(getLiveSessionJoinPath(session.code))}>참여 화면</button></div>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
