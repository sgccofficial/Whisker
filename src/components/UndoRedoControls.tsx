import React from 'react';
import { Redo2, Undo2 } from 'lucide-react';

interface UndoRedoControlsProps {
  canUndo: boolean;
  canRedo: boolean;
  onUndo: () => void;
  onRedo: () => void;
}

/**
 * Compact Edit-mode Undo / Redo icon buttons shared across all card experiences.
 */
export const UndoRedoControls: React.FC<UndoRedoControlsProps> = ({
  canUndo,
  canRedo,
  onUndo,
  onRedo,
}) => {
  return (
    <div
      role="group"
      aria-label="History controls"
      className="inline-flex items-center p-0.5 rounded-full bg-[#FFFDF8] border border-[#2E2925]/12 shadow-2xs shrink-0"
    >
      <button
        type="button"
        onClick={onUndo}
        disabled={!canUndo}
        aria-label="Undo"
        title="Undo"
        className="inline-flex items-center justify-center w-10 h-10 sm:w-10 sm:h-10 rounded-full text-[#2E2925] hover:bg-[#F4EFE4] active:bg-[#EFE7DA] disabled:text-[#8C8278] disabled:opacity-35 disabled:hover:bg-transparent disabled:cursor-not-allowed transition-colors"
      >
        <Undo2 className="w-4 h-4" aria-hidden="true" />
      </button>
      <button
        type="button"
        onClick={onRedo}
        disabled={!canRedo}
        aria-label="Redo"
        title="Redo"
        className="inline-flex items-center justify-center w-10 h-10 sm:w-10 sm:h-10 rounded-full text-[#2E2925] hover:bg-[#F4EFE4] active:bg-[#EFE7DA] disabled:text-[#8C8278] disabled:opacity-35 disabled:hover:bg-transparent disabled:cursor-not-allowed transition-colors"
      >
        <Redo2 className="w-4 h-4" aria-hidden="true" />
      </button>
    </div>
  );
};
