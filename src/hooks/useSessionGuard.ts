import { useEffect, useRef, useCallback } from 'react';

// ================================================================
// useSessionGuard
// - Auto-logout after INACTIVITY_MS of no user interaction
// - Auto-logout when tab has been hidden for TAB_HIDDEN_LIMIT_MS
// ================================================================

const INACTIVITY_MS = 15 * 60 * 1000;     // 15 minutes
const TAB_HIDDEN_LIMIT_MS = 5 * 60 * 1000; // 5 minutes hidden = lock

/**
 * Monitors inactivity and tab visibility.
 * Calls `onLogout` when either threshold is breached.
 */
export function useSessionGuard(onLogout: () => void) {
  const inactivityTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const tabHiddenAt = useRef<number | null>(null);

  const resetTimer = useCallback(() => {
    if (inactivityTimer.current) clearTimeout(inactivityTimer.current);
    inactivityTimer.current = setTimeout(() => {
      onLogout();
    }, INACTIVITY_MS);
  }, [onLogout]);

  // Start the inactivity timer and listen to user activity events
  useEffect(() => {
    const events = ['mousemove', 'keydown', 'mousedown', 'touchstart', 'scroll', 'click'];
    events.forEach(evt => window.addEventListener(evt, resetTimer, { passive: true }));
    resetTimer(); // start immediately

    return () => {
      events.forEach(evt => window.removeEventListener(evt, resetTimer));
      if (inactivityTimer.current) clearTimeout(inactivityTimer.current);
    };
  }, [resetTimer]);

  // Tab visibility: if hidden for too long, lock on return
  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'hidden') {
        tabHiddenAt.current = Date.now();
      } else if (document.visibilityState === 'visible') {
        if (tabHiddenAt.current !== null) {
          const hiddenDuration = Date.now() - tabHiddenAt.current;
          if (hiddenDuration >= TAB_HIDDEN_LIMIT_MS) {
            onLogout();
          }
        }
        tabHiddenAt.current = null;
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => document.removeEventListener('visibilitychange', handleVisibilityChange);
  }, [onLogout]);
}

// ================================================================
// useClipboardClear
// - Returns a copy function that automatically clears the clipboard
//   after CLIPBOARD_CLEAR_MS
// ================================================================

const CLIPBOARD_CLEAR_MS = 15 * 1000; // 15 seconds

/**
 * Returns a `secureCopy(text)` function.
 * The text is written to the clipboard and cleared after 15 seconds.
 */
export function useClipboardClear() {
  const clearTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const secureCopy = useCallback((text: string) => {
    navigator.clipboard.writeText(text).catch(() => {
      // Clipboard API may be blocked on insecure origins
    });

    if (clearTimer.current) clearTimeout(clearTimer.current);
    clearTimer.current = setTimeout(() => {
      navigator.clipboard.writeText('').catch(() => {});
    }, CLIPBOARD_CLEAR_MS);
  }, []);

  useEffect(() => {
    return () => {
      if (clearTimer.current) clearTimeout(clearTimer.current);
    };
  }, []);

  return { secureCopy };
}
