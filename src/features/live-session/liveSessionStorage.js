import { createLiveParticipantId, normalizeLiveSessionCode } from './liveSessionModel';

function getStorage() {
  try {
    return typeof window !== 'undefined' ? window.localStorage : null;
  } catch {
    return null;
  }
}
function getStoragePrefix(code) {
  return `unframe_live_${normalizeLiveSessionCode(code).toLowerCase()}`;
}

export function getOrCreateLiveParticipantId(code) {
  const storage = getStorage();
  const key = `${getStoragePrefix(code)}_participant_id`;
  const saved = storage?.getItem(key);

  if (saved) {
    return saved;
  }

  const participantId = createLiveParticipantId();
  storage?.setItem(key, participantId);
  return participantId;
}

export function getLiveParticipantNickname(code) {
  return getStorage()?.getItem(`${getStoragePrefix(code)}_nickname`) ?? '';
}

export function setLiveParticipantNickname(code, nickname) {
  getStorage()?.setItem(`${getStoragePrefix(code)}_nickname`, `${nickname ?? ''}`.trim());
}

export function isLiveActivitySubmitted(code, activityId) {
  return getStorage()?.getItem(`${getStoragePrefix(code)}_submitted_${activityId}`) === 'true';
}

export function setLiveActivitySubmitted(code, activityId) {
  getStorage()?.setItem(`${getStoragePrefix(code)}_submitted_${activityId}`, 'true');
}
