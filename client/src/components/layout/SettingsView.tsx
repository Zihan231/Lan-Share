import { useEffect, useState, type ReactNode } from 'react';
import { useShallow } from 'zustand/react/shallow';
import { Crown, HardDrive, Info, Lock, LogOut, Moon, Shield, Sun, Monitor, Trash2, UserMinus } from 'lucide-react';
import { engine } from '../../services/app/Engine';
import { useApp } from '../../stores/app';
import { formatBytes } from '../../utils/format';
import { Avatar, Button, Pill, Switch, cx } from '../common/ui';
import { applyTheme } from '../../utils/theme';
import { LIMITS } from '@lanshare/shared';

function Section({ title, icon, children }: { title: string; icon: ReactNode; children: ReactNode }) {
  return (
    <section className="rounded-xl border border-line bg-surface p-4">
      <h3 className="mb-3 flex items-center gap-2 text-sm font-semibold">
        {icon}
        {title}
      </h3>
      <div className="space-y-3">{children}</div>
    </section>
  );
}

function Row({ label, hint, children, tap }: { label: string; hint?: string; children: ReactNode; tap?: boolean }) {
  const Tag = tap ? 'label' : 'div';
  return (
    <Tag className={cx('flex items-center justify-between gap-4', tap && 'min-h-11 cursor-pointer')}>
      <div className="min-w-0">
        <div className="text-sm">{label}</div>
        {hint && <div className="text-xs text-muted">{hint}</div>}
      </div>
      {children}
    </Tag>
  );
}

const numInput = 'h-9 w-24 pointer-coarse:h-11 rounded-lg border border-line bg-surface-2 px-2 text-right text-sm';

export function SettingsView() {
  const settings = useApp((s) => s.settings);
  const name = useApp((s) => s.name);
  const identity = useApp((s) => s.identity);
  const storage = useApp((s) => s.storage);
  const secure = useApp((s) => s.secureContext);
  const canSave = useApp((s) => s.canSaveToDisk);
  const room = useApp((s) => s.room);
  const peers = useApp(useShallow((s) => Object.values(s.peers)));
  const isAdmin = !!room && room.adminId === identity?.peerId;
  const [nameDraft, setNameDraft] = useState(name);
  const [pwDraft, setPwDraft] = useState('');
  useEffect(() => setNameDraft(name), [name]);
  useEffect(() => void engine.refreshStorage(), []);
  const cacheBytes = storage.replicas.reduce((n, r) => n + r.size, 0);

  return (
    <div className="min-w-0 space-y-4 p-4 pb-[max(1rem,calc(env(safe-area-inset-bottom)+0.5rem))]">
      {isAdmin && room && (
        <Section title="Host controls" icon={<Crown size={16} className="text-amber-500" />}>
          <Row tap label="Require approval for new people" hint="New devices must be approved by you before entering the room.">
            <Switch
              checked={room.requireApproval}
              onChange={(v) => engine.updateRoomConfig({ requireApproval: v })}
              label="Require approval for new people"
            />
          </Row>
          <div className="space-y-2 border-t border-line pt-3">
            <div className="flex items-center justify-between gap-2">
              <span className="flex items-center gap-1.5 text-sm">
                <Lock size={14} /> Room password
              </span>
              <Pill tone={room.hasPassword ? 'brand' : 'neutral'}>{room.hasPassword ? 'Password active' : 'No password'}</Pill>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <input
                type="password"
                autoComplete="new-password"
                value={pwDraft}
                maxLength={128}
                onChange={(e) => setPwDraft(e.target.value)}
                placeholder={room.hasPassword ? 'Enter new password…' : 'Set a room password…'}
                className="h-9 min-w-0 flex-1 basis-full rounded-lg border border-line bg-surface-2 px-3 sm:basis-0 text-sm pointer-coarse:h-11"
                aria-label="Room password"
                data-testid="host-password-input"
              />
              <Button
                size="sm" className="pointer-coarse:min-h-11"
                variant="primary"
                disabled={!pwDraft.trim()}
                onClick={() => {
                  engine.updateRoomConfig({ password: pwDraft });
                  setPwDraft('');
                }}
                data-testid="host-password-save"
              >
                {room.hasPassword ? 'Update' : 'Set'}
              </Button>
              {room.hasPassword && (
                <Button
                  size="sm" className="pointer-coarse:min-h-11"
                  variant="danger"
                  onClick={() => {
                    engine.updateRoomConfig({ password: null });
                    setPwDraft('');
                  }}
                  data-testid="host-password-remove"
                >
                  Remove
                </Button>
              )}
            </div>
          </div>
          {peers.length > 0 && (
            <div className="space-y-2 border-t border-line pt-3">
              <div className="text-xs font-medium text-muted">People in room ({peers.length})</div>
              <div className="space-y-1.5">
                {peers.map((p) => (
                  <div key={p.peerId} className="flex items-center justify-between gap-2 rounded-lg bg-surface-2 px-2.5 py-1.5 text-sm pointer-coarse:py-2">
                    <div className="flex min-w-0 items-center gap-2">
                      <Avatar id={p.peerId} name={p.name} size={26} />
                      <span className="truncate font-medium">{p.name}</span>
                    </div>
                    <Button
                      size="sm"
                      className="shrink-0 pointer-coarse:min-h-11"
                      variant="danger"
                      onClick={() => engine.kickPeer(p.peerId)}
                      data-testid={`kick-${p.peerId}`}
                    >
                      <UserMinus size={13} /> Kick
                    </Button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </Section>
      )}

      <Section title="Profile" icon={<Info size={16} />}>
        <Row label="Display name" hint="Shown next to your messages. Not your identity.">
          <input
            value={nameDraft}
            maxLength={32}
            onChange={(e) => setNameDraft(e.target.value)}
            onBlur={() => nameDraft.trim() && nameDraft !== name && void engine.setName(nameDraft)}
            onKeyDown={(e) => e.key === 'Enter' && (e.target as HTMLInputElement).blur()}
            className="h-9 w-36 min-w-0 rounded-lg border border-line bg-surface-2 px-2 text-sm pointer-coarse:h-11 sm:w-40"
            aria-label="Display name"
          />
        </Row>
        <div className="rounded-lg bg-surface-2 p-3 text-xs text-muted">
          Your safety code: <span className="font-mono text-ink">{identity?.fingerprint}</span>
          <br />
          Room: <span className="font-mono text-ink">{room?.id}</span>
          {isAdmin && ' · you are the host'}
          {room?.hasPassword && ' · password protected'}
          {room?.requireApproval && ' · host approval required'}
        </div>
        <Row label="Theme">
          <div className="flex rounded-lg bg-surface-2 p-0.5" role="radiogroup" aria-label="Theme">
            {([['system', Monitor], ['light', Sun], ['dark', Moon]] as const).map(([k, Icon]) => (
              <button
                key={k}
                type="button"
                role="radio"
                aria-checked={settings.theme === k}
                aria-label={k}
                onClick={() => {
                  applyTheme(k);
                  void engine.updateSettings({ theme: k });
                }}
                className={cx('flex h-8 w-9 items-center justify-center rounded-md pointer-coarse:h-10 pointer-coarse:w-11', settings.theme === k ? 'bg-surface shadow-card' : 'text-muted')}
              >
                <Icon size={15} />
              </button>
            ))}
          </div>
        </Row>
        <Row tap label="Show image previews" hint="Small thumbnails embedded in posts.">
          <Switch checked={settings.showThumbnails} onChange={(v) => void engine.updateSettings({ showThumbnails: v })} label="Show image previews" />
        </Row>
      </Section>

      <Section title="File transfers" icon={<HardDrive size={16} />}>
        <Row label="Chunk size" hint="Bytes per message. 64 KB is a safe default.">
          <select
            value={settings.chunkSize}
            onChange={(e) => void engine.updateSettings({ chunkSize: Number(e.target.value) })}
            className="h-9 rounded-lg border border-line bg-surface-2 px-2 text-sm pointer-coarse:h-11"
            aria-label="Chunk size"
          >
            {[16, 32, 64, 128].map((k) => (
              <option key={k} value={k * 1024}>
                {k} KB
              </option>
            ))}
            <option value={LIMITS.chunkMax}>256 KB (max)</option>
          </select>
        </Row>
        <Row label="Simultaneous uploads" hint="Extra requests wait in a queue.">
          <input type="number" min={1} max={10} value={settings.maxUploads} onChange={(e) => void engine.updateSettings({ maxUploads: clamp(+e.target.value, 1, 10) })} className={numInput} aria-label="Simultaneous uploads" />
        </Row>
        <Row label="Simultaneous downloads">
          <input type="number" min={1} max={10} value={settings.maxDownloads} onChange={(e) => void engine.updateSettings({ maxDownloads: clamp(+e.target.value, 1, 10) })} className={numInput} aria-label="Simultaneous downloads" />
        </Row>
        <Row label="Max file size (MB)" hint="Applies to posting and downloading. 0 = no app limit.">
          <input type="number" min={0} value={settings.maxFileSizeMB} onChange={(e) => void engine.updateSettings({ maxFileSizeMB: Math.max(0, +e.target.value || 0) })} className={numInput} aria-label="Max file size in MB" />
        </Row>
        <Row label="In-flight window (MB)" hint="Data allowed in flight before the receiver has stored it.">
          <input type="number" min={1} max={128} value={settings.windowMB} onChange={(e) => void engine.updateSettings({ windowMB: clamp(+e.target.value, 1, 128) })} className={numInput} aria-label="In-flight window in MB" />
        </Row>
        <p className="rounded-lg bg-surface-2 p-3 text-xs text-muted">
          {canSave
            ? 'Downloads are streamed straight to a file you choose, so large files do not fill memory.'
            : 'This browser cannot stream to disk (no File System Access API' + (secure ? '' : '; also unavailable on plain HTTP') + '). Downloads are staged in browser storage and then saved, so you need free space of about the file size and very large files may fail.'}
        </p>
      </Section>

      <Section title="Sharing & storage" icon={<Shield size={16} />}>
        <Row tap label="Erase everything when I leave" hint="Chat history, downloaded copies and share links are deleted from this device when you leave the room or close the tab. Nothing is ever stored on the server.">
          <Switch checked={settings.ephemeral} onChange={(v) => void engine.updateSettings({ ephemeral: v })} label="Erase everything when I leave" />
        </Row>
        <Row tap label="Allow keeping files to share" hint="Opt-in per download via “Keep sharing this file”.">
          <Switch checked={settings.replicationEnabled} onChange={(v) => void engine.updateSettings({ replicationEnabled: v })} label="Allow keeping files to share" />
        </Row>
        <Row label="Cache limit (MB)">
          <input type="number" min={0} value={settings.storageLimitMB} onChange={(e) => void engine.updateSettings({ storageLimitMB: Math.max(0, +e.target.value || 0) })} className={numInput} aria-label="Cache limit in MB" />
        </Row>
        <div className="rounded-lg bg-surface-2 p-3 text-xs">
          <div className="flex justify-between gap-3">
            <span className="text-muted">Browser storage used (all LANShare data)</span>
            <span>
              {formatBytes(storage.usage)}
              {storage.quota > 0 && ` of ${formatBytes(storage.quota)}`}
            </span>
          </div>
          <div className="mt-1 flex justify-between gap-3">
            <span className="text-muted">Shared copies you keep</span>
            <span>
              {storage.replicas.length} · {formatBytes(cacheBytes)}
            </span>
          </div>
          <div className="mt-1 flex items-center justify-between gap-3 text-right">
            <span className="text-muted">Persistent storage</span>
            <span>{storage.persisted ? 'granted' : 'not granted (browser may evict)'}</span>
          </div>
        </div>
        {storage.replicas.map((r) => (
          <div key={r.fileId} className="flex items-center justify-between gap-2 text-sm">
            <span className="min-w-0 flex-1 truncate" title={r.name}>
              {r.name} <span className="text-xs text-muted">{formatBytes(r.size)}</span>
            </span>
            <Button size="sm" variant="ghost" className="pointer-coarse:min-h-11" onClick={() => void engine.stopSharing(r.fileId)}>
              Stop sharing
            </Button>
          </div>
        ))}
        <div className="flex flex-wrap gap-2">
          {!storage.persisted && (
            <Button size="sm" className="pointer-coarse:min-h-11" onClick={() => void engine.requestPersistent()}>
              Request persistent storage
            </Button>
          )}
          <Button size="sm" className="pointer-coarse:min-h-11" onClick={() => void engine.clearCache()} disabled={!storage.replicas.length}>
            Remove all cached copies
          </Button>
        </div>
      </Section>

      <Section title="History & data" icon={<Trash2 size={16} />}>
        <Button
          onClick={() => confirm('Clear the chat history stored on this device? Other people keep theirs, and older messages will not be re-imported.') && void engine.clearLocalHistory()}
          className="w-full"
        >
          Clear local message history
        </Button>
        <p className="text-xs text-muted">Local only. It does not delete anything for other people; use “Delete for everyone” on a message for that.</p>
        <Button variant="danger" className="w-full" onClick={() => confirm('Erase your identity, history and cached files from this browser?') && void engine.resetEverything()}>
          Erase all LANShare data in this browser
        </Button>
      </Section>

      <Button variant="soft" className="w-full" onClick={() => engine.leave()}>
        <LogOut size={16} /> Leave room
      </Button>
    </div>
  );
}

const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, Number.isFinite(n) ? Math.round(n) : lo));
