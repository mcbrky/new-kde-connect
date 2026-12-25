import { useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowDownLeft,
  ArrowUpRight,
  ExternalLink,
  FileText,
  Image as ImageIcon,
  Link2,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import type { Device, FileTransfer } from '../../types';
import type { Translations } from '../../i18n';
import { formatBytes } from '../../data/initialState';
import { M3_EASE } from '../M3Controls';

interface ShareViewProps {
  activeDevice: Device;
  transfers: FileTransfer[];
  onSendFiles: (files: File[]) => void;
  onSendUrl: (url: string) => void;
  onCancelTransfer: (id: string) => void;
  onClearHistory: () => void;
  t: Translations;
}

export function ShareView({
  activeDevice,
  transfers,
  onSendFiles,
  onSendUrl,
  onCancelTransfer,
  onClearHistory,
  t,
}: ShareViewProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const [urlDraft, setUrlDraft] = useState('');

  const activeQueue = transfers.filter((tr) => tr.status === 'transferring');
  const history = transfers.filter((tr) => tr.status !== 'transferring');

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragging(false);
    const files = Array.from(e.dataTransfer.files);
    if (files.length > 0) onSendFiles(files);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    if (files.length > 0) onSendFiles(files);
    e.target.value = '';
  };

  const handleUrlSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const value = urlDraft.trim();
    if (!value) return;
    const normalized = /^https?:\/\//i.test(value) ? value : `https://${value}`;
    onSendUrl(normalized);
    setUrlDraft('');
  };

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-6">
      {/* Drag & Drop File Dropzone */}
      <section
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={handleDrop}
        className={`flex flex-col items-center justify-center rounded-[28px] border-2 border-dashed px-6 py-12 text-center transition-colors ${
          dragging
            ? 'border-m3-primary bg-m3-primary-container/35'
            : 'border-m3-outline-variant bg-m3-surface'
        }`}
      >
        <input
          ref={inputRef}
          type="file"
          multiple
          onChange={handleFileChange}
          className="hidden"
        />
        <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-m3-primary-container text-m3-on-primary-container">
          <Upload className="h-6 w-6" />
        </span>
        <h2 className="mt-4 text-lg font-semibold text-m3-on-surface">
          {t.share.dropTitle}
        </h2>
        <p className="mt-1 max-w-md text-sm text-m3-on-surface-variant">
          {t.share.dropSubtitle} · {activeDevice.name}
        </p>
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          className="mt-5 inline-flex min-h-[42px] items-center gap-2 rounded-full bg-m3-primary px-6 py-2.5 text-sm font-medium text-m3-on-primary hover:opacity-92 transition-opacity cursor-pointer"
        >
          <Upload className="h-4 w-4" />
          <span>{t.share.chooseFiles}</span>
        </button>
      </section>

      {/* Send URL Directly */}
      <section className="rounded-[28px] bg-m3-surface p-5">
        <form onSubmit={handleUrlSubmit} className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <Link2 className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-m3-on-surface-variant" />
            <input
              type="text"
              value={urlDraft}
              onChange={(e) => setUrlDraft(e.target.value)}
              placeholder={t.share.urlPlaceholder}
              className="w-full rounded-full bg-m3-surface-low py-2.5 pl-11 pr-4 text-sm text-m3-on-surface placeholder:text-m3-on-surface-variant/75 focus:bg-m3-surface-container focus:outline-none"
            />
          </div>
          <button
            type="submit"
            disabled={!urlDraft.trim()}
            className="inline-flex min-h-[42px] shrink-0 items-center justify-center gap-2 rounded-full bg-m3-primary-container px-5 py-2.5 text-sm font-medium text-m3-on-primary-container hover:opacity-90 disabled:opacity-45 transition-opacity cursor-pointer whitespace-nowrap"
          >
            <ExternalLink className="h-4 w-4" />
            <span>{t.share.openOnDevice}</span>
          </button>
        </form>
      </section>

      {/* Active Transfer Queue */}
      <AnimatePresence>
        {activeQueue.length > 0 && (
          <motion.section
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.2, ease: M3_EASE }}
            className="rounded-[28px] bg-m3-surface p-6"
          >
            <h3 className="mb-4 text-base font-semibold text-m3-on-surface">
              {t.share.queueTitle}
            </h3>
            <div className="flex flex-col gap-4">
              {activeQueue.map((tr) => (
                <div key={tr.id} className="rounded-2xl bg-m3-surface-low p-4">
                  <div className="flex items-center justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-m3-on-surface">{tr.name}</p>
                      <p className="mt-0.5 text-xs text-m3-on-surface-variant tabular">
                        {tr.deviceName} · {formatBytes(tr.sizeBytes)} · {tr.speedMBps.toFixed(1)} MB/s
                      </p>
                    </div>
                    <div className="flex items-center gap-3 shrink-0">
                      <span className="text-sm font-semibold text-m3-primary tabular">
                        {tr.progress}%
                      </span>
                      <button
                        type="button"
                        onClick={() => onCancelTransfer(tr.id)}
                        aria-label={t.common.cancel}
                        className="flex h-8 w-8 items-center justify-center rounded-full text-m3-on-surface-variant hover:bg-m3-surface-container cursor-pointer"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                  <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-m3-surface-high">
                    <motion.div
                      className="h-full rounded-full bg-m3-primary"
                      animate={{ width: `${tr.progress}%` }}
                      transition={{ duration: 0.18, ease: 'linear' }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </motion.section>
        )}
      </AnimatePresence>

      {/* Transfer History */}
      <section className="rounded-[28px] bg-m3-surface p-6">
        <div className="mb-3 flex items-center justify-between">
          <h3 className="text-base font-semibold text-m3-on-surface">
            {t.share.historyTitle}
          </h3>
          {history.length > 0 && (
            <button
              type="button"
              onClick={onClearHistory}
              className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium text-m3-on-surface-variant hover:bg-m3-surface-container hover:text-m3-on-surface cursor-pointer"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>{t.common.clearAll}</span>
            </button>
          )}
        </div>

        {history.length === 0 ? (
          <p className="py-10 text-center text-sm text-m3-on-surface-variant">
            {t.share.emptyHistory}
          </p>
        ) : (
          <div className="flex flex-col divide-y divide-m3-outline-variant/60">
            {history.map((tr) => (
              <div key={tr.id} className="flex items-center justify-between gap-4 py-3.5">
                <div className="flex min-w-0 flex-1 items-center gap-3.5">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-m3-surface-container text-m3-on-surface-variant">
                    {tr.type === 'photo' ? (
                      <ImageIcon className="h-4 w-4" />
                    ) : tr.type === 'url' ? (
                      <Link2 className="h-4 w-4" />
                    ) : (
                      <FileText className="h-4 w-4" />
                    )}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-m3-on-surface">{tr.name}</p>
                    <p className="mt-0.5 flex flex-wrap items-center gap-x-2 text-xs text-m3-on-surface-variant tabular">
                      <span className="inline-flex items-center gap-1">
                        {tr.direction === 'received' ? (
                          <ArrowDownLeft className="h-3 w-3 text-m3-primary" />
                        ) : (
                          <ArrowUpRight className="h-3 w-3" />
                        )}
                        {tr.deviceName}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{formatBytes(tr.sizeBytes)}</span>
                      <span aria-hidden="true">·</span>
                      <span>{tr.timestamp}</span>
                    </p>
                  </div>
                </div>
                <span className="shrink-0 text-xs font-medium text-m3-on-surface-variant">
                  {tr.status === 'cancelled' ? t.share.cancelled : t.share.completed}
                </span>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
