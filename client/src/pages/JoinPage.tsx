import { ChevronDown, Crown, Loader2, Lock, RefreshCw, ShieldCheck, TriangleAlert, Users } from 'lucide-react';
import { useEffect, useState } from 'react';
import { DEFAULT_ROOM_ID } from '@lanshare/shared';
import { Button, Pill, Switch } from '../components/common/ui';
import { Logo } from '../components/layout/Sidebar';
import { engine } from '../services/app/Engine';
import { useApp } from '../stores/app';
import { cx } from '../components/common/ui';
import { newRoomCode, normalizeRoomCode, roomFromUrl } from '../utils/room';

const isTouch = typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches;

export function JoinPage() {
  const savedName = useApp((s) => s.name);
  const error = useApp((s) => s.joinError);
  const status = useApp((s) => s.joinStatus);
  const joining = useApp((s) => s.phase === 'joining');
  const secure = useApp((s) => s.secureContext);
  const isHost = useApp((s) => s.isHostDevice);
  const fp = useApp((s) => s.identity?.fingerprint);
  const [name, setName] = useState(savedName);
  const [open, setOpen] = useState(false);
  const publicMode = useApp((s) => s.publicMode);
  const urlRoom = roomFromUrl();
  const [room, setRoom] = useState(urlRoom || DEFAULT_ROOM_ID);
  // Public server: no shared lobby. You either create a room (random code to share) or join one by its code.
  const [tab, setTab] = useState<'lobby' | 'create' | 'join'>(urlRoom ? 'join' : publicMode ? 'create' : 'lobby');
  const [created, setCreated] = useState(newRoomCode);
  const [joinCode, setJoinCode] = useState(urlRoom);
  const [password, setPassword] = useState('');
  const [approval, setApproval] = useState(false);

  useEffect(() => {
    if (error && /password/i.test(error)) setOpen(true);
  }, [error]);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    void engine.join({
      name,
      roomId: tab === 'create' ? created : tab === 'join' ? normalizeRoomCode(joinCode) : room,
      password: password || undefined,
      requireApproval: (isHost || tab === 'create') ? approval : undefined,
    });
  };

  return (
    <div className="chat-bg flex h-dvh overflow-y-auto overscroll-contain pb-[max(1rem,env(safe-area-inset-bottom))] pl-[max(1rem,env(safe-area-inset-left))] pr-[max(1rem,env(safe-area-inset-right))] pt-[max(1rem,env(safe-area-inset-top))]">
      <form onSubmit={submit} className="pop mx-auto my-auto w-full max-w-md rounded-2xl border border-line bg-surface p-5 shadow-2xl sm:p-8" aria-labelledby="join-title">
        <div className="mb-6 flex items-center gap-3">
          <Logo size={48} />
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <h1 id="join-title" className="text-2xl font-bold tracking-tight">
                LANShare
              </h1>
              {isHost && (
                <Pill tone="brand" title="This browser is on the host computer running the server">
                  <Crown size={11} /> Host
                </Pill>
              )}
            </div>
            <p className="text-sm text-muted">{publicMode ? 'Private rooms. Files go straight between devices and are never stored.' : 'Chat and share files on this network. No internet needed.'}</p>
          </div>
        </div>

        <label className="mb-1 block text-sm font-medium" htmlFor="name">
          Your display name
        </label>
        <input
          id="name"
          autoFocus={!isTouch}
          autoCapitalize="words"
          autoCorrect="off"
          spellCheck={false}
          enterKeyHint="go"
          required
          maxLength={32}
          autoComplete="nickname"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="e.g. Zihan"
          className="h-11 w-full rounded-lg border border-line bg-surface-2 px-3 outline-none focus:border-brand"
          data-testid="join-name"
        />

        {(
          <div className="mt-4">
            <div className={cx('grid gap-1 rounded-xl bg-surface-2 p-1', publicMode ? 'grid-cols-2' : 'grid-cols-3')} role="tablist">
              {(publicMode ? (['create', 'join'] as const) : (['lobby', 'create', 'join'] as const)).map((t) => (
                <button key={t} type="button" role="tab" aria-selected={tab === t} onClick={() => setTab(t)} data-testid={`tab-${t}`} className={cx('min-h-11 rounded-lg text-sm font-semibold transition-colors', tab === t ? 'bg-surface text-brand shadow-sm' : 'text-muted')}>
                  {t === 'lobby' ? 'Lobby' : t === 'create' ? 'New room' : 'Join code'}
                </button>
              ))}
            </div>
            {tab === 'create' ? (
              <div className="mt-3 rounded-xl bg-surface-2 p-4">
                <div className="text-xs font-medium text-muted">Your room code. Share it (or the invite link inside) with the people you want.</div>
                <div className="mt-2 flex items-center gap-2">
                  <code className="flex-1 select-all rounded-lg bg-surface px-3 py-2.5 text-center font-mono text-xl font-bold tracking-widest" data-testid="room-code">{created}</code>
                  <button type="button" aria-label="New code" title="New code" onClick={() => setCreated(newRoomCode())} className="inline-flex h-11 w-11 items-center justify-center rounded-lg bg-surface hover:bg-brand-soft">
                    <RefreshCw size={16} />
                  </button>
                </div>
              </div>
            ) : tab === 'lobby' ? (
              <p className="mt-3 rounded-xl bg-surface-2 p-3 text-xs text-muted">The shared room for everyone on this network. Use “New room” for a private one.</p>
            ) : (
              <div className="mt-3">
                <label htmlFor="code" className="mb-1 block text-sm font-medium">Room code</label>
                <input id="code" required autoCapitalize="characters" autoCorrect="off" spellCheck={false} enterKeyHint="go" value={joinCode} onChange={(e) => setJoinCode(e.target.value)} placeholder="K7M2-QX9P" className="h-11 w-full rounded-lg border border-line bg-surface-2 px-3 font-mono tracking-wider uppercase outline-none focus:border-brand" data-testid="join-code" />
              </div>
            )}
          </div>
        )}

        <button type="button" onClick={() => setOpen((o) => !o)} aria-expanded={open} className="-ml-1 mt-2 flex min-h-11 items-center gap-1 rounded-lg px-1 text-sm font-medium text-brand">
          <ChevronDown size={16} className={open ? 'rotate-180 transition-transform' : 'transition-transform'} /> Room options
        </button>
        {open && (
          <div className="mt-3 space-y-3 rounded-xl bg-surface-2 p-4">
            {!publicMode && tab === 'lobby' && <div>
              <label htmlFor="room" className="mb-1 block text-xs font-medium text-muted">
                Room ID
              </label>
              <input id="room" autoCapitalize="none" autoCorrect="off" spellCheck={false} enterKeyHint="next" value={room} onChange={(e) => setRoom(e.target.value)} pattern="[a-zA-Z0-9_\-]{1,48}" className="h-11 w-full rounded-lg border border-line bg-surface px-3 text-sm" data-testid="join-room" />
            </div>}
            <div>
              <label htmlFor="pw" className="mb-1 flex items-center gap-1 text-xs font-medium text-muted">
                <Lock size={12} /> {isHost || tab === 'create' ? 'Room password (optional)' : 'Room password (if the room is locked)'}
              </label>
              <input id="pw" type="password" autoComplete="off" autoCapitalize="none" autoCorrect="off" enterKeyHint="go" value={password} onChange={(e) => setPassword(e.target.value)} className="h-11 w-full rounded-lg border border-line bg-surface px-3 text-sm" data-testid="join-password" />
              <p className="mt-1 text-[11px] text-muted">
                {isHost || tab === 'create'
                  ? 'As the host, you can set a password here or change/remove it anytime inside Settings.'
                  : 'Only needed if the host has locked this room with a password.'}
              </p>
            </div>
            {(isHost || tab === 'create') && (
              <label className="flex min-h-11 items-center justify-between gap-3 text-sm">
                <span>
                  Require approval for new people
                  <span className="block text-[11px] text-muted">Host control — you can also toggle this anytime after joining.</span>
                </span>
                <Switch checked={approval} onChange={setApproval} label="Require approval" />
              </label>
            )}
          </div>
        )}

        {error && (
          <p className="mt-4 flex items-start gap-2 rounded-lg bg-danger-soft p-3 text-sm text-danger" role="alert" data-testid="join-error">
            <TriangleAlert size={16} className="mt-0.5 shrink-0" /> {error}
          </p>
        )}
        {status === 'awaiting-approval' && (
          <p className="mt-4 flex items-start gap-2 rounded-lg bg-brand-soft p-3 text-sm text-brand" role="status">
            <Users size={16} className="mt-0.5 shrink-0" /> Waiting for the host to approve you…
          </p>
        )}

        <Button type="submit" variant="primary" className="mt-5 min-h-12 w-full text-base" disabled={joining || !name.trim()} data-testid="join-submit">
          {joining ? (
            <>
              <Loader2 size={18} className="animate-spin" /> Joining…
            </>
          ) : (
            tab === 'create' ? 'Create room' : 'Join room'
          )}
        </Button>

        <div className="mt-5 space-y-2 text-xs text-muted">
          <p className="flex items-start gap-2">
            <ShieldCheck size={14} className="mt-0.5 shrink-0 text-brand" />
            <span>
              Messages and files go directly between devices, encrypted by WebRTC. The server only helps devices find each other and stores nothing. Your safety code: <span className="break-all font-mono text-ink">{fp}</span>
            </span>
          </p>
          {!secure && (
            <p className="rounded-lg bg-warn-soft p-2 text-warn">
              You are on plain HTTP. Everything works, but this browser cannot stream large downloads straight to disk. Use the HTTPS address printed by the server for that (accept its one-time certificate warning).
            </p>
          )}
        </div>
      </form>
    </div>
  );
}
