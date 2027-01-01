import React from 'react';
import { Redo2, Undo2 } from 'lucide-react';

interface UndoRedoControlsProps {
  canUndo: boolean;
  canRedo: boolean;
  onUndo: () => void;
  onRedo: () => void;
}

/**
 * Compact, fixed-dimension Undo / Redo pill shared across all experiences for
 * creators in both Edit and Preview modes. Dimensions match the Share pill
 * positioned directly underneath for precise alignment.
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
      className="w-[82px] h-[38px] sm:w-[88px] sm:h-[40px] grid grid-cols-2 items-center p-0.5 rounded-full bg-[#FFFDF8] border border-[#2E2925]/12 shadow-2xs shrink-0"
    >
      <button
        type="button"
        onClick={onUndo}
        disabled={!canUndo}
        aria-label="Undo"
        title="Undo"
        className="w-full h-full inline-flex items-center justify-center rounded-full text-[#2E2925] hover:bg-[#F4EFE4] active:bg-[#EFE7DA] disabled:text-[#8C8278] disabled:opacity-35 disabled:hover:bg-transparent disabled:cursor-not-allowed transition-colors"
      >
        <Undo2 className="w-4 h-4" aria-hidden="true" />
      </button>
      <button
        type="button"
        onClick={onRedo}
        disabled={!canRedo}
        aria-label="Redo"
        title="Redo"
        className="w-full h-full inline-flex items-center justify-center rounded-full text-[#2E2925] hover:bg-[#F4EFE4] active:bg-[#EFE7DA] disabled:text-[#8C8278] disabled:opacity-35 disabled:hover:bg-transparent disabled:cursor-not-allowed transition-colors"
      >
        <Redo2 className="w-4 h-4" aria-hidden="true" />
      </button>
    </div>
  );
};
