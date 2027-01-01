import { useCallback, useEffect, useRef, useState } from 'react';
import { useShallow } from 'zustand/react/shallow';
import { Loader2, Paperclip, SendHorizontal, Smile, UploadCloud, X } from 'lucide-react';
import { LIMITS } from '@lanshare/shared';
import { engine, type PickedFile } from '../../services/app/Engine';
import { set, useApp } from '../../stores/app';
import { formatBytes } from '../../utils/format';
import { IconButton } from '../common/ui';
import { FileIcon } from '../files/FileIcon';
import { EmojiPicker } from './EmojiPicker';

const BTN = 'h-11 w-11 touch-manipulation sm:h-10 sm:w-10';

export function Composer() {
  const [text, setText] = useState('');
  const [pending, setPending] = useState<PickedFile[]>([]);
  const [emoji, setEmoji] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [busy, setBusy] = useState(false);
  const hashing = useApp(useShallow((s) => Object.values(s.hashing)));
  const taRef = useRef<HTMLTextAreaElement>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const dragDepth = useRef(0);
  const coarse = typeof matchMedia !== 'undefined' && matchMedia('(pointer: coarse)').matches;

  const grow = useCallback(() => {
    const el = taRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = Math.min(el.scrollHeight, 160) + 'px';
  }, []);
  useEffect(grow, [text, grow]);

  const addFiles = useCallback((files: PickedFile[]) => {
    setPending((p) => [...p, ...files].slice(0, LIMITS.filesPerPost));
  }, []);

  // Window-level drag & drop so files can be dropped anywhere on the chat.
  useEffect(() => {
    const hasFiles = (e: DragEvent) => Array.from(e.dataTransfer?.types ?? []).includes('Files');
    const enter = (e: DragEvent) => {
      if (!hasFiles(e)) return;
      dragDepth.current++;
      setDragging(true);
    };
    const leave = (e: DragEvent) => {
      if (!hasFiles(e)) return;
      if (--dragDepth.current <= 0) {
        dragDepth.current = 0;
        setDragging(false);
      }
    };
    const over = (e: DragEvent) => hasFiles(e) && e.preventDefault();
    const drop = (e: DragEvent) => {
      if (!hasFiles(e)) return;
      e.preventDefault();
      dragDepth.current = 0;
      setDragging(false);
      const files = Array.from(e.dataTransfer?.files ?? []);
      if (!files.length) return;
      addFiles(files.map((file) => ({ file })));
      // Below 1280px an open panel covers the chat (see RoomPage): close it so the attached files are visible.
      if (!window.matchMedia('(min-width: 1280px)').matches) set({ panel: null });
    };
    window.addEventListener('dragenter', enter);
    window.addEventListener('dragleave', leave);
    window.addEventListener('dragover', over);
    window.addEventListener('drop', drop);
    return () => {
      window.removeEventListener('dragenter', enter);
      window.removeEventListener('dragleave', leave);
      window.removeEventListener('dragover', over);
      window.removeEventListener('drop', drop);
    };
  }, [addFiles]);

  const pick = async () => {
    // Prefer the File System Access picker (Chromium, secure context): lets sharing resume after a refresh.
    if (window.showOpenFilePicker) {
      try {
        const handles = await window.showOpenFilePicker({ multiple: true });
        addFiles(await Promise.all(handles.map(async (handle) => ({ file: await handle.getFile(), handle }))));
        return;
      } catch (e) {
        if (e instanceof DOMException && e.name === 'AbortError') return;
      }
    }
    fileInput.current?.click();
  };

  const send = async () => {
    if (busy) return;
    const t = text.trim();
    if (!t && !pending.length) return;
    setBusy(true);
    try {
      if (pending.length) {
        const files = pending;
        const caption = t;
        setPending([]);
        setText('');
        await engine.postFiles(files, caption);
      } else if (await engine.sendText(t)) setText('');
    } finally {
      setBusy(false);
      setEmoji(false);
      taRef.current?.focus();
    }
  };

  const insertEmoji = (e: string) => {
    const el = taRef.current;
    const start = el?.selectionStart ?? text.length;
    const end = el?.selectionEnd ?? text.length;
    setText(text.slice(0, start) + e + text.slice(end));
    requestAnimationFrame(() => {
      el?.focus();
      el?.setSelectionRange(start + e.length, start + e.length);
    });
  };

  return (
    <div className="relative shrink-0 border-t border-line bg-surface safe-bottom">
      {dragging && (
        <div className="pointer-events-none fixed inset-0 z-[70] flex items-center justify-center bg-brand/15 backdrop-blur-[2px]" data-testid="drop-overlay" aria-hidden>
          <div className="flex flex-col items-center gap-2 rounded-2xl border-2 border-dashed border-brand bg-surface px-10 py-8 shadow-xl">
            <UploadCloud size={36} className="text-brand" />
            <p className="font-semibold">Drop files to share with the room</p>
            <p className="text-xs text-muted">Files stay on your device until someone downloads them.</p>
          </div>
        </div>
      )}

      {hashing.length > 0 && (
        <div className="flex items-center gap-2 border-b border-line px-4 py-2 text-xs text-muted" role="status">
          <Loader2 size={14} className="shrink-0 animate-spin" />
          <span className="min-w-0 truncate">
            Preparing {hashing[0].name} ({hashing[0].pct}%){hashing.length > 1 ? ` + ${hashing.length - 1} more` : ''} — computing SHA-256 on your device
          </span>
        </div>
      )}

      {pending.length > 0 && (
        <div className="scroll-thin flex gap-2 overflow-x-auto border-b border-line px-3 py-2" data-testid="pending-files">
          {pending.map((p, i) => (
            <div key={i} className="flex w-[min(13rem,75vw)] shrink-0 items-center gap-2 rounded-lg bg-surface-2 p-2 select-none">
              <FileIcon name={p.file.name} mime={p.file.type} size={32} />
              <div className="min-w-0 flex-1">
                <div className="truncate text-xs font-medium" title={p.file.name}>
                  {p.file.name}
                </div>
                <div className="text-[11px] text-muted">{formatBytes(p.file.size)}</div>
              </div>
              <button type="button" aria-label={`Remove ${p.file.name}`} onClick={() => setPending((a) => a.filter((_, j) => j !== i))} className="-my-2 -mr-1.5 inline-flex h-11 w-11 shrink-0 touch-manipulation items-center justify-center rounded-full text-muted hover:bg-line">
                <X size={16} />
              </button>
            </div>
          ))}
        </div>
      )}

      {emoji && (
        <>
          <div className="fixed inset-0 z-20 sm:hidden" onClick={() => setEmoji(false)} aria-hidden />
          <div className="absolute inset-x-0 bottom-full z-30 sm:inset-x-auto sm:left-2 sm:mb-2">
            <EmojiPicker onPick={insertEmoji} />
          </div>
        </>
      )}

      <div className="flex items-end gap-0.5 p-1.5 sm:gap-1 sm:p-2">
        <IconButton label="Emoji" className={BTN} onClick={() => setEmoji((v) => !v)} aria-expanded={emoji} onMouseDown={(e) => e.preventDefault()}>
          <Smile size={22} />
        </IconButton>
        <IconButton label="Attach files" className={BTN} onClick={() => void pick()} data-testid="attach-btn">
          <Paperclip size={22} />
        </IconButton>
        <input
          ref={fileInput}
          type="file"
          multiple
          className="hidden"
          data-testid="file-input"
          onChange={(e) => {
            const files = Array.from(e.target.files ?? []);
            if (files.length) addFiles(files.map((file) => ({ file })));
            e.target.value = '';
          }}
        />
        <textarea
          ref={taRef}
          rows={1}
          value={text}
          maxLength={LIMITS.textMax}
          onChange={(e) => setText(e.target.value)}
          onPaste={(e) => {
            const files = Array.from(e.clipboardData.files);
            if (files.length) {
              e.preventDefault();
              addFiles(files.map((file) => ({ file: file.name ? file : new File([file], `pasted-${Date.now()}.${(file.type.split('/')[1] || 'png').replace(/[^a-z0-9]/gi, '')}`, { type: file.type }) })));
            }
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey && !coarse && !e.nativeEvent.isComposing) {
              e.preventDefault();
              void send();
            }
          }}
          placeholder={pending.length ? 'Add a caption (optional)' : 'Type a message'}
          aria-label="Message"
          data-testid="composer-input"
          className="mx-0.5 max-h-40 min-h-11 min-w-0 flex-1 resize-none rounded-2xl border border-line bg-surface-2 px-4 py-3 text-[15px] leading-5 outline-none focus:border-brand sm:mx-0 sm:min-h-10 sm:py-2.5"
        />
        <button
          type="button"
          onClick={() => void send()}
          disabled={busy || (!text.trim() && !pending.length)}
          aria-label="Send"
          data-testid="send-btn"
          onMouseDown={(e) => e.preventDefault()}
          className="inline-flex h-11 w-11 shrink-0 touch-manipulation items-center justify-center rounded-full bg-brand text-on-brand transition-opacity hover:bg-brand-hover disabled:opacity-40"
        >
          <SendHorizontal size={20} />
        </button>
      </div>
    </div>
  );
}
