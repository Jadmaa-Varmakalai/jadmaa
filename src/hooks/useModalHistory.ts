import { useEffect, useCallback, useRef } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';

/**
 * React Router-native modal history hook.
 * Pushes a `location.state.activeModal` entry on the same route when a modal opens,
 * closes cleanly on Browser/Mobile Back, and steps back 1 entry on Cancel/Close.
 */
export function useModalHistory(
  isOpen: boolean,
  onClose: () => void,
  modalKey = 'admin-modal'
) {
  const location = useLocation();
  const navigate = useNavigate();
  const hasPushedRef = useRef(false);

  // 1. When modal opens, push a React Router history entry on the SAME pathname/search
  useEffect(() => {
    const activeModal = (location.state as { activeModal?: string } | null)?.activeModal;

    if (isOpen && activeModal !== modalKey && !hasPushedRef.current) {
      hasPushedRef.current = true;
      navigate(`${location.pathname}${location.search}`, {
        replace: false,
        state: {
          ...(typeof location.state === 'object' && location.state !== null ? location.state : {}),
          activeModal: modalKey,
        },
      });
    }
  }, [isOpen, modalKey, location.pathname, location.search, location.state, navigate]);

  // 2. When user presses Browser Back or Mobile Back, React Router pops `activeModal` from location.state
  useEffect(() => {
    const activeModal = (location.state as { activeModal?: string } | null)?.activeModal;

    if (isOpen && hasPushedRef.current && activeModal !== modalKey) {
      hasPushedRef.current = false;
      onClose();
    }

    if (!isOpen) {
      hasPushedRef.current = false;
    }
  }, [isOpen, location.state, modalKey, onClose]);

  // 3. When user clicks the modal's "X" or "Cancel" button, step back 1 React Router entry cleanly
  const closeModal = useCallback(() => {
    const activeModal = (location.state as { activeModal?: string } | null)?.activeModal;
    if (activeModal === modalKey) {
      hasPushedRef.current = false;
      navigate(-1);
    } else {
      hasPushedRef.current = false;
      onClose();
    }
  }, [location.state, modalKey, navigate, onClose]);

  return { closeModal, closeWithHistory: closeModal };
}
