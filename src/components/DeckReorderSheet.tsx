import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  DndContext,
  DragEndEvent,
  DragOverlay,
  DragStartEvent,
  KeyboardSensor,
  MouseSensor,
  TouchSensor,
  closestCenter,
  useSensor,
  useSensors,
} from '@dnd-kit/core';
import {
  SortableContext,
  arrayMove,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { ArrowLeft, GripVertical } from 'lucide-react';
import { DeckCardItem, DeckKind } from '../data/decks';
import { getWhiskerPalette } from '../data/palettes';

function getCardExcerpt(card: DeckCardItem, kind: DeckKind): {
  title: string;
  secondary: string;
} {
  if (kind === 'this-or-that') {
    const optA = card.optionA?.trim() || 'Option A';
    const optB = card.optionB?.trim() || 'Option B';
    return {
      title: card.frontTeaser?.trim() || card.question,
      secondary: `${optA}  ·  ${optB}`,
    };
  }
  return {
    title: card.frontTeaser?.trim() || card.question,
    secondary: card.question?.trim() || card.followUp?.trim() || '',
  };
}

interface WalletCardVisualProps {
  card: DeckCardItem;
  index: number;
  kind: DeckKind;
  isCurrent: boolean;
  isOverlay?: boolean;
  isGhost?: boolean;
}

const WalletCardVisual: React.FC<WalletCardVisualProps> = ({
  card,
  index,
  kind,
  isCurrent,
  isOverlay = false,
  isGhost = false,
}) => {
  const palette = getWhiskerPalette(card.tone);
  const accentColor = palette.accent;
  const { title, secondary } = getCardExcerpt(card, kind);
  const numberLabel = String(index + 1).padStart(2, '0');
  const kicker =
    kind === 'challenges' && card.challengeCategory
      ? `${card.frontLabel} · ${card.challengeCategory}`
      : card.frontLabel;

  return (
    <div
      className={`relative rounded-2xl border px-4 py-3.5 sm:px-5 sm:py-4 transition-shadow select-none ${
        isOverlay
          ? 'border-[#2E2925]/25 shadow-[0_22px_40px_-14px_rgba(46,41,37,0.28)] scale-[1.02] rotate-[0.6deg]'
          : isCurrent
            ? 'border-[#2E2925]/25 shadow-[0_8px_20px_-12px_rgba(46,41,37,0.2)]'
            : 'border-[#3A322C]/14 shadow-[0_6px_16px_-12px_rgba(46,41,37,0.16)]'
      } ${isGhost ? 'opacity-30' : ''}`}
      style={{ backgroundColor: palette.cardBg, borderColor: palette.border }}
    >
      {/* Miniature top washi-tape tab matching the real deck card */}
      <span
        aria-hidden="true"
        className="washi-tape pointer-events-none absolute -top-2 left-1/2 -translate-x-1/2 w-12 h-3 rounded-[2px] -rotate-1"
        style={{ backgroundColor: palette.tapeRgba }}
      />

      {/* Subtle layered wallet card notch line */}
      <div className="flex items-center gap-3.5">
        {/* Card Index & Miniature Emblem */}
        <div className="flex flex-col items-center justify-center w-9 shrink-0">
          <span
            className="text-xs font-semibold tabular-nums"
            style={{ color: accentColor }}
          >
            {numberLabel}
          </span>
          <span
            aria-hidden="true"
            className="text-xs leading-none mt-1"
            style={{ color: accentColor }}
          >
            ✦
          </span>
        </div>

        {/* Card Preview Content */}
        <div className="min-w-0 flex-1 text-left">
          <p className="text-[11px] font-medium text-[#7B7167] truncate">
            {kicker}
          </p>
          <p
            className="mt-0.5 text-base sm:text-[1.05rem] font-medium text-[#2E2925] leading-snug truncate"
            style={{ fontFamily: 'var(--font-serif-story)' }}
          >
            {title}
          </p>
          {secondary && secondary !== title && (
            <p className="mt-0.5 text-xs text-[#645B53] truncate">{secondary}</p>
          )}
        </div>

        {/* Drag Handle Affordance */}
        <span
          aria-hidden="true"
          className="inline-flex items-center justify-center w-9 h-9 -mr-1 rounded-xl text-[#8C8278] group-hover:text-[#2E2925] touch-none shrink-0"
        >
          <GripVertical className="w-4 h-4" />
        </span>
      </div>
    </div>
  );
};

interface SortableWalletCardProps {
  card: DeckCardItem;
  index: number;
  kind: DeckKind;
  isCurrent: boolean;
}

const SortableWalletCard: React.FC<SortableWalletCardProps> = ({
  card,
  index,
  kind,
  isCurrent,
}) => {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: card.id });

  const style: React.CSSProperties = {
    transform: CSS.Transform.toString(transform),
    transition,
    touchAction: isDragging ? 'none' : 'pan-y',
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      data-wallet-card={String(index + 1).padStart(2, '0')}
      data-card-id={card.id}
      className="group relative cursor-grab active:cursor-grabbing rounded-2xl"
      {...attributes}
      {...listeners}
    >
      <WalletCardVisual
        card={card}
        index={index}
        kind={kind}
        isCurrent={isCurrent}
        isGhost={isDragging}
      />
    </div>
  );
};

export interface DeckReorderSheetProps {
  open: boolean;
  deckTitle: string;
  deckKind: DeckKind;
  cards: DeckCardItem[];
  activeCardId?: string;
  onCancel: () => void;
  onDone: (reorderedCards: DeckCardItem[]) => void;
}

/**
 * Dedicated wallet-style card reordering screen (Edit mode only).
 * Supports press-and-hold touch drag on mobile, mouse drag on desktop,
 * keyboard sorting, and natural edge auto-scrolling.
 */
export const DeckReorderSheet: React.FC<DeckReorderSheetProps> = ({
  open,
  deckTitle,
  deckKind,
  cards,
  activeCardId,
  onCancel,
  onDone,
}) => {
  const [draftCards, setDraftCards] = useState<DeckCardItem[]>(() =>
    cards.map((c) => ({ ...c }))
  );
  const [draggingId, setDraggingId] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setDraftCards(cards.map((c) => ({ ...c })));
      setDraggingId(null);
    }
  }, [open, cards]);

  // Lock background page scroll while the wallet reorder view is open
  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [open]);

  // Escape discards uncommitted changes when not mid-drag
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !draggingId) {
        onCancel();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, draggingId, onCancel]);

  const sensors = useSensors(
    useSensor(MouseSensor, {
      activationConstraint: { distance: 5 },
    }),
    useSensor(TouchSensor, {
      activationConstraint: { delay: 180, tolerance: 8 },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  if (!open || typeof document === 'undefined') return null;

  const handleDragStart = (event: DragStartEvent) => {
    setDraggingId(String(event.active.id));
  };

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    setDraggingId(null);
    if (!over || active.id === over.id) return;

    setDraftCards((prev) => {
      const oldIndex = prev.findIndex((c) => c.id === active.id);
      const newIndex = prev.findIndex((c) => c.id === over.id);
      if (oldIndex < 0 || newIndex < 0) return prev;
      return arrayMove(prev, oldIndex, newIndex);
    });
  };

  const handleDragCancel = () => {
    setDraggingId(null);
  };

  const draggedIndex = draggingId
    ? draftCards.findIndex((c) => c.id === draggingId)
    : -1;
  const draggedCard = draggedIndex >= 0 ? draftCards[draggedIndex] : null;

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Reorder cards in ${deckTitle}`}
      className="fixed inset-0 z-50 flex flex-col bg-[#FBF8F1] text-[#2E2925]"
    >
      <div
        className="fixed inset-0 pointer-events-none paper-grain z-0"
        aria-hidden="true"
      />

      {/* Sticky Header: Cancel · Title · Done */}
      <header className="relative z-20 bg-[#FBF8F1]/94 backdrop-blur-sm border-b border-[#2E2925]/8 pt-[env(safe-area-inset-top)] shrink-0">
        <div className="relative max-w-2xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={onCancel}
            aria-label="Back"
            className="inline-flex items-center justify-center min-w-[44px] min-h-[44px] -ml-1 rounded-full text-[#5C534B] hover:text-[#2E2925] hover:bg-[#EFE9DD] transition-colors shrink-0"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          </button>

          <h2
            className="absolute left-1/2 -translate-x-1/2 max-w-[50%] text-lg sm:text-xl font-medium text-[#2E2925] truncate pointer-events-none"
            style={{ fontFamily: 'var(--font-serif-story)' }}
          >
            Reorder
          </h2>

          <button
            type="button"
            onClick={() => onDone(draftCards)}
            className="inline-flex items-center justify-center min-h-[44px] px-5 rounded-full bg-[#2E2925] text-[#FFFDF8] text-sm font-medium hover:bg-[#413A34] transition-colors whitespace-nowrap shrink-0"
          >
            Done
          </button>
        </div>
      </header>

      {/* Scrollable Wallet Stack */}
      <div className="relative z-10 flex-1 overflow-y-auto overscroll-contain px-4 sm:px-6 pt-5 pb-[max(4rem,env(safe-area-inset-bottom))]">
        <div className="max-w-lg mx-auto">
          <p className="text-center text-xs text-[#7B7167] mb-5">
            Press and hold a card, then drag to place it anywhere in {deckTitle}.
          </p>

          <DndContext
            sensors={sensors}
            collisionDetection={closestCenter}
            onDragStart={handleDragStart}
            onDragEnd={handleDragEnd}
            onDragCancel={handleDragCancel}
            autoScroll={{
              threshold: { x: 0, y: 0.16 },
              acceleration: 12,
            }}
          >
            <SortableContext
              items={draftCards.map((c) => c.id)}
              strategy={verticalListSortingStrategy}
            >
              <div className="space-y-3.5 pb-6">
                {draftCards.map((card, index) => (
                  <SortableWalletCard
                    key={card.id}
                    card={card}
                    index={index}
                    kind={deckKind}
                    isCurrent={card.id === activeCardId}
                  />
                ))}
              </div>
            </SortableContext>

            <DragOverlay
              dropAnimation={{
                duration: 200,
                easing: 'cubic-bezier(0.16, 1, 0.3, 1)',
              }}
            >
              {draggedCard && draggedIndex >= 0 ? (
                <WalletCardVisual
                  card={draggedCard}
                  index={draggedIndex}
                  kind={deckKind}
                  isCurrent={draggedCard.id === activeCardId}
                  isOverlay
                />
              ) : null}
            </DragOverlay>
          </DndContext>
        </div>
      </div>
    </div>,
    document.body
  );
};
