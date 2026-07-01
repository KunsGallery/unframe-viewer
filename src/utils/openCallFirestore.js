import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { db, isFirebaseConfigured } from '../lib/firebase';
import { cloneArtworks, cloneFeedbacks, initialArtworks, initialFeedbacks } from '../data/openCallAfterimageMockData';
import {
  buildOpenCallEventId,
  DEFAULT_OPEN_CALL_SLUG,
  getOpenCallBySlug,
  isReservedPathSegment,
  normalizeOpenCallSlug,
  OPEN_CALL_EVENTS,
  sortOpenCallEvents,
} from '../config/openCallEvents';

export const DEFAULT_OPEN_CALL_EVENT_ID = 'afterimage-2026';

function getOpenCallByEventId(eventId) {
  return OPEN_CALL_EVENTS.find((event) => event.eventId === eventId) ?? null;
}

function normalizeEventId(eventId = DEFAULT_OPEN_CALL_EVENT_ID) {
  if (!eventId) {
    return DEFAULT_OPEN_CALL_EVENT_ID;
  }

  const event = getOpenCallBySlug(eventId) ?? getOpenCallByEventId(eventId);
  return event?.eventId ?? eventId;
}

function getEventDocRef(eventId = DEFAULT_OPEN_CALL_EVENT_ID) {
  if (!db) {
    return null;
  }

  return doc(db, 'openCallEvents', normalizeEventId(eventId));
}

function getArtworksCollectionRef(eventId = DEFAULT_OPEN_CALL_EVENT_ID) {
  const eventDocRef = getEventDocRef(eventId);
  return eventDocRef ? collection(eventDocRef, 'artworks') : null;
}

function getResponsesCollectionRef(eventId = DEFAULT_OPEN_CALL_EVENT_ID) {
  const eventDocRef = getEventDocRef(eventId);
  return eventDocRef ? collection(eventDocRef, 'responses') : null;
}

function getOpenCallEventsCollectionRef() {
  if (!db) {
    return null;
  }

  return collection(db, 'openCallEvents');
}

function normalizeOpenCallEventRecord(record, id) {
  const slug = normalizeOpenCallSlug(record.slug ?? '');
  const eventId = `${record.eventId ?? id ?? ''}`.trim() || id;

  return {
    id,
    eventId,
    slug,
    label: `${record.label ?? ''}`.trim(),
    title: `${record.title ?? ''}`.trim(),
    titleEn: `${record.titleEn ?? ''}`.trim(),
    description: `${record.description ?? ''}`.trim(),
    isPublished: record.isPublished ?? false,
    isArchived: record.isArchived ?? false,
    archivedAt: normalizeTimestamp(record.archivedAt),
    order: normalizeOrder(record.order, 1),
    createdAt: normalizeTimestamp(record.createdAt),
    updatedAt: normalizeTimestamp(record.updatedAt),
  };
}

function sanitizeOpenCallEventInput(input = {}, { includeDefaults = false } = {}) {
  const payload = {};

  if (includeDefaults || input.slug !== undefined) {
    payload.slug = normalizeOpenCallSlug(input.slug);
  }

  if (includeDefaults || input.label !== undefined) {
    payload.label = `${input.label ?? ''}`.trim();
  }

  if (includeDefaults || input.title !== undefined) {
    payload.title = `${input.title ?? ''}`.trim();
  }

  if (includeDefaults || input.titleEn !== undefined) {
    payload.titleEn = `${input.titleEn ?? ''}`.trim();
  }

  if (includeDefaults || input.description !== undefined) {
    payload.description = `${input.description ?? ''}`.trim();
  }

  if (includeDefaults || input.isPublished !== undefined) {
    payload.isPublished = input.isPublished !== undefined ? Boolean(input.isPublished) : true;
  }

  if (includeDefaults || input.isArchived !== undefined) {
    payload.isArchived = input.isArchived !== undefined ? Boolean(input.isArchived) : false;
  }

  if (includeDefaults || input.archivedAt !== undefined) {
    payload.archivedAt = input.archivedAt ?? null;
  }

  if (includeDefaults || input.order !== undefined) {
    payload.order = normalizeOrder(input.order, includeDefaults ? 1 : NaN);
  }

  return payload;
}

function normalizeTimestamp(value) {
  if (!value) {
    return null;
  }

  if (typeof value === 'string') {
    return value;
  }

  if (typeof value?.toDate === 'function') {
    return value.toDate().toISOString();
  }

  return null;
}

function normalizeOrder(value, fallback = 1) {
  const parsedOrder = Number(value);
  return Number.isInteger(parsedOrder) && parsedOrder > 0 ? parsedOrder : fallback;
}

function sanitizeArtworkInput(input = {}, { includeDefaults = false } = {}) {
  const payload = {};

  const textFields = [
    'artist',
    'artistEn',
    'title',
    'titleEn',
    'material',
    'size',
    'year',
    'desc',
    'image',
    'thumbnailImage',
    'instagram',
    'website',
    'portfolioUrl',
  ];

  textFields.forEach((field) => {
    if (includeDefaults || input[field] !== undefined) {
      payload[field] = `${input[field] ?? ''}`.trim();
    }
  });

  if (includeDefaults || input.isVisible !== undefined) {
    payload.isVisible = input.isVisible !== undefined ? Boolean(input.isVisible) : true;
  }

  if (includeDefaults || input.order !== undefined) {
    const parsedOrder = normalizeOrder(input.order, includeDefaults ? 1 : NaN);

    if (Number.isFinite(parsedOrder) && parsedOrder > 0) {
      payload.order = parsedOrder;
    }
  }

  return payload;
}

function normalizeArtworkRecord(record, index = 0) {
  const artist = record.artist ?? record.artistName ?? '';
  const title = record.title ?? record.artworkTitle ?? '';
  const material = record.material ?? record.medium ?? '';
  const image = record.image ?? record.imageUrl ?? '';

  return {
    ...record,
    artist,
    artistEn: record.artistEn ?? '',
    title,
    titleEn: record.titleEn ?? '',
    material,
    size: record.size ?? '',
    year: record.year ?? '',
    desc: record.desc ?? record.note ?? '',
    image,
    thumbnailImage: record.thumbnailImage ?? record.image ?? record.imageUrl ?? image,
    instagram: record.instagram ?? '',
    website: record.website ?? '',
    portfolioUrl: record.portfolioUrl ?? '',
    isVisible: record.isVisible ?? true,
    order: record.order ?? index + 1,
    createdAt: normalizeTimestamp(record.createdAt),
    updatedAt: normalizeTimestamp(record.updatedAt),
    q1_votes: record.q1_votes ?? 0,
    q2_votes: record.q2_votes ?? 0,
    q3_votes: record.q3_votes ?? 0,
    artistName: record.artistName ?? artist,
    artworkTitle: record.artworkTitle ?? title,
    medium: record.medium ?? material,
    note: record.note ?? record.desc ?? '',
    imageUrl: record.imageUrl ?? image,
  };
}

function sortArtworkRecords(left, right) {
  const leftOrder = left.order ?? 0;
  const rightOrder = right.order ?? 0;

  if (leftOrder !== rightOrder) {
    return leftOrder - rightOrder;
  }

  const leftCreatedAt = left.createdAt ?? '';
  const rightCreatedAt = right.createdAt ?? '';

  return leftCreatedAt.localeCompare(rightCreatedAt);
}

function normalizeResponseRecord(record, id) {
  return {
    id,
    q1ArtworkId: record.q1ArtworkId ?? '',
    q2ArtworkId: record.q2ArtworkId ?? '',
    q3ArtworkId: record.q3ArtworkId ?? '',
    reason: record.reason ?? '',
    clientId: record.clientId ?? '',
    createdAt: normalizeTimestamp(record.createdAt),
    updatedAt: normalizeTimestamp(record.updatedAt),
    userAgent: record.userAgent ?? '',
    isInvalidated: record.isInvalidated === true,
    invalidatedAt: normalizeTimestamp(record.invalidatedAt),
    invalidatedReason: record.invalidatedReason ?? '',
  };
}

function buildFallbackResponses() {
  const artworkLookup = new Map(
    initialArtworks.map((artwork) => [
      `${artwork.artistName}::${artwork.artworkTitle}`,
      artwork,
    ]),
  );

  return cloneFeedbacks(initialFeedbacks).map((feedback, index) => {
    const matchedArtwork = artworkLookup.get(`${feedback.artistName}::${feedback.artworkTitle}`) ?? null;

    return {
      id: feedback.id ?? `fallback-feedback-${index}`,
      q1ArtworkId: matchedArtwork?.id ?? '',
      q2ArtworkId: '',
      q3ArtworkId: '',
      reason: feedback.content ?? feedback.reason ?? '',
      clientId: feedback.clientId ?? '',
      createdAt: feedback.createdAt ?? null,
      updatedAt: feedback.updatedAt ?? feedback.createdAt ?? null,
      userAgent: feedback.userAgent ?? '',
      isInvalidated: false,
      invalidatedAt: null,
      invalidatedReason: '',
    };
  });
}

function getNextArtworkOrderFromSnapshot(snapshot = []) {
  const maxOrder = snapshot.reduce((currentMax, artwork) => {
    const value = Number(artwork?.order ?? 0);
    return Number.isFinite(value) && value > currentMax ? value : currentMax;
  }, 0);

  return maxOrder + 1;
}

export async function fetchOpenCallEvents() {
  if (!isFirebaseConfigured || !getOpenCallEventsCollectionRef()) {
    return [];
  }

  const snapshot = await getDocs(getOpenCallEventsCollectionRef());

  return sortOpenCallEvents(
    snapshot.docs.map((document) => normalizeOpenCallEventRecord({ id: document.id, ...document.data() }, document.id)),
  );
}

export async function createOpenCallEvent(eventData = {}) {
  if (!isFirebaseConfigured || !getOpenCallEventsCollectionRef()) {
    throw new Error('Firebase is not configured.');
  }

  const sanitizedEvent = sanitizeOpenCallEventInput(eventData, { includeDefaults: true });

  if (!sanitizedEvent.slug) {
    throw new Error('slug는 영문 소문자, 숫자, 하이픈만 사용할 수 있습니다.');
  }

  if (isReservedPathSegment(sanitizedEvent.slug)) {
    throw new Error('이 slug는 사용할 수 없습니다.');
  }

  if (!sanitizedEvent.label) {
    throw new Error('label이 필요합니다.');
  }

  if (!sanitizedEvent.title) {
    throw new Error('title이 필요합니다.');
  }

  const eventId = buildOpenCallEventId(sanitizedEvent.slug);
  if (!eventId) {
    throw new Error('slug는 영문 소문자, 숫자, 하이픈만 사용할 수 있습니다.');
  }

  const collectionRef = getOpenCallEventsCollectionRef();
  const duplicateSlugSnapshot = await getDocs(query(collectionRef, where('slug', '==', sanitizedEvent.slug)));

  if (!duplicateSlugSnapshot.empty) {
    throw new Error('이미 같은 slug의 오픈콜이 존재합니다.');
  }

  const eventDocRef = doc(collectionRef, eventId);
  const existingEvent = await getDoc(eventDocRef);

  if (existingEvent.exists()) {
    throw new Error('이미 같은 eventId의 오픈콜이 존재합니다.');
  }

  const payload = {
    eventId,
    ...sanitizedEvent,
    isArchived: false,
    archivedAt: null,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  await setDoc(eventDocRef, payload);

  const now = new Date().toISOString();

  return {
    id: eventId,
    eventId,
    ...sanitizedEvent,
    isArchived: false,
    archivedAt: null,
    createdAt: now,
    updatedAt: now,
  };
}

export async function updateOpenCallEvent(eventId, updates = {}) {
  if (!isFirebaseConfigured || !getOpenCallEventsCollectionRef()) {
    throw new Error('Firebase is not configured.');
  }

  if (!eventId) {
    throw new Error('업데이트할 오픈콜 eventId가 필요합니다.');
  }

  const sanitizedUpdates = sanitizeOpenCallEventInput(updates);
  const updatePayload = {
    updatedAt: serverTimestamp(),
  };

  if (sanitizedUpdates.slug !== undefined) {
    if (!sanitizedUpdates.slug) {
      throw new Error('slug는 영문 소문자, 숫자, 하이픈만 사용할 수 있습니다.');
    }

    if (isReservedPathSegment(sanitizedUpdates.slug)) {
      throw new Error('이 slug는 사용할 수 없습니다.');
    }

    const duplicateSlugSnapshot = await getDocs(query(getOpenCallEventsCollectionRef(), where('slug', '==', sanitizedUpdates.slug)));
    const duplicatedEvent = duplicateSlugSnapshot.docs.find((document) => document.id !== eventId);

    if (duplicatedEvent) {
      throw new Error('이미 같은 slug의 오픈콜이 존재합니다.');
    }

    updatePayload.slug = sanitizedUpdates.slug;
  }

  if (sanitizedUpdates.label !== undefined) {
    updatePayload.label = sanitizedUpdates.label;
  }

  if (sanitizedUpdates.title !== undefined) {
    updatePayload.title = sanitizedUpdates.title;
  }

  if (sanitizedUpdates.titleEn !== undefined) {
    updatePayload.titleEn = sanitizedUpdates.titleEn;
  }

  if (sanitizedUpdates.description !== undefined) {
    updatePayload.description = sanitizedUpdates.description;
  }

  if (sanitizedUpdates.isPublished !== undefined) {
    updatePayload.isPublished = Boolean(sanitizedUpdates.isPublished);
  }

  if (sanitizedUpdates.order !== undefined) {
    if (!Number.isInteger(sanitizedUpdates.order) || sanitizedUpdates.order < 1) {
      throw new Error('order는 1 이상의 정수여야 합니다.');
    }

    updatePayload.order = sanitizedUpdates.order;
  }

  if (sanitizedUpdates.isArchived !== undefined) {
    updatePayload.isArchived = Boolean(sanitizedUpdates.isArchived);
  }

  if (sanitizedUpdates.archivedAt !== undefined) {
    updatePayload.archivedAt = sanitizedUpdates.archivedAt;
  }

  await updateDoc(doc(getOpenCallEventsCollectionRef(), eventId), updatePayload);

  const now = new Date().toISOString();
  const hasArchivedAt = Object.prototype.hasOwnProperty.call(sanitizedUpdates, 'archivedAt');
  const returnedArchivedAt =
    sanitizedUpdates.isArchived === true ? now : sanitizedUpdates.isArchived === false ? null : hasArchivedAt ? sanitizedUpdates.archivedAt : undefined;

  return {
    id: eventId,
    eventId,
    ...sanitizedUpdates,
    ...(returnedArchivedAt !== undefined ? { archivedAt: returnedArchivedAt } : {}),
    ...(sanitizedUpdates.isArchived !== undefined ? { isArchived: Boolean(sanitizedUpdates.isArchived) } : {}),
    updatedAt: now,
  };
}

export async function archiveOpenCallEvent(eventId) {
  return updateOpenCallEvent(eventId, {
    isArchived: true,
    archivedAt: serverTimestamp(),
  });
}

export async function restoreOpenCallEvent(eventId) {
  return updateOpenCallEvent(eventId, {
    isArchived: false,
    archivedAt: null,
  });
}

export async function loadOpenCallArtworks(eventId = DEFAULT_OPEN_CALL_EVENT_ID) {
  return {
    source: 'firebase',
    artworks: await fetchOpenCallArtworks(eventId),
  };
}

export async function fetchOpenCallArtworks(eventId = DEFAULT_OPEN_CALL_EVENT_ID) {
  if (!isFirebaseConfigured || !getArtworksCollectionRef(eventId)) {
    throw new Error('Firebase is not configured.');
  }

  const snapshot = await getDocs(getArtworksCollectionRef(eventId));
  return snapshot.docs
    .map((document, index) => normalizeArtworkRecord({ id: document.id, ...document.data() }, index))
    .sort(sortArtworkRecords);
}

export async function loadOpenCallResponses(eventId = DEFAULT_OPEN_CALL_EVENT_ID, { allowFallback = true } = {}) {
  if (!isFirebaseConfigured || !getResponsesCollectionRef(eventId)) {
    return {
      source: 'fallback',
      responses: buildFallbackResponses(),
    };
  }

  try {
    const snapshot = await getDocs(getResponsesCollectionRef(eventId));
    const responses = snapshot.docs.map((document) => normalizeResponseRecord({ ...document.data() }, document.id));

    return {
      source: 'firebase',
      responses,
    };
  } catch (error) {
    console.warn('[UNFRAME] Firestore responses load failed. Falling back to local data.', error);

    if (!allowFallback) {
      throw error;
    }

    return {
      source: 'fallback',
      responses: buildFallbackResponses(),
    };
  }
}

export async function submitOpenCallResponse(eventId = DEFAULT_OPEN_CALL_EVENT_ID, payload) {
  if (!isFirebaseConfigured || !getResponsesCollectionRef(eventId)) {
    throw new Error('Firebase is not configured.');
  }

  await addDoc(getResponsesCollectionRef(eventId), {
    ...payload,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
    isInvalidated: false,
    invalidatedAt: null,
    invalidatedReason: '',
  });
}

function createOpenCallResponseUpdateError(error, fallbackMessage) {
  const isPermissionDenied = error?.code === 'permission-denied';
  const message = isPermissionDenied
    ? 'Firestore 권한 문제로 응답 상태를 변경하지 못했습니다. 관리자 Google 계정과 Firestore Rules를 확인해주세요.'
    : fallbackMessage;

  const wrappedError = new Error(message);
  wrappedError.code = error?.code ?? 'unknown';
  wrappedError.originalError = error;
  return wrappedError;
}

async function updateOpenCallResponseStatus(eventId = DEFAULT_OPEN_CALL_EVENT_ID, responseId, updates = {}) {
  if (!isFirebaseConfigured || !getResponsesCollectionRef(eventId)) {
    throw new Error('Firebase is not configured.');
  }

  if (!responseId) {
    throw new Error('업데이트할 응답 ID가 필요합니다.');
  }

  try {
    await updateDoc(doc(getResponsesCollectionRef(eventId), responseId), {
      ...updates,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    console.error('[UNFRAME] Response status update failed.', error);
    throw createOpenCallResponseUpdateError(error, '응답 상태 변경 중 문제가 발생했습니다.');
  }
}

export async function invalidateOpenCallResponse(eventId = DEFAULT_OPEN_CALL_EVENT_ID, responseId, reason = '') {
  return updateOpenCallResponseStatus(eventId, responseId, {
    isInvalidated: true,
    invalidatedAt: serverTimestamp(),
    invalidatedReason: reason,
  });
}

export async function restoreOpenCallResponse(eventId = DEFAULT_OPEN_CALL_EVENT_ID, responseId) {
  return updateOpenCallResponseStatus(eventId, responseId, {
    isInvalidated: false,
    invalidatedAt: null,
    invalidatedReason: '',
  });
}

export async function updateOpenCallArtwork(eventId = DEFAULT_OPEN_CALL_EVENT_ID, artworkId, updates = {}) {
  if (!isFirebaseConfigured || !getArtworksCollectionRef(eventId)) {
    throw new Error('Firebase is not configured.');
  }

  if (!artworkId) {
    throw new Error('업데이트할 작품 ID가 필요합니다.');
  }

  const sanitizedUpdates = sanitizeArtworkInput(updates);
  const updateKeys = Object.keys(sanitizedUpdates);

  if (updateKeys.length === 0) {
    throw new Error('업데이트할 작품 필드가 없습니다.');
  }

  try {
    await updateDoc(doc(getArtworksCollectionRef(eventId), artworkId), {
      ...sanitizedUpdates,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    const isPermissionDenied = error?.code === 'permission-denied';
    const message = isPermissionDenied
      ? 'Firestore 권한 문제로 작품 정보를 수정하지 못했습니다. 관리자 Google 계정과 Firestore Rules를 확인해주세요.'
      : '작품 정보 수정 중 문제가 발생했습니다.';
    const wrappedError = new Error(message);
    wrappedError.code = error?.code ?? 'unknown';
    wrappedError.originalError = error;
    console.error('[UNFRAME] Artwork update failed.', error);
    throw wrappedError;
  }
}

function createOpenCallArtworkDeleteError(error) {
  const isPermissionDenied = error?.code === 'permission-denied';
  const message = isPermissionDenied
    ? 'Firestore 권한 문제로 작품을 삭제하지 못했습니다. 관리자 Google 계정과 Firestore Rules를 확인해주세요.'
    : '작품 삭제 중 문제가 발생했습니다.';

  const wrappedError = new Error(message);
  wrappedError.code = error?.code ?? 'unknown';
  wrappedError.originalError = error;
  return wrappedError;
}

export async function deleteOpenCallArtwork(eventId = DEFAULT_OPEN_CALL_EVENT_ID, artworkId) {
  if (!isFirebaseConfigured || !getArtworksCollectionRef(eventId)) {
    throw new Error('Firebase is not configured.');
  }

  if (!artworkId) {
    throw new Error('삭제할 작품 ID가 필요합니다.');
  }

  try {
    // TODO: Consider soft delete with isDeleted for long-term audit/history.
    // NOTE: This removes only the Firestore artwork document. ImgBB original images are not deleted here.
    await deleteDoc(doc(getArtworksCollectionRef(eventId), artworkId));
  } catch (error) {
    console.error('[UNFRAME] Artwork delete failed.', error);
    throw createOpenCallArtworkDeleteError(error);
  }
}

function getNextArtworkId(existingIds = []) {
  const numericIds = existingIds
    .map((id) => {
      const match = /^artwork-(\d{3})$/.exec(id);
      return match ? Number.parseInt(match[1], 10) : 0;
    })
    .filter((value) => Number.isFinite(value) && value > 0);

  const nextIndex = (numericIds.length > 0 ? Math.max(...numericIds) : 0) + 1;
  return `artwork-${String(nextIndex).padStart(3, '0')}`;
}

export async function createOpenCallArtwork(eventId = DEFAULT_OPEN_CALL_EVENT_ID, artworkData = {}) {
  if (!isFirebaseConfigured || !getArtworksCollectionRef(eventId)) {
    throw new Error('Firebase is not configured.');
  }

  const sanitizedArtwork = sanitizeArtworkInput(artworkData);

  if (!sanitizedArtwork.artist) {
    throw new Error('작가명이 필요합니다.');
  }

  if (!sanitizedArtwork.title) {
    throw new Error('작품명이 필요합니다.');
  }

  if (!sanitizedArtwork.image) {
    throw new Error('대표 이미지가 필요합니다.');
  }

  const snapshot = await getDocs(getArtworksCollectionRef(eventId));
  const existingIds = snapshot.docs.map((document) => document.id);
  const artworkId = getNextArtworkId(existingIds);
  const nextOrder = Number.isFinite(Number(sanitizedArtwork.order)) && Number(sanitizedArtwork.order) > 0
    ? Number(sanitizedArtwork.order)
    : getNextArtworkOrderFromSnapshot(snapshot.docs.map((document) => ({ id: document.id, ...document.data() })));
  const artworkPayload = {
    id: artworkId,
    order: nextOrder,
    ...sanitizedArtwork,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  await setDoc(doc(getArtworksCollectionRef(eventId), artworkId), artworkPayload);

  return {
    id: artworkId,
    ...sanitizedArtwork,
    artistName: sanitizedArtwork.artist,
    artworkTitle: sanitizedArtwork.title,
    medium: sanitizedArtwork.material,
    note: sanitizedArtwork.desc,
    imageUrl: sanitizedArtwork.image,
    order: nextOrder,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
}

export async function seedOpenCallArtworksToFirestore(eventId = DEFAULT_OPEN_CALL_EVENT_ID, artworks = initialArtworks) {
  if (!isFirebaseConfigured || !getArtworksCollectionRef(eventId)) {
    throw new Error('Firebase is not configured.');
  }

  const now = serverTimestamp();

  await Promise.all(
    cloneArtworks(artworks).map((artwork) =>
      setDoc(doc(getArtworksCollectionRef(eventId), artwork.id), {
        ...artwork,
        createdAt: now,
        updatedAt: now,
      }),
    ),
  );
}

export function getDefaultOpenCallEventId() {
  return getOpenCallBySlug(DEFAULT_OPEN_CALL_SLUG)?.eventId ?? DEFAULT_OPEN_CALL_EVENT_ID;
}

export function getNextArtworkOrder(artworks = []) {
  return getNextArtworkOrderFromSnapshot(Array.isArray(artworks) ? artworks : []);
}
