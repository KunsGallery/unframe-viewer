import {
  addDoc,
  collection,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import { db, isFirebaseConfigured } from '../lib/firebase';
import {
  LIVE_ACTIVITY_STATUSES,
  LIVE_SESSION_STATUSES,
  isValidLiveSessionCode,
  normalizeLiveActivityRecord,
  normalizeLiveResponseRecord,
  normalizeLiveSessionCode,
  normalizeLiveSessionRecord,
} from '../features/live-session/liveSessionModel';

function requireFirestore() {
  if (!isFirebaseConfigured || !db) {
    throw new Error('Firebase is not configured.');
  }
}

function getLiveSessionsCollectionRef() {
  return collection(db, 'liveSessions');
}

function getLiveSessionDocRef(code) {
  return doc(db, 'liveSessions', normalizeLiveSessionCode(code));
}

function getLiveActivitiesCollectionRef(code) {
  return collection(getLiveSessionDocRef(code), 'activities');
}

function getLiveResponsesCollectionRef(code) {
  return collection(getLiveSessionDocRef(code), 'responses');
}

function getLiveParticipantsCollectionRef(code) {
  return collection(getLiveSessionDocRef(code), 'participants');
}

export async function fetchLiveSession(code) {
  requireFirestore();
  const normalizedCode = normalizeLiveSessionCode(code);
  const snapshot = await getDoc(getLiveSessionDocRef(normalizedCode));
  return snapshot.exists() ? normalizeLiveSessionRecord(snapshot.data(), snapshot.id) : null;
}

export function subscribeLiveSession(code, onValue, onError) {
  requireFirestore();
  return onSnapshot(
    getLiveSessionDocRef(code),
    (snapshot) => onValue(snapshot.exists() ? normalizeLiveSessionRecord(snapshot.data(), snapshot.id) : null),
    onError,
  );
}

export function subscribeLiveSessions(onValue, onError) {
  requireFirestore();
  return onSnapshot(
    getLiveSessionsCollectionRef(),
    (snapshot) => {
      const sessions = snapshot.docs
        .map((sessionDoc) => normalizeLiveSessionRecord(sessionDoc.data(), sessionDoc.id))
        .sort((left, right) => (right.createdAt ?? '').localeCompare(left.createdAt ?? ''));
      onValue(sessions);
    },
    onError,
  );
}

export async function createLiveSession(input = {}) {
  requireFirestore();
  const code = normalizeLiveSessionCode(input.code);

  if (!isValidLiveSessionCode(code)) {
    throw new Error('입장 코드는 영문과 숫자 4~8자로 입력해주세요.');
  }

  if (!`${input.title ?? ''}`.trim()) {
    throw new Error('세션 제목을 입력해주세요.');
  }

  const sessionRef = getLiveSessionDocRef(code);
  const existing = await getDoc(sessionRef);
  if (existing.exists()) {
    throw new Error('이미 사용 중인 입장 코드입니다.');
  }

  await setDoc(sessionRef, {
    code,
    title: `${input.title}`.trim(),
    description: `${input.description ?? ''}`.trim(),
    status: LIVE_SESSION_STATUSES.DRAFT,
    currentActivityId: '',
    showResults: false,
    theme: `${input.theme ?? 'gallery'}`,
    sourceOpenCallEventId: `${input.sourceOpenCallEventId ?? ''}`.trim(),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  return fetchLiveSession(code);
}

export async function updateLiveSession(code, updates = {}) {
  requireFirestore();
  const allowedFields = [
    'title',
    'description',
    'status',
    'currentActivityId',
    'showResults',
    'theme',
    'sourceOpenCallEventId',
  ];
  const payload = {};
  allowedFields.forEach((field) => {
    if (updates[field] !== undefined) {
      payload[field] = updates[field];
    }
  });

  await updateDoc(getLiveSessionDocRef(code), {
    ...payload,
    updatedAt: serverTimestamp(),
  });
}

export function subscribeLiveActivities(code, onValue, onError) {
  requireFirestore();
  return onSnapshot(
    getLiveActivitiesCollectionRef(code),
    (snapshot) => {
      const activities = snapshot.docs
        .map((activityDoc) => normalizeLiveActivityRecord(activityDoc.data(), activityDoc.id))
        .sort((left, right) => left.order - right.order);
      onValue(activities);
    },
    onError,
  );
}

export async function createLiveActivity(code, input = {}) {
  requireFirestore();
  const prompt = `${input.prompt ?? ''}`.trim();
  const type = `${input.type ?? 'single-choice'}`;
  const options = Array.isArray(input.options) ? input.options.map((option) => `${option}`.trim()).filter(Boolean) : [];

  if (!prompt) {
    throw new Error('질문을 입력해주세요.');
  }

  if (type === 'single-choice' && options.length < 2) {
    throw new Error('객관식 질문에는 선택지가 두 개 이상 필요합니다.');
  }

  const existingSnapshot = await getDocs(getLiveActivitiesCollectionRef(code));
  const nextOrder = existingSnapshot.docs.reduce((maxOrder, activityDoc) => {
    const value = Number(activityDoc.data()?.order ?? 0);
    return Number.isFinite(value) ? Math.max(maxOrder, value) : maxOrder;
  }, 0) + 1;

  const createdRef = await addDoc(getLiveActivitiesCollectionRef(code), {
    type,
    prompt,
    description: `${input.description ?? ''}`.trim(),
    options,
    order: nextOrder,
    status: LIVE_ACTIVITY_STATUSES.WAITING,
    showResults: false,
    moderationRequired: type !== 'single-choice',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  return createdRef.id;
}

export async function updateLiveActivity(code, activityId, updates = {}) {
  requireFirestore();
  const allowedFields = ['prompt', 'description', 'options', 'order', 'status', 'showResults', 'moderationRequired'];
  const payload = {};
  allowedFields.forEach((field) => {
    if (updates[field] !== undefined) {
      payload[field] = updates[field];
    }
  });

  await updateDoc(doc(getLiveActivitiesCollectionRef(code), activityId), {
    ...payload,
    updatedAt: serverTimestamp(),
  });
}

export function subscribeLiveResponses(code, onValue, onError) {
  requireFirestore();
  return onSnapshot(
    getLiveResponsesCollectionRef(code),
    (snapshot) => {
      const responses = snapshot.docs.map((responseDoc) => normalizeLiveResponseRecord(responseDoc.data(), responseDoc.id));
      onValue(responses);
    },
    onError,
  );
}

export function subscribeLiveParticipants(code, onValue, onError) {
  requireFirestore();
  return onSnapshot(
    getLiveParticipantsCollectionRef(code),
    (snapshot) => onValue(snapshot.docs.map((participantDoc) => ({ id: participantDoc.id, ...participantDoc.data() }))),
    onError,
  );
}

export async function joinLiveSession(code, participantId, nickname = '') {
  requireFirestore();
  await setDoc(
    doc(getLiveParticipantsCollectionRef(code), participantId),
    {
      participantId,
      nickname: `${nickname}`.trim().slice(0, 24),
      joinedAt: serverTimestamp(),
      lastSeen: serverTimestamp(),
    },
    { merge: true },
  );
}

export async function submitLiveResponse(code, activity, participant, value = {}) {
  requireFirestore();
  const responseId = `${participant.id}_${activity.id}`.replace(/[^a-zA-Z0-9_-]/g, '-');
  const isChoice = activity.type === 'single-choice';
  const choiceIndex = isChoice && Number.isInteger(value.choiceIndex) ? value.choiceIndex : null;
  const text = isChoice ? '' : `${value.text ?? ''}`.trim().slice(0, 500);

  if (isChoice && (choiceIndex === null || activity.options[choiceIndex] === undefined)) {
    throw new Error('선택지를 골라주세요.');
  }

  if (!isChoice && !text) {
    throw new Error(activity.type === 'qna' ? '질문을 입력해주세요.' : '답변을 입력해주세요.');
  }

  await setDoc(doc(getLiveResponsesCollectionRef(code), responseId), {
    activityId: activity.id,
    participantId: participant.id,
    nickname: `${participant.nickname ?? ''}`.trim().slice(0, 24),
    type: activity.type,
    choiceIndex,
    text,
    moderationStatus: isChoice ? 'approved' : 'pending',
    isHidden: false,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
}

export async function updateLiveResponseModeration(code, responseId, updates = {}) {
  requireFirestore();
  const payload = {};
  if (updates.moderationStatus !== undefined) {
    payload.moderationStatus = updates.moderationStatus;
  }
  if (updates.isHidden !== undefined) {
    payload.isHidden = Boolean(updates.isHidden);
  }

  await updateDoc(doc(getLiveResponsesCollectionRef(code), responseId), {
    ...payload,
    updatedAt: serverTimestamp(),
  });
}
