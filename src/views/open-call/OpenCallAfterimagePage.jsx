import { useEffect, useMemo, useState } from 'react';
import { selectionCategories } from '../../data/openCallAfterimageMockData';
import ArtworkDetailModal from '../../components/open-call/ArtworkDetailModal';
import ArtworkGrid from '../../components/open-call/ArtworkGrid';
import SelectionBar from '../../components/open-call/SelectionBar';
import SubmissionModal from '../../components/open-call/SubmissionModal';
import CompleteModal from '../../components/open-call/CompleteModal';
import { DEFAULT_OPEN_CALL_SLUG, getDefaultOpenCall } from '../../config/openCallEvents';

const emptySelection = {
  q1: null,
  q2: null,
  q3: null,
};

export default function OpenCallAfterimagePage({
  openCall = getDefaultOpenCall(),
  artworks,
  submitted,
  dataError,
  onSubmit,
  notify,
}) {
  const [selection, setSelection] = useState(emptySelection);
  const [openArtwork, setOpenArtwork] = useState(null);
  const [isSubmissionOpen, setIsSubmissionOpen] = useState(false);
  const [isCompleteOpen, setIsCompleteOpen] = useState(false);

  const isNotFound = !openCall;
  const isPublished = openCall?.isPublished !== false;
  const isArchived = openCall?.isArchived === true;
  const artworksById = useMemo(() => new Map(artworks.map((artwork) => [artwork.id, artwork])), [artworks]);
  const selectedCount = Object.values(selection).filter(Boolean).length;
  const hasAnySelection = selectedCount > 0;
  const isDetailModalOpen = Boolean(openArtwork);
  const isReadyToSubmit = Boolean(selection.q1 && selection.q2 && selection.q3);
  const isAnyModalOpen = isDetailModalOpen || isSubmissionOpen || isCompleteOpen;
  const heroTitle = openCall ? `《${openCall.title ?? ''}》 ${openCall.titleEn ?? ''}`.trim() : '존재하지 않는 오픈콜 프리뷰입니다.';
  const heroLede = isNotFound
    ? '요청하신 slug에 해당하는 오픈콜을 찾지 못했습니다.'
    : !isPublished
      ? '아직 공개되지 않은 오픈콜입니다.'
      : `설명보다 먼저 마음에 머무는 작품들이 있습니다.

공모 1차 프리뷰에 오른 작품들을 천천히 감상하시고,
당신에게 가장 오래 남은 시선과 잔상을 기록해 주세요.

이 기록은 순위 경쟁이 아닌,
작품이 관람자에게 닿은 방식에 대한 반응으로 남습니다.`;

  useEffect(() => {
    if (submitted) {
      setSelection(emptySelection);
      setIsSubmissionOpen(false);
    }
  }, [submitted]);

  const handleToggleCategory = (categoryKey, artworkId) => {
    if (submitted) {
      notify('이미 잔상이 기록되어 선택을 바꿀 수 없습니다.');
      return;
    }

    setSelection((current) => {
      const nextValue = current[categoryKey] === artworkId ? null : artworkId;
      return {
        ...current,
        [categoryKey]: nextValue,
      };
    });
  };

  const handleSubmit = async (reason) => {
    let result = null;

    try {
      result = await onSubmit({ selection, reason });
    } catch {
      result = null;
    }

    if (!result || !result.ok) {
      notify(result?.message ?? '잔상 기록 중 문제가 발생했습니다.');
      return;
    }

    setIsSubmissionOpen(false);
    setOpenArtwork(null);
    setSelection(emptySelection);
    setIsCompleteOpen(true);
    notify('당신의 잔상이 기록되었습니다.');
  };

  const handleOpenSubmissionModal = () => {
    if (!isReadyToSubmit) {
      notify('3개의 항목을 모두 선택한 뒤 기록할 수 있습니다.');
      return;
    }

    setIsSubmissionOpen(true);
  };

  return (
    <div className="page-shell">
      <section className="hero-panel">
        <div className="hero-panel__copy">
          <p className="hero-panel__eyebrow english-serif">{openCall?.label ?? 'UNFRAME OPEN CALL 01'}</p>
          {isArchived && isPublished ? <p className="hero-panel__badge">지난 오픈콜</p> : null}
          <h1 className="hero-panel__title serif-title">{heroTitle}</h1>
          <p className="hero-panel__lede">{heroLede}</p>
          <p className="hero-panel__note">
            ※ 동일 사용자의 반복 제출은 집계에서 제외될 수 있습니다.
          </p>
        </div>

        <div className="hero-panel__aside">
          <div className="hero-card">
            <p className="section-kicker">관람자 안내</p>
            <div className="hero-card__numbers">
              <div>
                <strong>{artworks.length}</strong>
                <span>선정작</span>
              </div>
              <div>
                <strong>{selectedCount}</strong>
                <span>현재 선택</span>
              </div>
              <div>
                <strong>3</strong>
                <span>기록 기준</span>
              </div>
            </div>
            <p className="hero-card__copy">
              {selectionCategories.q1.shortLabel}, {selectionCategories.q2.shortLabel}, {selectionCategories.q3.shortLabel}을 기준으로, 작품이
              남긴 감각을 정리해 주세요.
            </p>
          </div>

          {dataError ? (
            <div className="status-banner status-banner--warning">
              <p className="status-banner__title">프리뷰 상태 안내</p>
              <p className="status-banner__copy">{dataError}</p>
            </div>
          ) : isNotFound ? (
            <div className="status-banner status-banner--warning">
              <p className="status-banner__title">존재하지 않는 오픈콜 프리뷰입니다.</p>
              <p className="status-banner__copy">요청하신 slug에 해당하는 오픈콜을 찾지 못했습니다.</p>
            </div>
          ) : !isPublished ? (
            <div className="status-banner status-banner--warning">
              <p className="status-banner__title">아직 공개되지 않은 오픈콜입니다.</p>
              <p className="status-banner__copy">프리뷰가 공개되면 이곳에서 작품을 확인하실 수 있습니다.</p>
            </div>
          ) : null}

          {submitted ? (
            <div className="status-banner">
              <p className="status-banner__title">이미 잔상이 기록되었습니다.</p>
              <p className="status-banner__copy">참여해주셔서 감사합니다.</p>
            </div>
          ) : null}
        </div>
      </section>

      {isNotFound || !isPublished ? null : dataError ? null : artworks.length === 0 ? (
        <div className="empty-state">
          <p className="empty-state__title">아직 공개된 프리뷰 작품이 없습니다.</p>
          <p className="empty-state__copy">
            1차 심사가 완료되면,
            {'\n'}
            이곳에서 선정 작품의 잔상을 먼저 만나보실 수 있습니다.
            {'\n'}
            조금만 기다려 주세요.
          </p>
        </div>
      ) : (
        <ArtworkGrid artworks={artworks} selection={selection} onOpenArtwork={setOpenArtwork} />
      )}

      {!isNotFound && isPublished && artworks.length > 0 && !isAnyModalOpen && ((hasAnySelection && !submitted) || submitted) ? (
        <SelectionBar
          artworksById={artworksById}
          selection={selection}
          submitted={submitted}
          onOpenSubmission={handleOpenSubmissionModal}
        />
      ) : null}

      {!isNotFound && isPublished && openArtwork ? (
        <ArtworkDetailModal
          artwork={openArtwork}
          userPicks={selection}
          artworksById={artworksById}
          selectedCount={selectedCount}
          isReadyToSubmit={isReadyToSubmit}
          onOpenSubmissionModal={handleOpenSubmissionModal}
          submitted={submitted}
          onClose={() => setOpenArtwork(null)}
          onToggleCategory={handleToggleCategory}
        />
      ) : null}

      {!isNotFound && isPublished && isSubmissionOpen ? (
        <SubmissionModal
          artworksById={artworksById}
          selection={selection}
          onClose={() => setIsSubmissionOpen(false)}
          onSubmit={handleSubmit}
        />
      ) : null}

      {!isNotFound && isPublished && isCompleteOpen ? <CompleteModal onClose={() => setIsCompleteOpen(false)} /> : null}
    </div>
  );
}
