import { useMemo } from 'react';
import LiveQrCode from '../../features/live-session/LiveQrCode';
import useLiveSessionData from '../../features/live-session/useLiveSessionData';
import {
  LIVE_SESSION_STATUSES,
  aggregateLiveResponses,
  getLiveSessionJoinPath,
} from '../../features/live-session/liveSessionModel';

function getJoinUrl(code) {
  if (typeof window === 'undefined') {
    return getLiveSessionJoinPath(code);
  }

  return `${window.location.origin}${getLiveSessionJoinPath(code)}`;
}
export default function LiveScreenPage({ code }) {
  const { session, currentActivity, responses, participants, loading, error } = useLiveSessionData(code, {
    includePrivate: true,
  });
  const result = useMemo(
    () => aggregateLiveResponses(currentActivity, responses),
    [currentActivity, responses],
  );

  if (loading) {
    return <LiveScreenState title="UNFRAME LIVE" copy="공용 화면을 준비하고 있습니다." />;
  }

  if (error || !session) {
    return <LiveScreenState title="세션을 불러오지 못했습니다" copy={error || '입장 코드를 확인해주세요.'} />;
  }

  const joinUrl = getJoinUrl(session.code);
  const shouldReveal = session.showResults && currentActivity?.showResults;

  return (
    <main className={`live-screen live-theme--${session.theme}`}>
      <header className="live-screen__header">
        <div>
          <p className="live-eyebrow">UNFRAME LIVE</p>
          <strong>{session.title}</strong>
        </div>
        <div className="live-screen__presence">
          <span className="live-dot" />
          <strong>{participants.length}명 참여</strong>
        </div>
      </header>

      {session.status === LIVE_SESSION_STATUSES.ENDED ? (
        <section className="live-screen__center">
          <p className="live-question-type">SESSION COMPLETE</p>
          <h1 className="live-screen__closing serif-title">오늘의 대화가 다음 장면으로 이어집니다.</h1>
          <p>{participants.length}명의 참여자와 함께했습니다.</p>
        </section>
      ) : !currentActivity ? (
        <section className="live-screen__lobby">
          <div>
            <p className="live-question-type">SCAN · JOIN · PARTICIPATE</p>
            <h1 className="live-screen__lobby-title serif-title">{session.description || '당신의 생각을 이 화면에 더해주세요.'}</h1>
            <div className="live-screen__join-copy">
              <span>입장 코드</span>
              <strong>{session.code}</strong>
              <small>{joinUrl.replace(/^https?:\/\//, '')}</small>
            </div>
          </div>
          <LiveQrCode value={joinUrl} label={`${session.title} 참여 QR코드`} size={240} />
        </section>
      ) : (
        <section className="live-screen__activity">
          <div className="live-screen__question">
            <p className="live-question-type">
              {currentActivity.type === 'single-choice' ? 'LIVE POLL' : currentActivity.type === 'qna' ? 'OPEN QUESTION' : 'LIVE RESPONSE'}
            </p>
            <h1 className="live-screen__question-title serif-title">{currentActivity.prompt}</h1>
            {currentActivity.description ? <p>{currentActivity.description}</p> : null}
          </div>

          <div className="live-screen__result">
            {!shouldReveal ? (
              <div className="live-screen__collecting">
                <strong>{result.total}</strong>
                <span>개의 응답이 도착했습니다</span>
                <p>진행자가 결과를 공개할 때까지 잠시 기다려주세요.</p>
              </div>
            ) : currentActivity.type === 'single-choice' ? (
              <div className="live-result-bars">
                {currentActivity.options.map((option, index) => {
                  const count = result.choiceCounts[index] ?? 0;
                  const percentage = result.total > 0 ? Math.round((count / result.total) * 100) : 0;
                  return (
                    <div className="live-result-row" key={option}>
                      <div className="live-result-row__label"><span>{option}</span><strong>{percentage}%</strong></div>
                      <div className="live-result-row__track"><span style={{ width: `${percentage}%` }} /></div>
                      <small>{count}명</small>
                    </div>
                  );
                })}
              </div>
            ) : result.approvedTextResponses.length === 0 ? (
              <div className="live-screen__collecting">
                <strong>0</strong>
                <span>개의 공개된 답변</span>
                <p>진행자가 답변을 확인하고 있습니다.</p>
              </div>
            ) : (
              <div className="live-response-wall">
                {result.approvedTextResponses.slice(0, 6).map((response) => (
                  <article key={response.id}>
                    <p>{response.text}</p>
                    <span>{response.nickname || '익명'}</span>
                  </article>
                ))}
              </div>
            )}
          </div>
        </section>
      )}

      <footer className="live-screen__footer">
        <div><span>JOIN</span><strong>{session.code}</strong></div>
        <LiveQrCode value={joinUrl} label="참여 QR코드" size={76} />
      </footer>
    </main>
  );
}

function LiveScreenState({ title, copy }) {
  return (
    <main className="live-screen live-theme--gallery">
      <section className="live-screen__center">
        <p className="live-eyebrow">UNFRAME LIVE</p>
        <h1 className="live-screen__closing serif-title">{title}</h1>
        <p>{copy}</p>
      </section>
    </main>
  );
}
