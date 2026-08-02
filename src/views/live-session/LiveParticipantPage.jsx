import { useEffect, useMemo, useState } from 'react';
import useLiveSessionData from '../../features/live-session/useLiveSessionData';
import {
  LIVE_ACTIVITY_STATUSES,
  LIVE_SESSION_STATUSES,
  normalizeLiveSessionCode,
} from '../../features/live-session/liveSessionModel';
import {
  getLiveParticipantNickname,
  getOrCreateLiveParticipantId,
  isLiveActivitySubmitted,
  setLiveActivitySubmitted,
  setLiveParticipantNickname,
} from '../../features/live-session/liveSessionStorage';
import { joinLiveSession, submitLiveResponse } from '../../utils/liveSessionFirestore';

export default function LiveParticipantPage({ code }) {
  const normalizedCode = normalizeLiveSessionCode(code);
  const { session, currentActivity, loading, error } = useLiveSessionData(normalizedCode);
  const [nickname, setNickname] = useState(() => getLiveParticipantNickname(normalizedCode));
  const [joined, setJoined] = useState(() => Boolean(getLiveParticipantNickname(normalizedCode)));
  const [choiceIndex, setChoiceIndex] = useState(null);
  const [textAnswer, setTextAnswer] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [message, setMessage] = useState('');

  const participantId = useMemo(() => getOrCreateLiveParticipantId(normalizedCode), [normalizedCode]);

  useEffect(() => {
    setChoiceIndex(null);
    setTextAnswer('');
    setMessage('');
    setSubmitted(currentActivity ? isLiveActivitySubmitted(normalizedCode, currentActivity.id) : false);
  }, [currentActivity?.id, normalizedCode]);

  useEffect(() => {
    if (!joined || !session) {
      return;
    }

    joinLiveSession(normalizedCode, participantId, nickname).catch((joinError) => {
      console.warn('[UNFRAME LIVE] Participant presence update failed.', joinError);
    });
  }, [joined, nickname, normalizedCode, participantId, session]);

  const handleJoin = async (event) => {
    event.preventDefault();
    const normalizedNickname = nickname.trim().slice(0, 24) || `익명-${participantId.slice(-4).toUpperCase()}`;

    setIsSubmitting(true);
    setMessage('');
    try {
      await joinLiveSession(normalizedCode, participantId, normalizedNickname);
      setLiveParticipantNickname(normalizedCode, normalizedNickname);
      setNickname(normalizedNickname);
      setJoined(true);
    } catch (joinError) {
      console.warn('[UNFRAME LIVE] Join failed.', joinError);
      setMessage('세션에 입장하지 못했습니다. 네트워크 상태를 확인해주세요.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSubmit = async () => {
    if (!currentActivity || submitted || isSubmitting) {
      return;
    }

    setIsSubmitting(true);
    setMessage('');
    try {
      await submitLiveResponse(
        normalizedCode,
        currentActivity,
        { id: participantId, nickname },
        currentActivity.type === 'single-choice' ? { choiceIndex } : { text: textAnswer },
      );
      setLiveActivitySubmitted(normalizedCode, currentActivity.id);
      setSubmitted(true);
      setMessage(currentActivity.moderationRequired ? '답변을 보냈어요. 진행자가 확인한 뒤 화면에 소개할 수 있습니다.' : '답변이 앞 화면에 반영됐어요.');
    } catch (submitError) {
      console.warn('[UNFRAME LIVE] Response submission failed.', submitError);
      setMessage(
        submitError?.code === 'permission-denied'
          ? '이미 제출했거나 응답 시간이 종료되었습니다.'
          : submitError?.message ?? '답변을 보내지 못했습니다.',
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  if (loading) {
    return <LiveParticipantState title="UNFRAME LIVE" copy="세션을 불러오고 있습니다." />;
  }

  if (error || !session) {
    return <LiveParticipantState title="세션을 찾을 수 없습니다" copy={error || '입장 코드를 다시 확인해주세요.'} />;
  }

  if (!joined) {
    return (
      <main className={`live-participant live-theme--${session.theme}`}>
        <section className="live-participant__panel">
          <p className="live-eyebrow">UNFRAME LIVE · {session.code}</p>
          <h1 className="live-participant__title serif-title">{session.title}</h1>
          <p className="live-participant__description">{session.description || '오늘의 대화에 함께해주세요.'}</p>
          <form className="live-join-form" onSubmit={handleJoin}>
            <label>
              <span>화면에 사용할 닉네임 · 선택</span>
              <input
                value={nickname}
                onChange={(event) => setNickname(event.target.value)}
                maxLength={24}
                placeholder="비워두면 익명으로 입장합니다"
                autoComplete="nickname"
              />
            </label>
            {message ? <p className="live-form-message">{message}</p> : null}
            <button type="submit" className="live-action-button" disabled={isSubmitting}>
              {isSubmitting ? '입장 중...' : '세션 입장하기'}
            </button>
          </form>
        </section>
      </main>
    );
  }

  if (session.status === LIVE_SESSION_STATUSES.ENDED) {
    return <LiveParticipantState title="오늘의 세션이 끝났습니다" copy="함께 나눈 답변은 UNFRAME의 다음 대화로 이어집니다." />;
  }

  if (!currentActivity || session.status === LIVE_SESSION_STATUSES.DRAFT || session.status === LIVE_SESSION_STATUSES.LOBBY) {
    return <LiveParticipantState title={`안녕하세요, ${nickname}`} copy="진행자가 첫 질문을 준비하고 있습니다. 이 화면을 열어두세요." code={session.code} />;
  }

  if (currentActivity.status !== LIVE_ACTIVITY_STATUSES.OPEN || submitted) {
    return (
      <LiveParticipantState
        title={submitted ? '답변을 보냈어요' : '응답이 마감됐습니다'}
        copy={message || (submitted ? '앞 화면을 보며 다른 참여자들의 생각을 함께 확인해주세요.' : '다음 질문을 기다려주세요.')}
        code={session.code}
      />
    );
  }

  return (
    <main className={`live-participant live-theme--${session.theme}`}>
      <section className="live-participant__panel">
        <div className="live-participant__topline">
          <p className="live-eyebrow">UNFRAME LIVE · {session.code}</p>
          <span>{nickname}</span>
        </div>
        <p className="live-question-type">
          {currentActivity.type === 'single-choice' ? '하나를 선택해주세요' : currentActivity.type === 'qna' ? '질문을 남겨주세요' : '생각을 들려주세요'}
        </p>
        <h1 className="live-question-title serif-title">{currentActivity.prompt}</h1>
        {currentActivity.description ? <p className="live-participant__description">{currentActivity.description}</p> : null}

        {currentActivity.type === 'single-choice' ? (
          <div className="live-choice-list">
            {currentActivity.options.map((option, index) => (
              <button
                type="button"
                key={option}
                className={`live-choice ${choiceIndex === index ? 'is-selected' : ''}`}
                aria-pressed={choiceIndex === index}
                onClick={() => setChoiceIndex(index)}
              >
                <span>{String(index + 1).padStart(2, '0')}</span>
                <strong>{option}</strong>
              </button>
            ))}
          </div>
        ) : (
          <label className="live-answer-field">
            <span>{currentActivity.type === 'qna' ? '나누고 싶은 질문' : '나의 답변'}</span>
            <textarea
              value={textAnswer}
              onChange={(event) => setTextAnswer(event.target.value)}
              maxLength={500}
              rows={6}
              placeholder={currentActivity.type === 'qna' ? '짧고 선명한 질문을 남겨주세요.' : '한두 문장으로 적어주세요.'}
            />
            <small>{textAnswer.length}/500</small>
          </label>
        )}

        {message ? <p className="live-form-message">{message}</p> : null}
        <button
          type="button"
          className="live-action-button"
          onClick={handleSubmit}
          disabled={isSubmitting || (currentActivity.type === 'single-choice' ? choiceIndex === null : !textAnswer.trim())}
        >
          {isSubmitting ? '보내는 중...' : '답변 보내기'}
        </button>
      </section>
    </main>
  );
}

function LiveParticipantState({ title, copy, code = '' }) {
  return (
    <main className="live-participant live-theme--gallery">
      <section className="live-participant__panel live-participant__panel--state">
        <p className="live-eyebrow">UNFRAME LIVE {code ? `· ${code}` : ''}</p>
        <div className="live-waiting-orbit" aria-hidden="true"><span /></div>
        <h1 className="live-participant__title serif-title">{title}</h1>
        <p className="live-participant__description">{copy}</p>
      </section>
    </main>
  );
}
