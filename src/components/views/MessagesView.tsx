import { useMemo, useState } from 'react';
import { ChevronLeft, Copy, Plus, Search, Send } from 'lucide-react';
import type { SmsThread } from '../../types';
import type { Translations } from '../../i18n';
import { ModalSheet } from '../M3Controls';

interface MessagesViewProps {
  threads: SmsThread[];
  onSendMessage: (threadId: string, text: string) => void;
  onMarkRead: (threadId: string) => void;
  onCreateThread: (contact: string, phone: string, text: string) => void;
  onCopyText: (text: string) => void;
  t: Translations;
}

function extractOtp(text: string): string | null {
  const match = text.match(/\b(\d{4,8})\b/);
  return match ? match[1] : null;
}

export function MessagesView({
  threads,
  onSendMessage,
  onMarkRead,
  onCreateThread,
  onCopyText,
  t,
}: MessagesViewProps) {
  const [selectedId, setSelectedId] = useState<string>(threads[0]?.id ?? '');
  const [mobileShowThread, setMobileShowThread] = useState(false);
  const [search, setSearch] = useState('');
  const [draft, setDraft] = useState('');
  const [newOpen, setNewOpen] = useState(false);
  const [newContact, setNewContact] = useState('');
  const [newPhone, setNewPhone] = useState('');
  const [newBody, setNewBody] = useState('');

  const filteredThreads = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return threads;
    return threads.filter(
      (th) =>
        th.contact.toLowerCase().includes(q) ||
        th.phone.toLowerCase().includes(q) ||
        th.messages.some((m) => m.text.toLowerCase().includes(q))
    );
  }, [threads, search]);

  const activeThread = threads.find((th) => th.id === selectedId) ?? threads[0];

  const handleSelect = (id: string) => {
    setSelectedId(id);
    setMobileShowThread(true);
    onMarkRead(id);
  };

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeThread || !draft.trim()) return;
    onSendMessage(activeThread.id, draft.trim());
    setDraft('');
  };

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newContact.trim() || !newBody.trim()) return;
    onCreateThread(newContact.trim(), newPhone.trim() || 'SMS', newBody.trim());
    setNewContact('');
    setNewPhone('');
    setNewBody('');
    setNewOpen(false);
  };

  return (
    <div className="mx-auto grid w-full max-w-6xl grid-cols-1 gap-5 lg:grid-cols-[320px_1fr] min-h-[540px]">
      {/* Thread List */}
      <section
        className={`flex flex-col rounded-[28px] bg-m3-surface p-4 ${
          mobileShowThread ? 'hidden lg:flex' : 'flex'
        }`}
      >
        <div className="mb-3 flex items-center gap-2">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-m3-on-surface-variant" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t.common.search}
              className="w-full rounded-full bg-m3-surface-low py-2 pl-9 pr-3 text-sm text-m3-on-surface placeholder:text-m3-on-surface-variant/75 focus:outline-none"
            />
          </div>
          <button
            type="button"
            onClick={() => setNewOpen(true)}
            aria-label={t.messages.newMessage}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-m3-primary-container text-m3-on-primary-container hover:opacity-90 cursor-pointer"
          >
            <Plus className="h-4 w-4" />
          </button>
        </div>

        <div className="flex flex-1 flex-col gap-1 overflow-y-auto">
          {filteredThreads.map((th) => {
            const active = th.id === activeThread?.id;
            const lastMsg = th.messages[th.messages.length - 1];
            return (
              <button
                key={th.id}
                type="button"
                onClick={() => handleSelect(th.id)}
                className={`flex w-full flex-col rounded-2xl px-3.5 py-3 text-left transition-colors cursor-pointer ${
                  active
                    ? 'bg-m3-primary-container text-m3-on-primary-container'
                    : 'hover:bg-m3-surface-low text-m3-on-surface'
                }`}
              >
                <div className="flex items-baseline justify-between gap-2">
                  <span className="truncate text-sm font-semibold">{th.contact}</span>
                  <span className="shrink-0 text-[11px] opacity-75 tabular">{th.lastTime}</span>
                </div>
                <div className="mt-0.5 flex items-center justify-between gap-2">
                  <span className="truncate text-xs opacity-80">{lastMsg?.text}</span>
                  {th.unread > 0 && !active && (
                    <span className="shrink-0 text-[11px] font-semibold text-m3-primary tabular">
                      {th.unread}
                    </span>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Active Conversation */}
      <section
        className={`flex flex-col rounded-[28px] bg-m3-surface ${
          mobileShowThread ? 'flex' : 'hidden lg:flex'
        }`}
      >
        {activeThread && (
          <>
            <div className="flex items-center gap-3 border-b border-m3-outline-variant/60 px-5 py-4">
              <button
                type="button"
                onClick={() => setMobileShowThread(false)}
                aria-label={t.common.back}
                className="flex h-9 w-9 items-center justify-center rounded-full text-m3-on-surface-variant hover:bg-m3-surface-container lg:hidden cursor-pointer"
              >
                <ChevronLeft className="h-5 w-5" />
              </button>
              <div className="min-w-0">
                <h3 className="truncate text-base font-semibold text-m3-on-surface">
                  {activeThread.contact}
                </h3>
                <p className="text-xs text-m3-on-surface-variant tabular">
                  {activeThread.phone} · {t.messages.autoReplyNote}
                </p>
              </div>
            </div>

            <div className="flex flex-1 flex-col gap-3 overflow-y-auto p-5 max-h-[420px]">
              {activeThread.messages.map((msg) => {
                const otp = msg.sender === 'them' ? extractOtp(msg.text) : null;
                return (
                  <div
                    key={msg.id}
                    className={`flex flex-col ${
                      msg.sender === 'me' ? 'items-end' : 'items-start'
                    }`}
                  >
                    <div
                      className={`max-w-[82%] rounded-3xl px-4 py-2.5 text-sm leading-relaxed ${
                        msg.sender === 'me'
                          ? 'bg-m3-primary text-m3-on-primary rounded-br-lg'
                          : 'bg-m3-surface-container text-m3-on-surface rounded-bl-lg'
                      }`}
                    >
                      {msg.text}
                    </div>
                    <div className="mt-1 flex items-center gap-2 px-1.5 text-[11px] text-m3-on-surface-variant tabular">
                      <span>{msg.time}</span>
                      {otp && (
                        <button
                          type="button"
                          onClick={() => onCopyText(otp)}
                          className="inline-flex items-center gap-1 font-medium text-m3-primary hover:underline cursor-pointer"
                        >
                          <Copy className="h-3 w-3" />
                          <span>
                            {t.messages.copyOtp} {otp}
                          </span>
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            <form
              onSubmit={handleSend}
              className="flex items-center gap-2.5 border-t border-m3-outline-variant/60 p-4"
            >
              <input
                type="text"
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                placeholder={t.messages.messagePlaceholder}
                className="flex-1 rounded-full bg-m3-surface-low px-4 py-2.5 text-sm text-m3-on-surface placeholder:text-m3-on-surface-variant/75 focus:bg-m3-surface-container focus:outline-none"
              />
              <button
                type="submit"
                disabled={!draft.trim()}
                aria-label={t.common.send}
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-m3-primary text-m3-on-primary hover:opacity-92 disabled:opacity-45 cursor-pointer"
              >
                <Send className="h-4 w-4" />
              </button>
            </form>
          </>
        )}
      </section>

      <ModalSheet
        open={newOpen}
        onClose={() => setNewOpen(false)}
        title={t.messages.newMessage}
      >
        <form onSubmit={handleCreate} className="flex flex-col gap-4">
          <input
            type="text"
            required
            value={newContact}
            onChange={(e) => setNewContact(e.target.value)}
            placeholder={t.messages.recipientPlaceholder}
            className="w-full rounded-2xl bg-m3-surface-low px-4 py-3 text-sm text-m3-on-surface placeholder:text-m3-on-surface-variant/75 focus:bg-m3-surface-container focus:outline-none"
          />
          <input
            type="text"
            value={newPhone}
            onChange={(e) => setNewPhone(e.target.value)}
            placeholder={t.messages.phonePlaceholder}
            className="w-full rounded-2xl bg-m3-surface-low px-4 py-3 text-sm text-m3-on-surface placeholder:text-m3-on-surface-variant/75 focus:bg-m3-surface-container focus:outline-none"
          />
          <textarea
            required
            rows={3}
            value={newBody}
            onChange={(e) => setNewBody(e.target.value)}
            placeholder={t.messages.messagePlaceholder}
            className="w-full resize-none rounded-2xl bg-m3-surface-low px-4 py-3 text-sm text-m3-on-surface placeholder:text-m3-on-surface-variant/75 focus:bg-m3-surface-container focus:outline-none"
          />
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setNewOpen(false)}
              className="rounded-full px-5 py-2.5 text-sm font-medium text-m3-on-surface-variant hover:bg-m3-surface-container cursor-pointer"
            >
              {t.common.cancel}
            </button>
            <button
              type="submit"
              className="rounded-full bg-m3-primary px-6 py-2.5 text-sm font-medium text-m3-on-primary cursor-pointer"
            >
              {t.common.send}
            </button>
          </div>
        </form>
      </ModalSheet>
    </div>
  );
}
