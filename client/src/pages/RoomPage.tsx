import { X } from 'lucide-react';
import { useEffect, type ReactNode } from 'react';
import { Composer } from '../components/chat/Composer';
import { MessageList } from '../components/chat/MessageList';
import { IconButton } from '../components/common/ui';
import { FilesLibrary } from '../components/files/FilesLibrary';
import { TransfersView } from '../components/files/TransfersView';
import { ChatHeader } from '../components/layout/ChatHeader';
import { ConnectionBanner, JoinRequests } from '../components/layout/Overlays';
import { SettingsView } from '../components/layout/SettingsView';
import { InviteBlock, Sidebar } from '../components/layout/Sidebar';
import { PeerList } from '../components/peers/PeerList';
import { useMedia } from '../hooks/useMedia';
import { set, useApp } from '../stores/app';

const TITLES = { files: 'Shared files', transfers: 'Transfers', settings: 'Settings', people: 'People' } as const;

/** Track the visual viewport so the layout shrinks above the iOS keyboard (100dvh does not). */
function useVisualViewportHeight() {
  useEffect(() => {
    const vv = window.visualViewport;
    if (!vv) return;
    const root = document.documentElement;
    const update = () => {
      root.style.setProperty('--app-h', `${Math.round(vv.height)}px`);
      // Keyboard open: the home-indicator inset is covered by the keyboard, so drop that padding.
      root.toggleAttribute('data-kb', window.innerHeight - vv.height > 120);
      // iOS scrolls the layout viewport when the keyboard opens; keep our fixed-height shell pinned.
      if (vv.offsetTop > 0 || window.scrollY > 0) window.scrollTo(0, 0);
    };
    update();
    vv.addEventListener('resize', update);
    vv.addEventListener('scroll', update);
    return () => {
      vv.removeEventListener('resize', update);
      vv.removeEventListener('scroll', update);
      root.style.removeProperty('--app-h');
      root.removeAttribute('data-kb');
    };
  }, []);
}

export function RoomPage() {
  useVisualViewportHeight();
  const panel = useApp((s) => s.panel);
  const wide = useMedia('(min-width: 1280px)'); // right column fits beside chat
  const desktop = useMedia('(min-width: 1024px)'); // sidebar visible

  const showPanel = panel !== null && !(panel === 'people' && desktop);
  const body: ReactNode =
    panel === 'files' ? <FilesLibrary /> : panel === 'transfers' ? <TransfersView /> : panel === 'settings' ? <SettingsView /> : panel === 'people' ? <div className="p-3"><PeerList /><InviteBlock className="mt-3 rounded-xl border border-line !p-3" /></div> : null;

  const panelEl = panel && (
    <div className="flex h-full min-h-0 flex-col bg-surface" data-testid={`panel-${panel}`}>
      <div className="flex h-16 shrink-0 items-center justify-between border-b border-line px-4 pt-[env(safe-area-inset-top)] box-content">
        <h2 className="truncate font-semibold">{TITLES[panel]}</h2>
        <IconButton label="Close panel" className="h-11 w-11 touch-manipulation sm:h-10 sm:w-10" onClick={() => set({ panel: null })}>
          <X size={20} />
        </IconButton>
      </div>
      <div className="scroll-thin min-h-0 flex-1 overflow-y-auto">{body}</div>
    </div>
  );

  return (
    <div className="flex w-full overflow-hidden bg-bg pr-[env(safe-area-inset-right)] pl-[env(safe-area-inset-left)]" style={{ height: 'var(--app-h, 100dvh)' }}>
      <aside className="hidden w-80 shrink-0 border-r border-line bg-surface lg:block" aria-label="Sidebar">
        <Sidebar />
      </aside>
      <main className="flex min-w-0 flex-1 flex-col">
        <ChatHeader />
        <ConnectionBanner />
        <MessageList />
        <Composer />
      </main>
      {showPanel && wide && <aside className="w-[26rem] shrink-0 border-l border-line">{panelEl}</aside>}
      {showPanel && !wide && (
        <div className="fixed inset-0 z-40 flex justify-end bg-black/40" onMouseDown={(e) => e.target === e.currentTarget && set({ panel: null })}>
          <aside className="pop h-full w-full max-w-md shadow-2xl">{panelEl}</aside>
        </div>
      )}
      <JoinRequests />
    </div>
  );
}
