import { useMemo, useState } from 'react';
import { Loader2, Pencil, Play, Plus, Search, Terminal, Trash2 } from 'lucide-react';
import type { RemoteCommand } from '../../types';
import type { Translations } from '../../i18n';
import { ModalSheet } from '../M3Controls';

interface CommandsViewProps {
  commands: RemoteCommand[];
  onRunCommand: (id: string) => void;
  runningId: string | null;
  onSaveCommand: (cmd: Omit<RemoteCommand, 'id'>, editId?: string) => void;
  onDeleteCommand: (id: string) => void;
  t: Translations;
}

const CATEGORIES: RemoteCommand['category'][] = [
  'System',
  'Audio & Display',
  'Utilities',
  'Custom',
];

export function CommandsView({
  commands,
  onRunCommand,
  runningId,
  onSaveCommand,
  onDeleteCommand,
  t,
}: CommandsViewProps) {
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editId, setEditId] = useState<string | undefined>(undefined);
  const [name, setName] = useState('');
  const [shell, setShell] = useState('');
  const [category, setCategory] = useState<RemoteCommand['category']>('Custom');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return commands;
    return commands.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.command.toLowerCase().includes(q) ||
        c.category.toLowerCase().includes(q)
    );
  }, [commands, search]);

  const openAdd = () => {
    setEditId(undefined);
    setName('');
    setShell('');
    setCategory('Custom');
    setModalOpen(true);
  };

  const openEdit = (cmd: RemoteCommand) => {
    setEditId(cmd.id);
    setName(cmd.name);
    setShell(cmd.command);
    setCategory(cmd.category);
    setModalOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !shell.trim()) return;
    onSaveCommand({ name: name.trim(), command: shell.trim(), category }, editId);
    setModalOpen(false);
  };

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 sm:max-w-sm">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-m3-on-surface-variant" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t.common.search}
            className="w-full rounded-full bg-m3-surface py-2.5 pl-10 pr-4 text-sm text-m3-on-surface placeholder:text-m3-on-surface-variant/75 focus:outline-none"
          />
        </div>
        <button
          type="button"
          onClick={openAdd}
          className="inline-flex min-h-[42px] items-center justify-center gap-2 rounded-full bg-m3-primary px-5 py-2.5 text-sm font-medium text-m3-on-primary hover:opacity-92 transition-opacity cursor-pointer whitespace-nowrap"
        >
          <Plus className="h-4 w-4" />
          <span>{t.commands.addCommand}</span>
        </button>
      </div>

      <section className="rounded-[28px] bg-m3-surface p-3 sm:p-4">
        {filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-14 text-center">
            <Terminal className="h-8 w-8 text-m3-on-surface-variant/50" />
            <p className="mt-3 text-base font-medium text-m3-on-surface">
              {t.commands.emptyTitle}
            </p>
          </div>
        ) : (
          <div className="flex flex-col divide-y divide-m3-outline-variant/60">
            {filtered.map((cmd) => {
              const isRunning = runningId === cmd.id;
              return (
                <div key={cmd.id} className="flex flex-col gap-3 px-3 py-4">
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-baseline gap-x-2">
                        <h3 className="text-sm font-semibold text-m3-on-surface">{cmd.name}</h3>
                        <span className="text-xs text-m3-on-surface-variant">{cmd.category}</span>
                      </div>
                      <p className="mt-1 truncate font-mono text-xs text-m3-on-surface-variant">
                        {cmd.command}
                      </p>
                    </div>

                    <div className="flex shrink-0 items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => onRunCommand(cmd.id)}
                        disabled={isRunning}
                        className="inline-flex min-h-[38px] items-center gap-2 rounded-full bg-m3-primary-container px-4 py-1.5 text-xs font-medium text-m3-on-primary-container hover:opacity-90 disabled:opacity-60 cursor-pointer"
                      >
                        {isRunning ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <Play className="h-3.5 w-3.5" />
                        )}
                        <span>{t.common.run}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => openEdit(cmd)}
                        aria-label={t.common.edit}
                        className="flex h-9 w-9 items-center justify-center rounded-full text-m3-on-surface-variant hover:bg-m3-surface-container cursor-pointer"
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteCommand(cmd.id)}
                        aria-label={t.common.delete}
                        className="flex h-9 w-9 items-center justify-center rounded-full text-m3-on-surface-variant hover:bg-m3-surface-container cursor-pointer"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>

                  {cmd.lastOutput && (
                    <div className="rounded-2xl bg-m3-surface-low px-4 py-2.5 font-mono text-xs text-m3-on-surface-variant">
                      <span className="text-m3-on-surface">{t.commands.lastOutput}</span>
                      {cmd.lastRunAt ? ` · ${cmd.lastRunAt}` : ''}: {cmd.lastOutput}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>

      <ModalSheet
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editId ? t.commands.editCommand : t.commands.addCommand}
      >
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <label className="flex flex-col gap-1.5 text-sm">
            <span className="font-medium text-m3-on-surface">{t.commands.commandName}</span>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Turn off monitor"
              className="rounded-2xl bg-m3-surface-low px-4 py-3 text-sm text-m3-on-surface focus:bg-m3-surface-container focus:outline-none"
            />
          </label>
          <label className="flex flex-col gap-1.5 text-sm">
            <span className="font-medium text-m3-on-surface">{t.commands.shellCommand}</span>
            <input
              type="text"
              required
              value={shell}
              onChange={(e) => setShell(e.target.value)}
              placeholder="kscreen-doctor --dpms off"
              className="rounded-2xl bg-m3-surface-low px-4 py-3 font-mono text-xs text-m3-on-surface focus:bg-m3-surface-container focus:outline-none"
            />
          </label>
          <label className="flex flex-col gap-1.5 text-sm">
            <span className="font-medium text-m3-on-surface">{t.commands.category}</span>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as RemoteCommand['category'])}
              className="rounded-2xl bg-m3-surface-low px-4 py-3 text-sm text-m3-on-surface focus:bg-m3-surface-container focus:outline-none"
            >
              {CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </label>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="rounded-full px-5 py-2.5 text-sm font-medium text-m3-on-surface-variant hover:bg-m3-surface-container cursor-pointer"
            >
              {t.common.cancel}
            </button>
            <button
              type="submit"
              className="rounded-full bg-m3-primary px-6 py-2.5 text-sm font-medium text-m3-on-primary cursor-pointer"
            >
              {t.common.save}
            </button>
          </div>
        </form>
      </ModalSheet>
    </div>
  );
}
