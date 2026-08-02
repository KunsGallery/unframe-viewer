export const LIVE_ACTIVITY_TYPES = [
  { value: 'single-choice', label: '객관식 투표' },
  { value: 'short-text', label: '짧은 답변' },
  { value: 'qna', label: '질문 받기' },
];

export const LIVE_SESSION_STATUSES = {
  DRAFT: 'draft',
  LOBBY: 'lobby',
  LIVE: 'live',
  ENDED: 'ended',
};

export const LIVE_ACTIVITY_STATUSES = {
  WAITING: 'waiting',
  OPEN: 'open',
  CLOSED: 'closed',
};

export const LIVE_THEMES = [
  { value: 'gallery', label: 'Quiet Gallery' },
  { value: 'conversation', label: 'Open Conversation' },
  { value: 'pulse', label: 'Live Pulse' },
];

const SESSION_CODE_CHARACTERS = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';

export function normalizeLiveSessionCode(value = '') {
  return `${value}`
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '')
    .slice(0, 8);
}
export function isValidLiveSessionCode(value = '') {
  return /^[A-Z0-9]{4,8}$/.test(normalizeLiveSessionCode(value));
}

export function generateLiveSessionCode(length = 6) {
  const normalizedLength = Math.min(8, Math.max(4, Number(length) || 6));
  const randomValues = new Uint32Array(normalizedLength);

  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    crypto.getRandomValues(randomValues);
  } else {
    randomValues.forEach((_, index) => {
      randomValues[index] = Math.floor(Math.random() * 0xffffffff);
    });
  }

  return [...randomValues]
    .map((value) => SESSION_CODE_CHARACTERS[value % SESSION_CODE_CHARACTERS.length])
    .join('');
}

export function createLiveParticipantId() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `participant-${crypto.randomUUID()}`;
  }

  return `participant-${Date.now()}-${Math.random().toString(36).slice(2, 12)}`;
}

export function normalizeLiveTimestamp(value) {
  if (!value) {
    return null;
  }

  if (typeof value === 'string') {
    return value;
  }

  if (typeof value?.toDate === 'function') {
    return value.toDate().toISOString();
  }

  if (value instanceof Date) {
    return value.toISOString();
  }

  return null;
}

export function normalizeLiveSessionRecord(record = {}, id = '') {
  return {
    id: id || normalizeLiveSessionCode(record.code),
    code: normalizeLiveSessionCode(record.code || id),
    title: `${record.title ?? ''}`.trim(),
    description: `${record.description ?? ''}`.trim(),
    status: Object.values(LIVE_SESSION_STATUSES).includes(record.status)
      ? record.status
      : LIVE_SESSION_STATUSES.DRAFT,
    currentActivityId: `${record.currentActivityId ?? ''}`,
    showResults: record.showResults === true,
    theme: LIVE_THEMES.some((theme) => theme.value === record.theme) ? record.theme : 'gallery',
    sourceOpenCallEventId: `${record.sourceOpenCallEventId ?? ''}`.trim(),
    createdAt: normalizeLiveTimestamp(record.createdAt),
    updatedAt: normalizeLiveTimestamp(record.updatedAt),
  };
}

export function normalizeLiveActivityRecord(record = {}, id = '') {
  const type = LIVE_ACTIVITY_TYPES.some((activityType) => activityType.value === record.type)
    ? record.type
    : 'single-choice';
  const rawOptions = Array.isArray(record.options) ? record.options : [];

  return {
    id,
    type,
    prompt: `${record.prompt ?? ''}`.trim(),
    description: `${record.description ?? ''}`.trim(),
    options: rawOptions.map((option) => `${option}`.trim()).filter(Boolean),
    order: Number.isInteger(Number(record.order)) ? Number(record.order) : 1,
    status: Object.values(LIVE_ACTIVITY_STATUSES).includes(record.status)
      ? record.status
      : LIVE_ACTIVITY_STATUSES.WAITING,
    showResults: record.showResults === true,
    moderationRequired: type !== 'single-choice' ? record.moderationRequired !== false : false,
    createdAt: normalizeLiveTimestamp(record.createdAt),
    updatedAt: normalizeLiveTimestamp(record.updatedAt),
  };
}

export function normalizeLiveResponseRecord(record = {}, id = '') {
  return {
    id,
    activityId: `${record.activityId ?? ''}`,
    participantId: `${record.participantId ?? ''}`,
    nickname: `${record.nickname ?? ''}`.trim(),
    type: `${record.type ?? ''}`,
    choiceIndex: Number.isInteger(record.choiceIndex) ? record.choiceIndex : null,
    text: `${record.text ?? ''}`.trim(),
    moderationStatus: `${record.moderationStatus ?? 'approved'}`,
    isHidden: record.isHidden === true,
    createdAt: normalizeLiveTimestamp(record.createdAt),
    updatedAt: normalizeLiveTimestamp(record.updatedAt),
  };
}

export function aggregateLiveResponses(activity, responses = []) {
  const validResponses = responses.filter(
    (response) => response.activityId === activity?.id && response.isHidden !== true,
  );
  const choiceCounts = (activity?.options ?? []).map(() => 0);

  validResponses.forEach((response) => {
    if (Number.isInteger(response.choiceIndex) && choiceCounts[response.choiceIndex] !== undefined) {
      choiceCounts[response.choiceIndex] += 1;
    }
  });

  const approvedTextResponses = validResponses
    .filter((response) => response.text && response.moderationStatus === 'approved')
    .sort((left, right) => (right.createdAt ?? '').localeCompare(left.createdAt ?? ''));

  return {
    total: validResponses.length,
    choiceCounts,
    approvedTextResponses,
  };
}

export function getLiveSessionJoinPath(code) {
  return `/join/${normalizeLiveSessionCode(code)}`;
}

export function getLiveSessionAdminPath(code) {
  return `/admin/live/${normalizeLiveSessionCode(code)}`;
}

export function getLiveSessionScreenPath(code) {
  return `/screen/${normalizeLiveSessionCode(code)}`;
}
