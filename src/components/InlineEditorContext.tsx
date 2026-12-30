import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';

export type EditorMode = 'edit' | 'preview';

interface InlineEditorContextValue {
  mode: EditorMode;
  isEditMode: boolean;
  selectedId: string | null;
  selectElement: (id: string | null) => void;
  clearSelection: () => void;
}

const InlineEditorContext = createContext<InlineEditorContextValue>({
  mode: 'preview',
  isEditMode: false,
  selectedId: null,
  selectElement: () => {},
  clearSelection: () => {},
});

interface InlineEditorProviderProps {
  mode: EditorMode;
  onSelectionChange?: (selectedId: string | null) => void;
  children: React.ReactNode;
}

export const InlineEditorProvider: React.FC<InlineEditorProviderProps> = ({
  mode,
  onSelectionChange,
  children,
}) => {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const isEditMode = mode === 'edit';

  useEffect(() => {
    onSelectionChange?.(selectedId);
  }, [selectedId, onSelectionChange]);

  // Always dismiss any active selection when leaving Edit mode
  useEffect(() => {
    if (!isEditMode) {
      setSelectedId(null);
    }
  }, [isEditMode]);

  // Dismiss selection on Escape
  useEffect(() => {
    if (!isEditMode || !selectedId) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setSelectedId(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isEditMode, selectedId]);

  // Clicking empty background outside editable elements dismisses contextual controls
  useEffect(() => {
    if (!isEditMode || !selectedId) return;
    const onPointerDown = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      if (!target) return;
      if (target.closest('[data-inline-editable="true"]')) return;
      if (target.closest('[data-inline-toolbar="true"]')) return;
      setSelectedId(null);
    };
    document.addEventListener('mousedown', onPointerDown);
    return () => document.removeEventListener('mousedown', onPointerDown);
  }, [isEditMode, selectedId]);

  const selectElement = useCallback(
    (id: string | null) => {
      if (!isEditMode) return;
      setSelectedId(id);
    },
    [isEditMode]
  );

  const clearSelection = useCallback(() => {
    setSelectedId(null);
  }, []);

  return (
    <InlineEditorContext.Provider
      value={{
        mode,
        isEditMode,
        selectedId,
        selectElement,
        clearSelection,
      }}
    >
      {children}
    </InlineEditorContext.Provider>
  );
};

export function useInlineEditor(): InlineEditorContextValue {
  return useContext(InlineEditorContext);
}
