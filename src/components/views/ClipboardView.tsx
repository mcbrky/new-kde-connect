import { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowDownLeft,
  ArrowUpRight,
  ClipboardPaste,
  Copy,
  Eye,
  EyeOff,
  Pin,
  Search,
  Send,
  Sparkles,
  Trash2,
} from 'lucide-react';
import type { ClipboardItem, ClipboardKind, Device } from '../../types';
import type { Translations } from '../../i18n';
import { M3_EASE, M3SegmentedControl, M3Switch } from '../M3Controls';

interface ClipboardViewProps {
  items: ClipboardItem[];
  activeDevice: Device;
  autoSync: boolean;
  onToggleAutoSync: (v: boolean) => void;
  ignoreSensitive: boolean;
  onToggleIgnoreSensitive: (v: boolean) => void;
  onPushClipboard: (content: string, kind?: ClipboardKind) => void;
  onReadSystemClipboard: () => void;
  onSimulateIncoming: () => void;
  onCopyItem: (content: string) => void;
  onTogglePin: (id: string) => void;
  onDeleteItem: (id: string) => void;
  onClearAll: () => void;
  t: Translations;
}

type ClipFilter = 'all' | 'text' | 'url' | 'code' | 'pinned';

export function ClipboardView({
  items,
  activeDevice,
  autoSync,
  onToggleAutoSync,
  ignoreSensitive,
  onToggleIgnoreSensitive,
  onPushClipboard,
  onReadSystemClipboard,
  onSimulateIncoming,
  onCopyItem,
  onTogglePin,
  onDeleteItem,
  onClearAll,
  t,
}: ClipboardViewProps) {
  const [draft, setDraft] = useState('');
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<ClipFilter>('all');
  const [revealedIds, setRevealedIds] = useState<Set<string>>(new Set());

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return [...items]
      .sort((a, b) => Number(b.pinned) - Number(a.pinned))
      .filter((item) => {
        if (filter === 'pinned' && !item.pinned) return false;
        if (filter !== 'all' && filter !== 'pinned' && item.kind !== filter) return false;
        if (!q) return true;
        return (
          item.content.toLowerCase().includes(q) ||
          item.sourceDeviceName.toLowerCase().includes(q)
        );
      });
  }, [items, search, filter]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft.trim()) return;
    onPushClipboard(draft.trim());
    setDraft('');
  };

  const toggleReveal = (id: string) => {
    setRevealedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-6">
      {/* Auto Sync Controls Panel */}
      <section className="rounded-[28px] bg-m3-surface p-6">
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 md:divide-x md:divide-m3-outline-variant/60">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h2 className="text-base font-semibold text-m3-on-surface">
                {t.clipboard.autoSync}
              </h2>
              <p className="mt-1 text-sm text-m3-on-surface-variant">
                {t.clipboard.autoSyncDesc}
              </p>
            </div>
            <M3Switch
              checked={autoSync}
              onChange={onToggleAutoSync}
              label={t.clipboard.autoSync}
            />
          </div>

          <div className="flex items-start justify-between gap-4 md:pl-6">
            <div>
              <h2 className="text-base font-semibold text-m3-on-surface">
                {t.clipboard.ignoreSensitive}
              </h2>
              <p className="mt-1 text-sm text-m3-on-surface-variant">
                {t.clipboard.ignoreSensitiveDesc}
              </p>
            </div>
            <M3Switch
              checked={ignoreSensitive}
              onChange={onToggleIgnoreSensitive}
              label={t.clipboard.ignoreSensitive}
            />
          </div>
        </div>

        {/* Instant Push Composer */}
        <form onSubmit={handleSubmit} className="mt-6 flex flex-col gap-3 border-t border-m3-outline-variant/60 pt-5">
          <textarea
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            rows={2}
            placeholder={t.clipboard.placeholder}
            className="w-full resize-none rounded-2xl bg-m3-surface-low px-4 py-3 text-sm text-m3-on-surface placeholder:text-m3-on-surface-variant/75 focus:bg-m3-surface-container focus:outline-none"
          />
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={onReadSystemClipboard}
                className="inline-flex min-h-[40px] items-center gap-2 rounded-full bg-m3-surface-container px-4 py-2 text-xs font-medium text-m3-on-surface hover:bg-m3-surface-high transition-colors cursor-pointer"
              >
                <ClipboardPaste className="h-3.5 w-3.5" />
                <span>{t.clipboard.syncFromSystem}</span>
              </button>
              <button
                type="button"
                onClick={onSimulateIncoming}
                className="inline-flex min-h-[40px] items-center gap-2 rounded-full bg-m3-surface-container px-4 py-2 text-xs font-medium text-m3-on-surface hover:bg-m3-surface-high transition-colors cursor-pointer"
              >
                <Sparkles className="h-3.5 w-3.5" />
                <span>{t.clipboard.simulateIncoming}</span>
              </button>
            </div>

            <button
              type="submit"
              disabled={!draft.trim()}
              className="inline-flex min-h-[40px] items-center gap-2 rounded-full bg-m3-primary px-5 py-2 text-sm font-medium text-m3-on-primary hover:opacity-92 disabled:opacity-45 transition-opacity cursor-pointer whitespace-nowrap"
            >
              <Send className="h-3.5 w-3.5" />
              <span>
                {t.clipboard.pushToDevice} · {activeDevice.name}
              </span>
            </button>
          </div>
        </form>
      </section>

      {/* Search & Segmented Filter Toolbar */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <M3SegmentedControl<ClipFilter>
          layoutId="clipboardFilter"
          value={filter}
          onChange={setFilter}
          options={[
            { value: 'all', label: t.clipboard.filterAll },
            { value: 'text', label: t.clipboard.filterText },
            { value: 'url', label: t.clipboard.filterLinks },
            { value: 'code', label: t.clipboard.filterCode },
            { value: 'pinned', label: t.clipboard.filterPinned },
          ]}
        />

        <div className="flex items-center gap-2">
          <div className="relative flex-1 sm:w-64">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-m3-on-surface-variant" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t.common.search}
              className="w-full rounded-full bg-m3-surface py-2 pl-9 pr-4 text-sm text-m3-on-surface placeholder:text-m3-on-surface-variant/75 focus:outline-none"
            />
          </div>
          {items.length > 0 && (
            <button
              type="button"
              onClick={onClearAll}
              className="shrink-0 rounded-full px-3.5 py-2 text-xs font-medium text-m3-on-surface-variant hover:bg-m3-surface-container hover:text-m3-on-surface transition-colors cursor-pointer whitespace-nowrap"
            >
              {t.common.clearAll}
            </button>
          )}
        </div>
      </div>

      {/* Clipboard History Stream */}
      <section className="rounded-[28px] bg-m3-surface p-3 sm:p-4">
        {filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-14 text-center">
            <ClipboardPaste className="h-8 w-8 text-m3-on-surface-variant/50" />
            <p className="mt-3 text-base font-medium text-m3-on-surface">
              {t.clipboard.emptyTitle}
            </p>
            <p className="mt-1 max-w-sm text-sm text-m3-on-surface-variant">
              {t.clipboard.emptyDesc}
            </p>
          </div>
        ) : (
          <div className="flex flex-col divide-y divide-m3-outline-variant/55">
            <AnimatePresence initial={false}>
              {filtered.map((item) => {
                const isMasked = item.sensitive && !revealedIds.has(item.id);
                return (
                  <motion.div
                    key={item.id}
                    layout
                    initial={{ opacity: 0, y: -8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, height: 0 }}
                    transition={{ duration: 0.18, ease: M3_EASE }}
                    className="flex flex-col gap-3 px-3 py-4 sm:flex-row sm:items-start sm:justify-between"
                  >
                    <div className="flex min-w-0 flex-1 items-start gap-3">
                      <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-m3-surface-container text-m3-on-surface-variant">
                        {item.direction === 'incoming' ? (
                          <ArrowDownLeft className="h-4 w-4 text-m3-primary" />
                        ) : (
                          <ArrowUpRight className="h-4 w-4" />
                        )}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p
                          className={`break-words text-sm leading-relaxed text-m3-on-surface ${
                            item.kind === 'code' || isMasked ? 'font-mono text-[13px]' : ''
                          }`}
                        >
                          {isMasked ? '••••••••••••••••••••••••' : item.content}
                        </p>
                        <p className="mt-1 flex flex-wrap items-center gap-x-2 text-xs text-m3-on-surface-variant">
                          <span>{item.sourceDeviceName}</span>
                          <span aria-hidden="true">·</span>
                          <span>{item.timestamp}</span>
                          <span aria-hidden="true">·</span>
                          <span className="capitalize">{item.kind}</span>
                          {item.pinned && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="text-m3-primary font-medium">{t.clipboard.filterPinned}</span>
                            </>
                          )}
                          {item.sensitive && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span>{t.clipboard.sensitiveMasked}</span>
                            </>
                          )}
                        </p>
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-1 self-end sm:self-start">
                      {item.sensitive && (
                        <button
                          type="button"
                          onClick={() => toggleReveal(item.id)}
                          aria-label={isMasked ? t.clipboard.showValue : t.clipboard.hideValue}
                          className="flex h-9 w-9 items-center justify-center rounded-full text-m3-on-surface-variant hover:bg-m3-surface-container hover:text-m3-on-surface transition-colors cursor-pointer"
                        >
                          {isMasked ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => onCopyItem(item.content)}
                        aria-label={t.common.copy}
                        title={t.common.copy}
                        className="flex h-9 w-9 items-center justify-center rounded-full text-m3-on-surface-variant hover:bg-m3-surface-container hover:text-m3-on-surface transition-colors cursor-pointer"
                      >
                        <Copy className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onPushClipboard(item.content, item.kind)}
                        aria-label={t.clipboard.resend}
                        title={t.clipboard.resend}
                        className="flex h-9 w-9 items-center justify-center rounded-full text-m3-on-surface-variant hover:bg-m3-surface-container hover:text-m3-on-surface transition-colors cursor-pointer"
                      >
                        <Send className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onTogglePin(item.id)}
                        aria-label={item.pinned ? t.clipboard.unpin : t.clipboard.pin}
                        title={item.pinned ? t.clipboard.unpin : t.clipboard.pin}
                        className={`flex h-9 w-9 items-center justify-center rounded-full transition-colors cursor-pointer ${
                          item.pinned
                            ? 'bg-m3-primary-container text-m3-on-primary-container'
                            : 'text-m3-on-surface-variant hover:bg-m3-surface-container hover:text-m3-on-surface'
                        }`}
                      >
                        <Pin className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteItem(item.id)}
                        aria-label={t.common.delete}
                        title={t.common.delete}
                        className="flex h-9 w-9 items-center justify-center rounded-full text-m3-on-surface-variant hover:bg-m3-surface-container hover:text-m3-on-surface transition-colors cursor-pointer"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </motion.div>
                );
              })}
            </AnimatePresence>
          </div>
        )}
      </section>
    </div>
  );
}
