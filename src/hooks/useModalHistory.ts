import { useCallback, useEffect, useId, useLayoutEffect, useRef } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';

type HistoryModal = { token: string; baseKey: string; entered: boolean; closing: boolean };

function readModalStack(state: unknown): string[] {
  if (typeof state !== 'object' || state === null || !('jadmaaModalStack' in state)) return [];
  const stack = state.jadmaaModalStack;
  return Array.isArray(stack) ? stack.filter((item): item is string => typeof item === 'string') : [];
}

function isEditingText(target: EventTarget | null): boolean {
  return target instanceof HTMLElement && (
    target.isContentEditable || Boolean(target.closest('input, textarea, select, [role="textbox"], [role="combobox"]'))
  );
}

/** Give each open editor one history entry on the underlying page, including nested editors. */
export function useModalHistory(isOpen: boolean, onClose: () => void, modalKey = 'admin-modal') {
  const location = useLocation();
  const navigate = useNavigate();
  const instanceId = useId();
  const sequence = useRef(0);
  const modal = useRef<HistoryModal | null>(null);
  const onCloseRef = useRef(onClose);
  useLayoutEffect(() => { onCloseRef.current = onClose; }, [onClose]);

  useLayoutEffect(() => {
    if (!isOpen) {
      modal.current = null;
      return;
    }

    const stack = readModalStack(location.state);
    const entry = modal.current;
    if (entry?.closing) return;
    if (!entry) {
      const token = `${modalKey}:${instanceId}:${location.key}:${++sequence.current}`;
      modal.current = { token, baseKey: location.key, entered: false, closing: false };
      // A Forward/reload may land on an entry whose editor state was lost.
      // Reuse that same-route slot rather than inserting a phantom Back step.
      const replace = stack.some(item => item.startsWith(`${modalKey}:${instanceId}:`));
      navigate({ pathname: location.pathname, search: location.search, hash: location.hash }, {
        replace,
        preventScrollReset: true,
        state: {
          ...(typeof location.state === 'object' && location.state !== null ? location.state : {}),
          jadmaaModalStack: [
            ...stack.filter(item => !item.startsWith(`${modalKey}:${instanceId}:`)),
            token,
          ],
        },
      });
    } else if (stack.includes(entry.token)) {
      entry.entered = true;
    } else if (entry.entered || location.key !== entry.baseKey) {
      modal.current = null;
      onCloseRef.current();
    }
  }, [isOpen, location, modalKey, instanceId, navigate]);

  // The browser can pop before React Router commits the pushed location to
  // React. Observe that actual pop as well, including the fast open/Back case.
  useLayoutEffect(() => {
    if (!isOpen) return;
    const onPop = (event: PopStateEvent) => {
      const entry = modal.current;
      if (entry && !readModalStack(event.state?.usr).includes(entry.token)) {
        entry.closing = true;
        onCloseRef.current();
      }
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, [isOpen]);

  const topToken = readModalStack(location.state).at(-1);
  const closeWithHistory = useCallback(() => {
    const entry = modal.current;
    if (!entry || entry.closing) return;
    const browserTop = readModalStack(window.history.state?.usr).at(-1);
    if (entry.token !== (browserTop ?? topToken) || (topToken && topToken !== entry.token)) return;
    entry.closing = true;
    navigate(-1);
  }, [topToken, navigate]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Backspace' || event.repeat || event.defaultPrevented || event.isComposing ||
          event.altKey || event.ctrlKey || event.metaKey || event.shiftKey ||
          isEditingText(event.target) || isEditingText(document.activeElement)) return;
      const browserTop = readModalStack(window.history.state?.usr).at(-1);
      if (modal.current?.token !== (browserTop ?? topToken)) return;
      event.preventDefault();
      closeWithHistory();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [closeWithHistory, isOpen, topToken]);

  return { closeModal: closeWithHistory, closeWithHistory };
}
