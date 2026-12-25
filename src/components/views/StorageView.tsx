import { useMemo, useState } from 'react';
import {
  ChevronRight,
  Download,
  FileArchive,
  FileText,
  Folder,
  Image as ImageIcon,
  Music,
  Search,
} from 'lucide-react';
import type { Device, FileEntry } from '../../types';
import type { Translations } from '../../i18n';
import { formatBytes } from '../../data/initialState';
import { M3SegmentedControl, ModalSheet } from '../M3Controls';

interface StorageViewProps {
  activeDevice: Device;
  files: FileEntry[];
  onDownloadFile: (entry: FileEntry) => void;
  t: Translations;
}

export function StorageView({ activeDevice, files, onDownloadFile, t }: StorageViewProps) {
  const [currentPath, setCurrentPath] = useState('/');
  const [viewMode, setViewMode] = useState<'list' | 'grid'>('list');
  const [search, setSearch] = useState('');
  const [preview, setPreview] = useState<FileEntry | null>(null);

  const crumbs = useMemo(() => {
    const parts = currentPath.split('/').filter(Boolean);
    return [
      { label: activeDevice.name, path: '/' },
      ...parts.map((part, i) => ({
        label: part,
        path: '/' + parts.slice(0, i + 1).join('/'),
      })),
    ];
  }, [currentPath, activeDevice.name]);

  const entries = useMemo(() => {
    const q = search.trim().toLowerCase();
    return files
      .filter((f) => (q ? f.name.toLowerCase().includes(q) : f.parentPath === currentPath))
      .sort((a, b) => Number(b.isFolder) - Number(a.isFolder) || a.name.localeCompare(b.name));
  }, [files, currentPath, search]);

  const renderIcon = (entry: FileEntry) => {
    if (entry.isFolder) return <Folder className="h-5 w-5 text-m3-primary" />;
    switch (entry.mimeType) {
      case 'image':
        return <ImageIcon className="h-5 w-5 text-m3-on-surface-variant" />;
      case 'audio':
        return <Music className="h-5 w-5 text-m3-on-surface-variant" />;
      case 'archive':
        return <FileArchive className="h-5 w-5 text-m3-on-surface-variant" />;
      default:
        return <FileText className="h-5 w-5 text-m3-on-surface-variant" />;
    }
  };

  const handleOpen = (entry: FileEntry) => {
    if (entry.isFolder) {
      setCurrentPath(entry.path);
      setSearch('');
    } else if (entry.previewUrl) {
      setPreview(entry);
    } else {
      onDownloadFile(entry);
    }
  };

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-5">
      {/* Toolbar: Breadcrumb + Search + View Switcher */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-1 text-sm">
          {crumbs.map((c, idx) => (
            <span key={c.path} className="inline-flex items-center gap-1">
              {idx > 0 && <ChevronRight className="h-4 w-4 text-m3-on-surface-variant/60" />}
              <button
                type="button"
                onClick={() => {
                  setCurrentPath(c.path);
                  setSearch('');
                }}
                className={`rounded-lg px-2 py-1 transition-colors cursor-pointer ${
                  idx === crumbs.length - 1
                    ? 'font-semibold text-m3-on-surface'
                    : 'text-m3-on-surface-variant hover:bg-m3-surface-container'
                }`}
              >
                {c.label}
              </button>
            </span>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative flex-1 sm:w-52">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-m3-on-surface-variant" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t.common.search}
              className="w-full rounded-full bg-m3-surface py-2 pl-9 pr-3 text-sm text-m3-on-surface placeholder:text-m3-on-surface-variant/75 focus:outline-none"
            />
          </div>
          <M3SegmentedControl<'list' | 'grid'>
            layoutId="storageViewMode"
            value={viewMode}
            onChange={setViewMode}
            options={[
              { value: 'list', label: t.storage.listView },
              { value: 'grid', label: t.storage.gridView },
            ]}
          />
        </div>
      </div>

      <section className="rounded-[28px] bg-m3-surface p-4 sm:p-5">
        <p className="mb-3 px-2 text-xs text-m3-on-surface-variant">{t.storage.mountInfo}</p>

        {entries.length === 0 ? (
          <p className="py-14 text-center text-sm text-m3-on-surface-variant">
            {search ? t.common.noResults : t.storage.emptyFolder}
          </p>
        ) : viewMode === 'list' ? (
          <div className="flex flex-col divide-y divide-m3-outline-variant/60">
            {entries.map((entry) => (
              <div
                key={entry.id}
                className="flex items-center justify-between gap-4 px-2 py-3 hover:bg-m3-surface-low rounded-xl transition-colors"
              >
                <button
                  type="button"
                  onClick={() => handleOpen(entry)}
                  className="flex min-w-0 flex-1 items-center gap-3.5 text-left cursor-pointer"
                >
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-m3-surface-container">
                    {entry.previewUrl ? (
                      <img
                        src={entry.previewUrl}
                        alt={entry.name}
                        referrerPolicy="no-referrer"
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      renderIcon(entry)
                    )}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-m3-on-surface">{entry.name}</p>
                    <p className="mt-0.5 text-xs text-m3-on-surface-variant tabular">
                      {entry.isFolder
                        ? entry.modified
                        : `${formatBytes(entry.sizeBytes ?? 0)} · ${entry.modified}`}
                    </p>
                  </div>
                </button>
                {!entry.isFolder && (
                  <button
                    type="button"
                    onClick={() => onDownloadFile(entry)}
                    aria-label={t.common.download}
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-m3-on-surface-variant hover:bg-m3-surface-container hover:text-m3-on-surface cursor-pointer"
                  >
                    <Download className="h-4 w-4" />
                  </button>
                )}
              </div>
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
            {entries.map((entry) => (
              <button
                key={entry.id}
                type="button"
                onClick={() => handleOpen(entry)}
                className="flex flex-col overflow-hidden rounded-2xl bg-m3-surface-low text-left hover:bg-m3-surface-container transition-colors cursor-pointer"
              >
                <div className="flex aspect-[4/3] w-full items-center justify-center bg-m3-surface-container overflow-hidden">
                  {entry.previewUrl ? (
                    <img
                      src={entry.previewUrl}
                      alt={entry.name}
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    renderIcon(entry)
                  )}
                </div>
                <div className="p-3">
                  <p className="truncate text-xs font-medium text-m3-on-surface">{entry.name}</p>
                  <p className="mt-0.5 text-[11px] text-m3-on-surface-variant tabular">
                    {entry.isFolder ? entry.modified : formatBytes(entry.sizeBytes ?? 0)}
                  </p>
                </div>
              </button>
            ))}
          </div>
        )}
      </section>

      <ModalSheet
        open={Boolean(preview)}
        onClose={() => setPreview(null)}
        title={preview?.name ?? ''}
        subtitle={
          preview ? `${formatBytes(preview.sizeBytes ?? 0)} · ${preview.modified}` : undefined
        }
        maxWidthClass="max-w-2xl"
      >
        {preview?.previewUrl && (
          <div className="flex flex-col gap-4">
            <div className="overflow-hidden rounded-2xl bg-m3-surface-container">
              <img
                src={preview.previewUrl}
                alt={preview.name}
                referrerPolicy="no-referrer"
                className="max-h-[58vh] w-full object-contain"
              />
            </div>
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => {
                  onDownloadFile(preview);
                  setPreview(null);
                }}
                className="inline-flex items-center gap-2 rounded-full bg-m3-primary px-5 py-2.5 text-sm font-medium text-m3-on-primary cursor-pointer"
              >
                <Download className="h-4 w-4" />
                <span>{t.common.download}</span>
              </button>
            </div>
          </div>
        )}
      </ModalSheet>
    </div>
  );
}
