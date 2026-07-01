import { DEFAULT_OPEN_CALL_SLUG, normalizeOpenCallSlug } from '../config/openCallEvents';

function canUseStorage() {
  try {
    return typeof window !== 'undefined' && Boolean(window.localStorage);
  } catch {
    return false;
  }
}

function generateClientId() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }

  return `client-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

export function getOpenCallStorageKeys(slug = DEFAULT_OPEN_CALL_SLUG) {
  const normalizedSlug = normalizeOpenCallSlug(slug) || DEFAULT_OPEN_CALL_SLUG;

  return {
    clientId: `unframe_${normalizedSlug}_client_id`,
    submitted: `unframe_${normalizedSlug}_submitted`,
  };
}

export function getClientIdKey(slug = DEFAULT_OPEN_CALL_SLUG) {
  return getOpenCallStorageKeys(slug).clientId;
}

export function getSubmittedKey(slug = DEFAULT_OPEN_CALL_SLUG) {
  return getOpenCallStorageKeys(slug).submitted;
}

export function getOrCreateOpenCallClientId(slug = DEFAULT_OPEN_CALL_SLUG) {
  if (!canUseStorage()) {
    return generateClientId();
  }

  const { clientId } = getOpenCallStorageKeys(slug);

  try {
    const saved = window.localStorage.getItem(clientId);
    if (saved) {
      return saved;
    }

    const nextClientId = generateClientId();
    window.localStorage.setItem(clientId, nextClientId);
    return nextClientId;
  } catch {
    return generateClientId();
  }
}

export function isOpenCallSubmitted(slug = DEFAULT_OPEN_CALL_SLUG) {
  if (!canUseStorage()) {
    return false;
  }

  const { submitted } = getOpenCallStorageKeys(slug);

  try {
    return window.localStorage.getItem(submitted) === 'true';
  } catch {
    return false;
  }
}

export function setOpenCallSubmittedFlag(submitted, slug = DEFAULT_OPEN_CALL_SLUG) {
  if (!canUseStorage()) {
    return;
  }

  const { submitted: submittedKey } = getOpenCallStorageKeys(slug);

  try {
    if (submitted) {
      window.localStorage.setItem(submittedKey, 'true');
    } else {
      window.localStorage.removeItem(submittedKey);
    }
  } catch {
    // Silently ignore storage errors in restricted environments.
  }
}

export function clearOpenCallSubmittedFlag(slug = DEFAULT_OPEN_CALL_SLUG) {
  setOpenCallSubmittedFlag(false, slug);
}

export function syncOpenCallSubmittedFlagFromStorage(slug = DEFAULT_OPEN_CALL_SLUG) {
  return isOpenCallSubmitted(slug);
}
