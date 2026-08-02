import { useEffect, useMemo, useState } from 'react';
import { isFirebaseConfigured } from '../../lib/firebase';
import {
  subscribeLiveActivities,
  subscribeLiveParticipants,
  subscribeLiveResponses,
  subscribeLiveSession,
} from '../../utils/liveSessionFirestore';
import { normalizeLiveSessionCode } from './liveSessionModel';

export default function useLiveSessionData(code, { includePrivate = false } = {}) {
  const normalizedCode = normalizeLiveSessionCode(code);
  const [session, setSession] = useState(null);
  const [activities, setActivities] = useState([]);
  const [responses, setResponses] = useState([]);
  const [participants, setParticipants] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isFirebaseConfigured || !normalizedCode) {
      setSession(null);
      setActivities([]);
      setResponses([]);
      setParticipants([]);
      setLoading(false);
      setError(!isFirebaseConfigured ? 'Firebase 환경변수가 설정되지 않았습니다.' : '세션 코드가 올바르지 않습니다.');
      return undefined;
    }

    setLoading(true);
    setError('');
    let sessionReady = false;
    let activitiesReady = false;
    const markReady = () => {
      if (sessionReady && activitiesReady) {
        setLoading(false);
      }
    };
    const handleError = (subscriptionError) => {
      console.warn('[UNFRAME LIVE] Subscription failed.', subscriptionError);
      setError(
        subscriptionError?.code === 'permission-denied'
          ? '이 세션 데이터를 볼 권한이 없습니다.'
          : '라이브 세션 데이터를 불러오지 못했습니다.',
      );
      setLoading(false);
    };

    const unsubscribers = [
      subscribeLiveSession(
        normalizedCode,
        (nextSession) => {
          setSession(nextSession);
          sessionReady = true;
          markReady();
        },
        handleError,
      ),
      subscribeLiveActivities(
        normalizedCode,
        (nextActivities) => {
          setActivities(nextActivities);
          activitiesReady = true;
          markReady();
        },
        handleError,
      ),
    ];

    if (includePrivate) {
      unsubscribers.push(
        subscribeLiveResponses(normalizedCode, setResponses, handleError),
        subscribeLiveParticipants(normalizedCode, setParticipants, handleError),
      );
    }

    return () => unsubscribers.forEach((unsubscribe) => unsubscribe?.());
  }, [includePrivate, normalizedCode]);

  const currentActivity = useMemo(
    () => activities.find((activity) => activity.id === session?.currentActivityId) ?? null,
    [activities, session?.currentActivityId],
  );

  return {
    code: normalizedCode,
    session,
    activities,
    currentActivity,
    responses,
    participants,
    loading,
    error,
  };
}
