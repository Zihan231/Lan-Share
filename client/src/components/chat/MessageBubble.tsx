import { memo, useEffect, useRef, useState } from 'react';
import { Check, CheckCheck, Copy, EyeOff, MessageCircle, MoreVertical, Share2, Trash2 } from 'lucide-react';
import type { RoomRecord } from '@lanshare/shared';
import { engine } from '../../services/app/Engine';
import { useApp } from '../../stores/app';
import { formatTime, nameColorFor } from '../../utils/format';
import { FileCard } from '../files/FileCard';
import { FileDetails, useFileEntries } from '../files/FilesLibrary';
import { cx } from '../common/ui';
import { copyText, whatsappTextUrl } from '../../utils/share';

interface MenuPos {
  top?: number;
  bottom?: number;
  left?: number;
  right?: number;
}

export const MessageBubble = memo(function MessageBubble({ rec, own, showName }: { rec: RoomRecord; own: boolean; showName: boolean }) {
  const [menuPos, setMenuPos] = useState<MenuPos | null>(null);
  const [details, setDetails] = useState<string | null>(null);
  const bubbleRef = useRef<HTMLDivElement>(null);
  const btnRef = useRef<HTMLButtonElement>(null);
  const isAdmin = useApp((s) => s.room?.adminId === s.identity?.peerId);
  const canDeleteAll = own || isAdmin;
  const menu = menuPos !== null;

  useEffect(() => {
    if (!menu) return;
    const close = () => setMenuPos(null);
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && close();
    window.addEventListener('scroll', close, true);
    window.addEventListener('resize', close);
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('scroll', close, true);
      window.removeEventListener('resize', close);
      window.removeEventListener('keydown', onKey);
    };
  }, [menu]);

  const toggleMenu = () => {
    if (menu) {
      setMenuPos(null);
      return;
    }
    const btn = btnRef.current?.getBoundingClientRect();
    const bub = bubbleRef.current?.getBoundingClientRect();
    if (!btn || !bub) {
      setMenuPos({ top: 0, left: 0 });
      return;
    }
    const menuWidth = 224; // w-56
    const openUp = window.innerHeight - btn.bottom < 220;
    const pos: MenuPos = openUp
      ? { bottom: Math.max(8, window.innerHeight - btn.top + 6) }
      : { top: Math.min(window.innerHeight - 160, btn.bottom + 6) };

    if (own) {
      pos.right = Math.max(12, window.innerWidth - bub.right);
    } else {
      pos.left = Math.min(Math.max(12, bub.left), Math.max(12, window.innerWidth - menuWidth - 12));
    }
    setMenuPos(pos);
  };

  const copy = async () => {
    if (await copyText(rec.text ?? '')) engine.toast('info', 'Copied to clipboard');
    else engine.toast('error', 'Copy is blocked by the browser here; select the text manually.');
    setMenuPos(null);
  };

  return (
    <div className={cx('group flex', own ? 'justify-end' : 'justify-start')} data-testid="message" data-own={own}>
      <div ref={bubbleRef} className={cx('relative max-w-[88%] min-w-0 overflow-hidden rounded-2xl px-3 py-2 shadow-card [-webkit-touch-callout:none] sm:max-w-[72%]', own ? 'rounded-br-md bg-bubble-me' : 'rounded-bl-md bg-bubble-other')}>
        {showName && !own && (
          <div className="mb-0.5 truncate text-xs font-semibold" style={{ color: nameColorFor(rec.authorId) }}>
            {rec.authorName}
          </div>
        )}
        {rec.files && (
          <div className="mb-1 flex min-w-0 flex-col gap-2 [&_img]:max-w-full [&_video]:max-w-full">
            {rec.files.map((f) => (
              <FileCard key={f.fileId} meta={f} onDetails={() => setDetails(f.fileId)} />
            ))}
          </div>
        )}
        {rec.text && <p className="text-[15px] leading-snug break-words whitespace-pre-wrap [overflow-wrap:anywhere]">{rec.text}</p>}
        <div className="mt-1 flex items-center justify-end gap-1.5 text-[11px] text-muted">
          <time dateTime={new Date(rec.ts).toISOString()}>{formatTime(rec.ts)}</time>
          {own && <Delivery id={rec.id} />}
          <button
            ref={btnRef}
            type="button"
            aria-label="Message options"
            aria-expanded={menu}
            onClick={toggleMenu}
            className="-my-3 -mr-1.5 inline-flex h-11 w-9 touch-manipulation items-center justify-center rounded-full opacity-60 select-none sm:-my-1 sm:mr-0 sm:h-auto sm:w-auto sm:p-1 transition-opacity hover:bg-black/5 hover:opacity-100 focus-visible:opacity-100 sm:opacity-0 sm:group-hover:opacity-70 dark:hover:bg-white/10"
          >
            <MoreVertical size={14} />
          </button>
        </div>
        {menuPos && (
          <>
            <div className="fixed inset-0 z-40" onClick={() => setMenuPos(null)} aria-hidden />
            <div
              style={menuPos}
              className="pop fixed z-50 w-56 max-w-[calc(100vw-1.5rem)] rounded-xl border border-line bg-surface p-1 text-sm shadow-xl"
              role="menu"
            >
              {rec.text && (
                <MenuItem icon={<Copy size={15} />} onClick={() => void copy()}>
                  Copy text
                </MenuItem>
              )}
              {rec.text && (
                <a
                  href={whatsappTextUrl(rec.text)}
                  target="_blank"
                  rel="noopener noreferrer"
                  role="menuitem"
                  data-testid="share-msg-whatsapp"
                  onClick={() => setMenuPos(null)}
                  className="flex min-h-11 w-full touch-manipulation items-center gap-2.5 rounded-lg px-3 text-left select-none hover:bg-surface-2"
                >
                  <MessageCircle size={15} className="text-[#25D366]" />
                  Share text on WhatsApp
                </a>
              )}
              {rec.files?.map((f) => (
                <MenuItem
                  key={f.fileId}
                  icon={<Share2 size={15} />}
                  onClick={() => {
                    setMenuPos(null);
                    void engine.shareFile(f.fileId);
                  }}
                >
                  <span className="truncate">Share {rec.files!.length > 1 ? f.name : 'file'}…</span>
                </MenuItem>
              ))}
              <MenuItem
                icon={<EyeOff size={15} />}
                onClick={() => {
                  void engine.deleteRecord(rec.id, 'me');
                  setMenuPos(null);
                }}
              >
                Delete for me
              </MenuItem>
              {canDeleteAll && (
                <MenuItem
                  danger
                  icon={<Trash2 size={15} />}
                  onClick={() => {
                    setMenuPos(null);
                    if (confirm('Delete for everyone in the room?')) void engine.deleteRecord(rec.id, 'everyone');
                  }}
                >
                  Delete for everyone
                </MenuItem>
              )}
            </div>
          </>
        )}
      </div>
      {details && <DetailsHost fileId={details} onClose={() => setDetails(null)} />}
    </div>
  );
});

function MenuItem({ icon, children, onClick, danger }: { icon: React.ReactNode; children: React.ReactNode; onClick: () => void; danger?: boolean }) {
  return (
    <button type="button" role="menuitem" onClick={onClick} className={cx('flex min-h-11 w-full touch-manipulation items-center gap-2.5 rounded-lg px-3 text-left select-none hover:bg-surface-2', danger && 'text-danger')}>
      {icon}
      {children}
    </button>
  );
}

function DetailsHost({ fileId, onClose }: { fileId: string; onClose: () => void }) {
  const entries = useFileEntries();
  const entry = entries.find((e) => e.meta.fileId === fileId);
  if (!entry) return null;
  return <FileDetails entry={entry} identical={entries.filter((e) => e.meta.sha256 === entry.meta.sha256 && e.meta.fileId !== fileId)} onClose={onClose} />;
}

/** Delivery state we can actually verify: how many peers acknowledged receipt of this record. */
function Delivery({ id }: { id: string }) {
  const acked = useApp((s) => s.acks[id]?.length ?? 0);
  const online = useApp((s) => Object.values(s.peers).filter((p) => p.conn === 'connected').length);
  if (acked > 0) {
    return (
      <span className="inline-flex items-center text-brand" title={`Delivered to ${acked} of ${Math.max(online, acked)} connected peer${online === 1 ? '' : 's'}`} data-testid="delivery" data-acked={acked}>
        <CheckCheck size={14} aria-label={`Delivered to ${acked}`} />
      </span>
    );
  }
  return (
    <span className="inline-flex items-center" title={online ? 'Sent, waiting for acknowledgement' : 'Saved on this device. No connected peers to deliver to yet; they will receive it when they sync.'} data-testid="delivery" data-acked={0}>
      <Check size={14} aria-label="Saved" />
    </span>
  );
}
