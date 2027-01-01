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
import { TapeTone } from '../data/experienceContent';
import { getWhiskerPalette } from '../data/palettes';

export interface ReorderableWalletItem {
  id: string;
  kicker?: string;
  title: string;
  secondary?: string;
  tone?: TapeTone;
  thumbnailSrc?: string;
}

interface WalletCardRowProps {
  item: ReorderableWalletItem;
  index: number;
  isCurrent?: boolean;
  isOverlay?: boolean;
  isGhost?: boolean;
}

const WalletCardRow: React.FC<WalletCardRowProps> = ({
  item,
  index,
  isCurrent = false,
  isOverlay = false,
  isGhost = false,
}) => {
  const palette = getWhiskerPalette(item.tone ?? 'blush');
  const numberLabel = String(index + 1).padStart(2, '0');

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
      <span
        aria-hidden="true"
        className="washi-tape pointer-events-none absolute -top-2 left-1/2 -translate-x-1/2 w-12 h-3 rounded-[2px] -rotate-1"
        style={{ backgroundColor: palette.tapeRgba }}
      />

      <div className="flex items-center gap-3.5">
        {item.thumbnailSrc ? (
          <div className="w-11 h-11 rounded-lg overflow-hidden border border-[#2E2925]/10 bg-[#F4EFE4] shrink-0">
            <img
              src={item.thumbnailSrc}
              alt=""
              className="w-full h-full object-cover"
              draggable={false}
            />
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center w-9 shrink-0">
            <span
              className="text-xs font-semibold tabular-nums"
              style={{ color: palette.accent }}
            >
              {numberLabel}
            </span>
            <span
              aria-hidden="true"
              className="text-[11px] leading-none mt-1"
              style={{ color: palette.accent }}
            >
              ✦
            </span>
          </div>
        )}

        <div className="min-w-0 flex-1 text-left">
          {item.kicker && (
            <p className="text-[11px] font-medium text-[#7B7167] truncate">
              {item.kicker}
            </p>
          )}
          <p
            className="mt-0.5 text-base sm:text-[1.05rem] font-medium text-[#2E2925] leading-snug truncate"
            style={{ fontFamily: 'var(--font-serif-story)' }}
          >
            {item.title || 'Untitled'}
          </p>
          {item.secondary && item.secondary !== item.title && (
            <p className="mt-0.5 text-xs text-[#645B53] truncate">{item.secondary}</p>
          )}
        </div>

        <span
          aria-hidden="true"
          className="inline-flex items-center justify-center w-9 h-9 -mr-1 rounded-xl text-[#8C8278] touch-none shrink-0"
        >
          <GripVertical className="w-4 h-4" />
        </span>
      </div>
    </div>
  );
};

const SortableWalletRow: React.FC<{
  item: ReorderableWalletItem;
  index: number;
  isCurrent: boolean;
}> = ({ item, index, isCurrent }) => {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: item.id });

  const style: React.CSSProperties = {
    transform: CSS.Transform.toString(transform),
    transition,
    touchAction: isDragging ? 'none' : 'pan-y',
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      data-wallet-item={String(index + 1).padStart(2, '0')}
      data-item-id={item.id}
      className="group relative cursor-grab active:cursor-grabbing rounded-2xl"
      {...attributes}
      {...listeners}
    >
      <WalletCardRow
        item={item}
        index={index}
        isCurrent={isCurrent}
        isGhost={isDragging}
      />
    </div>
  );
};

export interface WalletReorderSheetProps {
  open: boolean;
  title?: string;
  items: ReorderableWalletItem[];
  activeItemId?: string;
  onCancel: () => void;
  onDone: (orderedIds: string[]) => void;
}

/**
 * Universal wallet-inspired drag-and-drop reorder overlay used across decks,
 * quizzes, letters, scrapbooks, reasons jars, and gift boxes.
 */
export const WalletReorderSheet: React.FC<WalletReorderSheetProps> = ({
  open,
  title = 'Reorder',
  items,
  activeItemId,
  onCancel,
  onDone,
}) => {
  const [draftItems, setDraftItems] = useState<ReorderableWalletItem[]>(items);
  const [draggingId, setDraggingId] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setDraftItems(items.map((x) => ({ ...x })));
      setDraggingId(null);
    }
  }, [open, items]);

  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [open]);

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
      activationConstraint: { delay: 160, tolerance: 8 },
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

    setDraftItems((prev) => {
      const oldIndex = prev.findIndex((c) => c.id === active.id);
      const newIndex = prev.findIndex((c) => c.id === over.id);
      if (oldIndex < 0 || newIndex < 0) return prev;
      return arrayMove(prev, oldIndex, newIndex);
    });
  };

  const draggedIndex = draggingId
    ? draftItems.findIndex((c) => c.id === draggingId)
    : -1;
  const draggedItem = draggedIndex >= 0 ? draftItems[draggedIndex] : null;

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label={title}
      className="fixed inset-0 z-50 flex flex-col bg-[#FBF8F1] text-[#2E2925]"
    >
      <div
        className="fixed inset-0 pointer-events-none paper-grain z-0"
        aria-hidden="true"
      />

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
            className="absolute left-1/2 -translate-x-1/2 max-w-[55%] text-lg sm:text-xl font-medium text-[#2E2925] truncate pointer-events-none"
            style={{ fontFamily: 'var(--font-serif-story)' }}
          >
            {title}
          </h2>

          <button
            type="button"
            onClick={() => onDone(draftItems.map((x) => x.id))}
            className="inline-flex items-center justify-center min-h-[40px] px-5 rounded-full bg-[#2E2925] text-[#FFFDF8] text-sm font-medium hover:bg-[#413A34] transition-colors whitespace-nowrap shrink-0"
          >
            Done
          </button>
        </div>
      </header>

      <div className="relative z-10 flex-1 overflow-y-auto overscroll-contain px-4 sm:px-6 pt-5 pb-[max(4rem,env(safe-area-inset-bottom))]">
        <div className="max-w-lg mx-auto">
          <DndContext
            sensors={sensors}
            collisionDetection={closestCenter}
            onDragStart={handleDragStart}
            onDragEnd={handleDragEnd}
            onDragCancel={() => setDraggingId(null)}
            autoScroll={{
              threshold: { x: 0, y: 0.16 },
              acceleration: 12,
            }}
          >
            <SortableContext
              items={draftItems.map((c) => c.id)}
              strategy={verticalListSortingStrategy}
            >
              <div className="space-y-3.5 pb-6">
                {draftItems.map((item, index) => (
                  <SortableWalletRow
                    key={item.id}
                    item={item}
                    index={index}
                    isCurrent={item.id === activeItemId}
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
              {draggedItem && draggedIndex >= 0 ? (
                <WalletCardRow
                  item={draggedItem}
                  index={draggedIndex}
                  isCurrent={draggedItem.id === activeItemId}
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
