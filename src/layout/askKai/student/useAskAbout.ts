import { useCallback } from 'react';
import { useLocation } from 'react-router-dom';
import { useKai } from '@/layout/KaiContext';
import { askContextFor } from '@/layout/askKai/agent';
import { campus } from '@/screens/student/campus/campusStore';
import { about } from '@/screens/student/campus/chat/campusKai';

/**
 * “… with KAI” / “Ask KAI” on a page or one item (a room, game, club, booking): starts a separate chat with that
 * item's card and opens Ask KAI. The previous chat stays in Chat history.
 */
export function useAskAbout() {
  const { openPanel } = useKai();
  const { pathname } = useLocation();
  return useCallback(
    (key: string) => {
      const ctx = askContextFor(pathname);
      campus.newChat(ctx.course ? `${ctx.course.code} · ${ctx.page}` : ctx.page);
      about(key);
      openPanel();
    },
    [openPanel, pathname],
  );
}
