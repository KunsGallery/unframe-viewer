export const RESERVED_SLUGS = ['admin', 'open-call', 'api', 'assets', 'images'];
export const RESERVED_PATHS = RESERVED_SLUGS;

// Firestore openCallEvents is the source of truth for production.
// OPEN_CALL_EVENTS is kept as a local fallback/default seed reference.
export const OPEN_CALL_EVENTS = [
  {
    slug: 'afterimage',
    eventId: 'afterimage-2026',
    title: '잔상',
    titleEn: 'Afterimage',
    label: 'UNFRAME OPEN CALL 01',
    description: '설명보다 먼저 마음에 머무는 작품들이 있습니다.',
    isPublished: true,
    isArchived: false,
    archivedAt: null,
    order: 1,
  },
];

export const DEFAULT_OPEN_CALL_SLUG = OPEN_CALL_EVENTS[0]?.slug ?? 'afterimage';

function normalizeSortValue(value, fallback = '') {
  if (value === null || value === undefined) {
    return fallback;
  }

  return `${value}`;
}

export function sortOpenCallEvents(events = OPEN_CALL_EVENTS) {
  return [...(Array.isArray(events) ? events : OPEN_CALL_EVENTS)].sort((left, right) => {
    const leftOrder = Number(left.order ?? 0);
    const rightOrder = Number(right.order ?? 0);

    if (leftOrder !== rightOrder) {
      return leftOrder - rightOrder;
    }

    const leftCreatedAt = normalizeSortValue(left.createdAt);
    const rightCreatedAt = normalizeSortValue(right.createdAt);

    if (leftCreatedAt !== rightCreatedAt) {
      return rightCreatedAt.localeCompare(leftCreatedAt);
    }

    return normalizeSortValue(left.slug).localeCompare(normalizeSortValue(right.slug));
  });
}

export function isReservedPathSegment(segment) {
  return RESERVED_SLUGS.includes(segment);
}

export function normalizeOpenCallSlug(slug) {
  const normalized = (slug ?? '').trim().toLowerCase();

  return normalized && /^[a-z0-9-]+$/.test(normalized) && !isReservedPathSegment(normalized) ? normalized : '';
}

export function isValidOpenCallSlug(slug) {
  return Boolean(normalizeOpenCallSlug(slug));
}

export function buildOpenCallEventId(slug, year = new Date().getFullYear()) {
  const normalizedSlug = normalizeOpenCallSlug(slug);

  if (!normalizedSlug) {
    return '';
  }

  return `${normalizedSlug}-${year}`;
}

export function getOpenCallBySlug(slug, openCalls = OPEN_CALL_EVENTS) {
  const normalizedSlug = normalizeOpenCallSlug(slug);

  if (!normalizedSlug) {
    return null;
  }

  return sortOpenCallEvents(openCalls).find((event) => event.slug === normalizedSlug) ?? null;
}

export function getDefaultOpenCall(openCalls = OPEN_CALL_EVENTS) {
  const sortedEvents = sortOpenCallEvents(openCalls);

  return getOpenCallBySlug(DEFAULT_OPEN_CALL_SLUG, sortedEvents) ?? sortedEvents[0] ?? null;
}

export function getNextOpenCallOrder(openCalls = OPEN_CALL_EVENTS) {
  const events = Array.isArray(openCalls) ? openCalls : OPEN_CALL_EVENTS;
  const maxOrder = events.reduce((currentMax, event) => {
    const value = Number(event?.order ?? 0);
    return Number.isFinite(value) && value > currentMax ? value : currentMax;
  }, 0);

  return maxOrder + 1;
}

export function getOpenCallViewerPath(slug) {
  return `/${slug}`;
}

export function getOpenCallAdminPath(slug) {
  return `/admin/${slug}`;
}
