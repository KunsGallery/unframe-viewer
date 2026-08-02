import { useEffect, useMemo, useRef, useState } from 'react';
import AdminGate from './components/open-call/AdminGate';
import Toast from './components/open-call/Toast';
import OpenCallEventEditModal from './components/open-call/admin/OpenCallEventEditModal';
import OpenCallAfterimageAdmin from './views/open-call/OpenCallAfterimageAdmin';
import OpenCallAfterimagePage from './views/open-call/OpenCallAfterimagePage';
import OpenCallAdminHome from './views/open-call/OpenCallAdminHome';
import LiveParticipantPage from './views/live-session/LiveParticipantPage';
import LiveScreenPage from './views/live-session/LiveScreenPage';
import LiveSessionAdmin from './views/live-session/LiveSessionAdmin';
import LiveSessionAdminHome from './views/live-session/LiveSessionAdminHome';
import { isFirebaseConfigured } from './lib/firebase';
import {
  archiveOpenCallEvent,
  deleteOpenCallArtwork,
  fetchOpenCallArtworks,
  fetchOpenCallEvents,
  invalidateOpenCallResponse,
  loadOpenCallResponses,
  updateOpenCallEvent,
  restoreOpenCallResponse,
  restoreOpenCallEvent,
  submitOpenCallResponse,
} from './utils/openCallFirestore';
import {
  clearOpenCallSubmittedFlag,
  getOrCreateOpenCallClientId,
  isOpenCallSubmitted,
  setOpenCallSubmittedFlag,
} from './utils/openCallStorage';
import {
  DEFAULT_OPEN_CALL_SLUG,
  getDefaultOpenCall,
  getOpenCallBySlug,
  getOpenCallAdminPath,
  getOpenCallViewerPath,
  isReservedPathSegment,
  normalizeOpenCallSlug,
  OPEN_CALL_EVENTS,
  sortOpenCallEvents,
} from './config/openCallEvents';
import {
  getLiveSessionJoinPath,
  getLiveSessionScreenPath,
  normalizeLiveSessionCode,
} from './features/live-session/liveSessionModel';

function normalizePathname(pathname) {
  const withoutQuery = (pathname ?? '').split('?')[0].split('#')[0];
  const normalized = withoutQuery.replace(/\/+$/, '');

  return normalized || '/';
}

function resolveRoute(pathname, openCallEvents = OPEN_CALL_EVENTS, openCallEventsSource = 'fallback') {
  const normalized = normalizePathname(pathname);
  const segments = normalized.split('/').filter(Boolean);
  const fallbackDefaultOpenCall = openCallEventsSource === 'firestore' ? null : getDefaultOpenCall();
  const defaultOpenCall = getDefaultOpenCall(openCallEvents) ?? fallbackDefaultOpenCall;
  const defaultSlug = defaultOpenCall?.slug ?? DEFAULT_OPEN_CALL_SLUG;

  if (segments[0] === 'join' && segments.length === 2) {
    return {
      scope: 'live-participant',
      code: normalizeLiveSessionCode(segments[1]),
    };
  }

  if (segments[0] === 'screen' && segments.length === 2) {
    return {
      scope: 'live-screen',
      code: normalizeLiveSessionCode(segments[1]),
    };
  }

  if (normalized === '/admin/live') {
    return {
      scope: 'live-admin-home',
      code: '',
    };
  }

  if (segments[0] === 'admin' && segments[1] === 'live' && segments.length === 3) {
    return {
      scope: 'live-admin-detail',
      code: normalizeLiveSessionCode(segments[2]),
    };
  }

  if (normalized === '/') {
    return {
      scope: 'public',
      slug: defaultSlug,
      openCall: defaultOpenCall,
      isRoot: true,
    };
  }

  if (normalized === '/admin') {
    return {
      scope: 'admin-home',
      slug: defaultSlug,
      openCall: defaultOpenCall,
    };
  }

  if (normalized === '/admin/open-call-preview') {
    return {
      scope: 'admin-detail',
      slug: DEFAULT_OPEN_CALL_SLUG,
      openCall: getOpenCallBySlug(DEFAULT_OPEN_CALL_SLUG, openCallEvents) ?? fallbackDefaultOpenCall,
      isLegacy: true,
    };
  }

  if (segments[0] === 'admin' && segments.length === 2) {
    const slug = normalizeOpenCallSlug(segments[1]);
    if (slug) {
      const openCall = getOpenCallBySlug(slug, openCallEvents);
      if (openCall) {
        return {
          scope: 'admin-detail',
          slug,
          openCall,
        };
      }
    }

    return {
      scope: 'admin-home',
      slug: defaultSlug,
      openCall: defaultOpenCall,
      isFallback: true,
    };
  }

  if (segments[0] === 'open-call' && segments.length === 2) {
    const slug = normalizeOpenCallSlug(segments[1]);
    const openCall = slug ? getOpenCallBySlug(slug, openCallEvents) : null;

    if (openCall) {
      return {
        scope: 'public',
        slug,
        openCall,
        isLegacy: true,
      };
    }

    return {
      scope: 'public-not-found',
      slug: slug || DEFAULT_OPEN_CALL_SLUG,
      openCall: null,
      isLegacy: true,
    };
  }

  if (segments.length === 1) {
    const slug = normalizeOpenCallSlug(segments[0]);
    if (slug && !isReservedPathSegment(slug)) {
      const openCall = getOpenCallBySlug(slug, openCallEvents);
      if (openCall) {
        return {
          scope: 'public',
          slug,
          openCall,
        };
      }

      return {
        scope: 'public-not-found',
        slug,
        openCall: null,
      };
    }
  }

  return {
    scope: 'public-not-found',
    slug: DEFAULT_OPEN_CALL_SLUG,
    openCall: null,
    isFallback: true,
  };
}

function createLocalResponseRecord({ q1ArtworkId, q2ArtworkId, q3ArtworkId, reason, clientId, userAgent }) {
  const now = new Date().toISOString();

  return {
    id: `local-response-${Date.now()}`,
    q1ArtworkId,
    q2ArtworkId,
    q3ArtworkId,
    reason,
    clientId,
    createdAt: now,
    updatedAt: now,
    userAgent,
    isInvalidated: false,
    invalidatedAt: null,
    invalidatedReason: '',
  };
}

function sortArtworkList(artworksList) {
  return [...artworksList].sort((left, right) => {
    const leftOrder = Number(left.order ?? 0);
    const rightOrder = Number(right.order ?? 0);

    if (leftOrder !== rightOrder) {
      return leftOrder - rightOrder;
    }

    return (left.createdAt ?? '').localeCompare(right.createdAt ?? '');
  });
}

export default function App() {
  const [pathname, setPathname] = useState(() =>
    typeof window === 'undefined' ? '/' : normalizePathname(window.location.pathname),
  );
  const [openCallEvents, setOpenCallEvents] = useState(OPEN_CALL_EVENTS);
  const [openCallEventsLoading, setOpenCallEventsLoading] = useState(isFirebaseConfigured);
  const [openCallEventsReady, setOpenCallEventsReady] = useState(!isFirebaseConfigured);
  const [artworks, setArtworks] = useState([]);
  const [responses, setResponses] = useState([]);
  const [artworksLoading, setArtworksLoading] = useState(true);
  const [responsesLoading, setResponsesLoading] = useState(false);
  const [publicDataError, setPublicDataError] = useState(null);
  const [adminDataError, setAdminDataError] = useState(null);
  const [editingOpenCall, setEditingOpenCall] = useState(null);
  const [adminAuthState, setAdminAuthState] = useState({
    status: isFirebaseConfigured ? 'checking' : 'unavailable',
    user: null,
    message: isFirebaseConfigured ? '' : 'Firebase 환경변수가 설정되지 않아 관리자 인증을 사용할 수 없습니다.',
  });
  const [submittedBySlug, setSubmittedBySlug] = useState(() => ({
    [DEFAULT_OPEN_CALL_SLUG]: isOpenCallSubmitted(DEFAULT_OPEN_CALL_SLUG),
  }));
  const [toast, setToast] = useState(null);
  const toastTimerRef = useRef(null);

  const firebaseNotice = 'Firebase 설정이 완료되지 않았습니다. 운영 환경변수를 확인해주세요.';
  const [openCallEventsSource, setOpenCallEventsSource] = useState(isFirebaseConfigured ? 'loading' : 'fallback');
  const route = useMemo(
    () => resolveRoute(pathname, openCallEvents, openCallEventsSource === 'loading' ? 'fallback' : openCallEventsSource),
    [openCallEvents, openCallEventsSource, pathname],
  );
  const defaultOpenCall = useMemo(
    () => getDefaultOpenCall(openCallEvents) ?? (openCallEventsSource === 'firestore' ? null : getDefaultOpenCall()),
    [openCallEvents, openCallEventsSource],
  );
  const activeOpenCall =
    route.scope === 'public-not-found'
      ? null
      : route.openCall ?? defaultOpenCall ?? (openCallEventsSource === 'firestore' ? null : getDefaultOpenCall());
  const activeSlug = activeOpenCall?.slug ?? defaultOpenCall?.slug ?? DEFAULT_OPEN_CALL_SLUG;
  const activeEventId = activeOpenCall?.eventId ?? defaultOpenCall?.eventId ?? null;
  const submitted = Boolean(submittedBySlug[activeSlug]);
  const visibleArtworks = useMemo(
    () =>
      [...artworks]
        .filter((artwork) => artwork.isVisible !== false)
        .sort((left, right) => {
          const leftOrder = Number(left.order ?? 0);
          const rightOrder = Number(right.order ?? 0);

          return leftOrder - rightOrder;
        }),
    [artworks],
  );
  const isLiveRoute = route.scope.startsWith('live-');
  const isAdminRoute =
    route.scope === 'admin-home' ||
    route.scope === 'admin-detail' ||
    route.scope === 'live-admin-home' ||
    route.scope === 'live-admin-detail' ||
    route.scope === 'live-screen';

  useEffect(() => {
    let cancelled = false;

    const loadOpenCalls = async () => {
      setOpenCallEventsLoading(true);

      if (!isFirebaseConfigured) {
        if (cancelled) {
          return;
        }

        setOpenCallEvents(OPEN_CALL_EVENTS);
        setOpenCallEventsSource('fallback');
        setOpenCallEventsLoading(false);
        setOpenCallEventsReady(true);
        return;
      }

      try {
        const fetchedEvents = await fetchOpenCallEvents();
        if (cancelled) {
          return;
        }

        const nextEvents = fetchedEvents.length > 0 ? sortOpenCallEvents(fetchedEvents) : OPEN_CALL_EVENTS;
        setOpenCallEvents(nextEvents);
        setOpenCallEventsSource(fetchedEvents.length > 0 ? 'firestore' : 'fallback');
      } catch (error) {
        if (cancelled) {
          return;
        }

        console.warn('[UNFRAME] Open call event load failed. Falling back to local config.', error);
        setOpenCallEvents(OPEN_CALL_EVENTS);
        setOpenCallEventsSource('fallback');
      } finally {
        if (!cancelled) {
          setOpenCallEventsLoading(false);
          setOpenCallEventsReady(true);
        }
      }
    };

    loadOpenCalls().catch((error) => {
      if (cancelled) {
        return;
      }

      console.warn('[UNFRAME] Open call event load failed.', error);
      setOpenCallEvents(OPEN_CALL_EVENTS);
      setOpenCallEventsSource('fallback');
      setOpenCallEventsLoading(false);
      setOpenCallEventsReady(true);
    });

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!openCallEventsReady || typeof window === 'undefined') {
      return;
    }

    if (normalizePathname(window.location.pathname) !== '/') {
      return;
    }

    const nextDefaultSlug = defaultOpenCall?.slug ?? DEFAULT_OPEN_CALL_SLUG;
    const nextPath = getOpenCallViewerPath(nextDefaultSlug);

    window.history.replaceState({}, '', nextPath);
    setPathname(nextPath);
  }, [defaultOpenCall, openCallEventsReady]);

  useEffect(() => {
    if (submittedBySlug[activeSlug] === undefined) {
      setSubmittedBySlug((current) => ({
        ...current,
        [activeSlug]: isOpenCallSubmitted(activeSlug),
      }));
    }
  }, [activeSlug, submittedBySlug]);

  useEffect(() => {
    let cancelled = false;

    const loadPublicArtworks = async () => {
      if (!openCallEventsReady || route.scope === 'admin-home' || route.scope === 'public-not-found' || isLiveRoute) {
        setArtworks([]);
        setArtworksLoading(false);
        setPublicDataError(null);
        return;
      }

      if (route.scope === 'public' && activeOpenCall?.isPublished === false) {
        setArtworks([]);
        setArtworksLoading(false);
        setPublicDataError(null);
        return;
      }

      if (!activeEventId) {
        setArtworks([]);
        setArtworksLoading(false);
        setPublicDataError(route.scope === 'public' ? '존재하지 않는 오픈콜 프리뷰입니다.' : null);
        return;
      }

      setArtworksLoading(true);
      setPublicDataError(null);

      if (!isFirebaseConfigured) {
        if (cancelled) {
          return;
        }

        setArtworks([]);
        setArtworksLoading(false);
        setPublicDataError('Firebase 설정이 완료되지 않았습니다. 운영 환경변수를 확인해주세요.');
        return;
      }

      try {
        const nextArtworks = await fetchOpenCallArtworks(activeEventId);

        if (cancelled) {
          return;
        }

        setArtworks(nextArtworks);
        setPublicDataError(null);
      } catch (error) {
        if (cancelled) {
          return;
        }

        console.warn('[UNFRAME] Public artwork load failed.', error);
        setArtworks([]);

        if (error?.code === 'permission-denied') {
          setPublicDataError('공개 프리뷰를 불러올 권한이 없습니다. Firestore Rules와 공개 읽기 권한을 확인해주세요.');
        } else {
          setPublicDataError('공개 프리뷰 데이터를 불러오지 못했습니다.');
        }
      } finally {
        if (!cancelled) {
          setArtworksLoading(false);
        }
      }
    };

    loadPublicArtworks().catch((error) => {
      if (cancelled) {
        return;
      }

      console.warn('[UNFRAME] Public artwork load failed.', error);
      setArtworks([]);
      setArtworksLoading(false);
      setPublicDataError('데이터를 불러오지 못했습니다.');
    });

    return () => {
      cancelled = true;
    };
  }, [activeEventId, activeOpenCall?.isPublished, isLiveRoute, openCallEventsReady, route.scope]);

  useEffect(() => {
    let cancelled = false;

    const loadAdminResponses = async () => {
      if (route.scope !== 'admin-detail' || adminAuthState.status !== 'allowed' || !activeEventId) {
        setResponses([]);
        setResponsesLoading(false);
        setAdminDataError(null);
        return;
      }

      setResponses([]);
      setResponsesLoading(true);
      setAdminDataError(null);

      try {
        // TODO: Public production rules should not allow open read access to responses.
        // Replace admin gate with Firebase Auth and restrict response reads to admin users.
        const responsesResult = await loadOpenCallResponses(activeEventId, { allowFallback: false });

        if (cancelled) {
          return;
        }

        setResponses(responsesResult.responses);
        setResponsesLoading(false);
      } catch (error) {
        if (cancelled) {
          return;
        }

        console.warn('[UNFRAME] Admin response load failed.', error);
        setResponses([]);
        setResponsesLoading(false);

        if (error?.code === 'permission-denied') {
          setAdminDataError('관리자 권한으로 responses를 읽을 수 없습니다. Google 로그인 계정과 Firestore Rules를 확인해주세요.');
          return;
        }

        setAdminDataError('관리자 responses를 불러오지 못했습니다.');
      }
    };

    loadAdminResponses();

    return () => {
      cancelled = true;
    };
  }, [activeEventId, adminAuthState.status, route.scope]);

  useEffect(() => {
    const onPopState = () => {
      const currentPathname = normalizePathname(window.location.pathname);
      setPathname(currentPathname || '/');
    };

    const onStorage = () => {
      setSubmittedBySlug((current) => ({
        ...current,
        [activeSlug]: isOpenCallSubmitted(activeSlug),
      }));
    };

    window.addEventListener('popstate', onPopState);
    window.addEventListener('storage', onStorage);

    return () => {
      window.removeEventListener('popstate', onPopState);
      window.removeEventListener('storage', onStorage);
    };
  }, [activeSlug]);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  const navigate = (nextPath) => {
    const nextPathname = normalizePathname(nextPath);

    if (nextPathname === pathname) {
      return;
    }

    window.history.pushState({}, '', nextPathname);
    setPathname(nextPathname);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const notify = (message, type = 'info') => {
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }

    setToast({ message, type, id: Date.now() });
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
    }, 2800);
  };

  const setOpenCallSubmittedState = (slug) => {
    setOpenCallSubmittedFlag(true, slug);
    setSubmittedBySlug((current) => ({
      ...current,
      [slug]: true,
    }));
  };

  const handleSubmit = async ({ selection, reason }) => {
    if (!activeEventId) {
      return {
        ok: false,
        message: '존재하지 않는 오픈콜 프리뷰입니다.',
      };
    }

    if (submitted) {
      return {
        ok: false,
        message: '이미 잔상이 기록되었습니다.',
      };
    }

    const q1Artwork = artworks.find((artwork) => artwork.id === selection.q1);
    const q2Artwork = artworks.find((artwork) => artwork.id === selection.q2);
    const q3Artwork = artworks.find((artwork) => artwork.id === selection.q3);

    if (!q1Artwork || !q2Artwork || !q3Artwork) {
      return {
        ok: false,
        message: '3개의 선택 항목을 모두 채워주세요.',
      };
    }

    const trimmedReason = reason.trim();
    const payload = {
      q1ArtworkId: selection.q1,
      q2ArtworkId: selection.q2,
      q3ArtworkId: selection.q3,
      reason: trimmedReason,
      clientId: getOrCreateOpenCallClientId(activeSlug),
      userAgent: typeof navigator !== 'undefined' ? navigator.userAgent : '',
      isInvalidated: false,
      invalidatedAt: null,
      invalidatedReason: '',
    };

    try {
      if (isFirebaseConfigured) {
        await submitOpenCallResponse(activeEventId, payload);
      }

      setResponses((current) => [...current, createLocalResponseRecord(payload)]);
      setOpenCallSubmittedState(activeSlug);
      return { ok: true };
    } catch (error) {
      console.warn('[UNFRAME] Open call submission failed.', error);

      return {
        ok: false,
        message: '잔상 기록 중 문제가 발생했습니다. 잠시 후 다시 시도해주세요.',
      };
    }
  };

  const handleClearLocalSubmission = () => {
    clearOpenCallSubmittedFlag(activeSlug);
    setSubmittedBySlug((current) => ({
      ...current,
      [activeSlug]: false,
    }));
    notify('로컬 제출 상태가 초기화되었습니다.', 'success');
  };

  const handleArtworkUpdated = (artworkId, updates) => {
    setArtworks((current) =>
      sortArtworkList(
        current.map((artwork) =>
          artwork.id === artworkId
            ? {
                ...artwork,
                ...updates,
              }
            : artwork,
        ),
      ),
    );
  };

  const handleArtworkDeleted = async (artworkId) => {
    if (!activeEventId) {
      throw new Error('삭제할 오픈콜 정보가 없습니다.');
    }

    await deleteOpenCallArtwork(activeEventId, artworkId);

    setArtworks((current) => current.filter((artwork) => artwork.id !== artworkId));
  };

  const handleArtworkCreated = (artwork) => {
    setArtworks((current) => sortArtworkList([...current.filter((item) => item.id !== artwork.id), artwork]));
  };

  const handleOpenCallCreated = (createdEvent) => {
    setOpenCallEvents((current) =>
      sortOpenCallEvents([...current.filter((event) => event.eventId !== createdEvent.eventId), createdEvent]),
    );
    navigate(getOpenCallAdminPath(createdEvent.slug));
  };

  const handleOpenCallEditOpen = (event) => {
    setEditingOpenCall(event ?? null);
  };

  const handleOpenCallUpdated = async ({ eventId, updates }) => {
    const updatedEvent = await updateOpenCallEvent(eventId, updates);

    setOpenCallEvents((current) =>
      sortOpenCallEvents(
        current.map((event) =>
          event.eventId === updatedEvent.eventId
            ? {
                ...event,
                ...updatedEvent,
              }
            : event,
        ),
      ),
    );

    if (editingOpenCall?.eventId === eventId) {
      setEditingOpenCall((current) =>
        current && current.eventId === eventId
          ? {
              ...current,
              ...updatedEvent,
            }
          : current,
      );
    }

    notify('오픈콜 정보가 수정되었습니다.', 'success');
    return updatedEvent;
  };

  const handleOpenCallArchived = async (eventId) => {
    const updatedEvent = await archiveOpenCallEvent(eventId);

    setOpenCallEvents((current) =>
      sortOpenCallEvents(
        current.map((event) =>
          event.eventId === updatedEvent.eventId
            ? {
                ...event,
                ...updatedEvent,
              }
            : event,
        ),
      ),
    );

    if (editingOpenCall?.eventId === eventId) {
      setEditingOpenCall((current) =>
        current && current.eventId === eventId
          ? {
              ...current,
              ...updatedEvent,
            }
          : current,
      );
    }

    return updatedEvent;
  };

  const handleOpenCallRestored = async (eventId) => {
    const updatedEvent = await restoreOpenCallEvent(eventId);

    setOpenCallEvents((current) =>
      sortOpenCallEvents(
        current.map((event) =>
          event.eventId === updatedEvent.eventId
            ? {
                ...event,
                ...updatedEvent,
              }
            : event,
        ),
      ),
    );

    if (editingOpenCall?.eventId === eventId) {
      setEditingOpenCall((current) =>
        current && current.eventId === eventId
          ? {
              ...current,
              ...updatedEvent,
            }
          : current,
      );
    }

    return updatedEvent;
  };

  const handleResponseUpdated = async (responseId, updates = {}) => {
    if (!activeEventId) {
      throw new Error('업데이트할 오픈콜 정보가 없습니다.');
    }

    let updatedResponse = null;

    if (updates.isInvalidated === true) {
      updatedResponse = await invalidateOpenCallResponse(activeEventId, responseId, updates.invalidatedReason ?? '');
    } else if (updates.isInvalidated === false) {
      updatedResponse = await restoreOpenCallResponse(activeEventId, responseId);
    } else {
      throw new Error('응답 상태 변경 유형이 올바르지 않습니다.');
    }

    setResponses((current) =>
      current.map((response) =>
        response.id === updatedResponse.id
          ? {
              ...response,
              ...updatedResponse,
            }
          : response,
      ),
    );

    return updatedResponse;
  };

  const handleCloseOpenCallEditModal = () => {
    setEditingOpenCall(null);
  };

  const dataLoading = isLiveRoute ? false : openCallEventsLoading || artworksLoading;
  const dataError = route.scope === 'admin-detail' ? adminDataError : publicDataError;

  if (route.scope === 'live-participant') {
    return <LiveParticipantPage code={route.code} />;
  }

  if (route.scope === 'live-screen') {
    return (
      <AdminGate
        firebaseConfigured={isFirebaseConfigured}
        onBackToPreview={() => navigate(getLiveSessionJoinPath(route.code))}
        backLabel="참여 화면으로 이동"
        onAuthStatusChange={setAdminAuthState}
      >
        <LiveScreenPage code={route.code} />
      </AdminGate>
    );
  }

  return (
    <div className="app-shell">
      <header className="topbar">
        <button
          type="button"
          className="brand-mark"
          onClick={() =>
            navigate(isLiveRoute ? '/admin/live' : getOpenCallViewerPath(defaultOpenCall?.slug ?? DEFAULT_OPEN_CALL_SLUG))
          }
        >
          <span className="english-serif">UNFRAME</span>
          <span>{isLiveRoute ? 'LIVE SESSION' : defaultOpenCall?.label ?? 'OPEN CALL 01'}</span>
        </button>

        {isAdminRoute ? (
          <nav className="topnav" aria-label="페이지 전환">
            <button
              type="button"
              className={`topnav__item ${route.scope === 'admin-home' ? 'is-active' : ''}`}
              onClick={() => navigate('/admin')}
            >
              ADMIN
            </button>
            <button
              type="button"
              className={`topnav__item ${route.scope === 'live-admin-home' || route.scope === 'live-admin-detail' ? 'is-active' : ''}`}
              onClick={() => navigate('/admin/live')}
            >
              LIVE
            </button>
            {route.scope === 'admin-detail' ? (
              <button type="button" className="topnav__item is-active" onClick={() => navigate(getOpenCallAdminPath(activeSlug))}>DETAIL</button>
            ) : null}
            {route.scope === 'admin-detail' ? (
              <button type="button" className="topnav__item" onClick={() => navigate(getOpenCallViewerPath(activeSlug))}>PREVIEW</button>
            ) : null}
            {route.scope === 'live-admin-detail' ? (
              <button type="button" className="topnav__item" onClick={() => navigate(getLiveSessionScreenPath(route.code))}>SCREEN</button>
            ) : null}
          </nav>
        ) : (
          <nav className="topnav" aria-label="페이지 전환">
            <button type="button" className="topnav__item is-active" onClick={() => navigate(getOpenCallViewerPath(activeSlug))}>
              PREVIEW
            </button>
            <button type="button" className="topnav__item" onClick={() => navigate('/admin')}>
              ADMIN
            </button>
          </nav>
        )}
      </header>

      <main className="app-main">
        {dataLoading ? (
          <div className="status-banner">
            <p className="status-banner__title">데이터를 불러오는 중입니다.</p>
            <p className="status-banner__copy">잠시만 기다려 주세요.</p>
          </div>
        ) : isAdminRoute ? (
          <AdminGate
            firebaseConfigured={isFirebaseConfigured}
            onBackToPreview={() =>
              navigate(
                route.scope === 'live-admin-detail'
                  ? getLiveSessionJoinPath(route.code)
                  : route.scope === 'live-admin-home'
                    ? '/admin'
                    : getOpenCallViewerPath(activeSlug),
              )
            }
            backLabel={route.scope === 'live-admin-detail' ? '참여 화면으로 이동' : route.scope === 'live-admin-home' ? '오픈콜 관리로 이동' : '프리뷰로 이동'}
            onAuthStatusChange={setAdminAuthState}
          >
            {({ currentUserLabel, onLogout }) =>
              route.scope === 'admin-home' ? (
                <OpenCallAdminHome
                  openCalls={openCallEvents}
                  onNavigate={navigate}
                  onEventCreated={handleOpenCallCreated}
                  onEditOpenCall={handleOpenCallEditOpen}
                  onArchiveOpenCall={handleOpenCallArchived}
                  onRestoreOpenCall={handleOpenCallRestored}
                  notify={notify}
                />
              ) : route.scope === 'live-admin-home' ? (
                <LiveSessionAdminHome
                  openCalls={openCallEvents}
                  onNavigate={navigate}
                  notify={notify}
                />
              ) : route.scope === 'live-admin-detail' ? (
                <LiveSessionAdmin
                  code={route.code}
                  onNavigate={navigate}
                  notify={notify}
                />
              ) : (
                <OpenCallAfterimageAdmin
                  openCall={activeOpenCall}
                  eventId={activeEventId}
                  openCallSlug={activeSlug}
                  artworks={artworks}
                  responses={responses}
                  submitted={submitted}
                  dataError={dataError}
                  firebaseConfigured={isFirebaseConfigured}
                  firebaseNotice={firebaseNotice}
                  adminUserLabel={currentUserLabel}
                  responsesLoading={responsesLoading}
                  onLogout={onLogout}
                  onClearLocalSubmission={handleClearLocalSubmission}
                  onNavigate={navigate}
                  onEditOpenCall={handleOpenCallEditOpen}
                  onArchiveOpenCall={handleOpenCallArchived}
                  onRestoreOpenCall={handleOpenCallRestored}
                  onResponseUpdated={handleResponseUpdated}
                  onArtworkCreated={handleArtworkCreated}
                  onArtworkUpdated={handleArtworkUpdated}
                  onArtworkDeleted={handleArtworkDeleted}
                  notify={notify}
                />
              )
            }
          </AdminGate>
        ) : (
          <OpenCallAfterimagePage
            openCall={activeOpenCall}
            artworks={visibleArtworks}
            submitted={submitted}
            dataError={dataError}
            onSubmit={handleSubmit}
            notify={notify}
          />
        )}
      </main>

      <footer className="site-footer">
        <p>
          {isLiveRoute
            ? `UNFRAME LIVE${route.code ? ` · ${route.code}` : ''} / Admin Hub`
            : `${defaultOpenCall?.label ?? 'UNFRAME OPEN CALL 01'} ${defaultOpenCall ? `《${defaultOpenCall.title}》` : ''} / ${
                isAdminRoute ? 'Admin Hub' : route.scope === 'public-not-found' ? 'Preview Not Found' : 'Preview Archive'
              }`}
        </p>
      </footer>

      <OpenCallEventEditModal
        event={editingOpenCall}
        isOpen={Boolean(editingOpenCall)}
        onClose={handleCloseOpenCallEditModal}
        onSave={handleOpenCallUpdated}
        notify={notify}
      />

      <Toast toast={toast} />
    </div>
  );
}
