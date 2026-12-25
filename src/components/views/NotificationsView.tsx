import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Bell, BellOff, MessageSquareReply, Send, Sparkles, X } from 'lucide-react';
import type { NotificationItem } from '../../types';
import type { Translations } from '../../i18n';
import { M3_EASE } from '../M3Controls';

interface NotificationsViewProps {
  notifications: NotificationItem[];
  mutedApps: string[];
  onDismiss: (id: string) => void;
  onClearAll: () => void;
  onReply: (id: string, text: string) => void;
  onToggleMuteApp: (app: string) => void;
  onSimulateNotification: () => void;
  t: Translations;
}

export function NotificationsView({
  notifications,
  mutedApps,
  onDismiss,
  onClearAll,
  onReply,
  onToggleMuteApp,
  onSimulateNotification,
  t,
}: NotificationsViewProps) {
  const [replyOpenId, setReplyOpenId] = useState<string | null>(null);
  const [replyDraft, setReplyDraft] = useState('');

  const handleSendReply = (id: string) => {
    if (!replyDraft.trim()) return;
    onReply(id, replyDraft.trim());
    setReplyDraft('');
    setReplyOpenId(null);
  };

  return (
    <div className="mx-auto flex w-full max-w-4xl flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onSimulateNotification}
          className="inline-flex min-h-[40px] items-center gap-2 rounded-full bg-m3-surface px-4 py-2 text-xs font-medium text-m3-on-surface hover:bg-m3-surface-container transition-colors cursor-pointer"
        >
          <Sparkles className="h-3.5 w-3.5 text-m3-primary" />
          <span>{t.notifications.simulateNew}</span>
        </button>

        {notifications.length > 0 && (
          <button
            type="button"
            onClick={onClearAll}
            className="rounded-full px-4 py-2 text-xs font-medium text-m3-on-surface-variant hover:bg-m3-surface-container hover:text-m3-on-surface transition-colors cursor-pointer"
          >
            {t.common.clearAll}
          </button>
        )}
      </div>

      {/* Notification Stream */}
      <section className="rounded-[28px] bg-m3-surface p-3 sm:p-4">
        {notifications.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-14 text-center">
            <Bell className="h-8 w-8 text-m3-on-surface-variant/50" />
            <p className="mt-3 text-base font-medium text-m3-on-surface">
              {t.notifications.emptyTitle}
            </p>
            <p className="mt-1 max-w-sm text-sm text-m3-on-surface-variant">
              {t.notifications.emptyDesc}
            </p>
          </div>
        ) : (
          <div className="flex flex-col divide-y divide-m3-outline-variant/60">
            <AnimatePresence initial={false}>
              {notifications.map((n) => {
                const isMuted = mutedApps.includes(n.app);
                const isReplying = replyOpenId === n.id;
                return (
                  <motion.div
                    key={n.id}
                    layout
                    initial={{ opacity: 0, y: -8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, height: 0 }}
                    transition={{ duration: 0.18, ease: M3_EASE }}
                    className="flex flex-col gap-3 px-3 py-4"
                  >
                    <div className="flex items-start justify-between gap-4">
                      <div className="min-w-0 flex-1">
                        <p className="text-xs text-m3-on-surface-variant">
                          {n.app} · {n.deviceName} · {n.time}
                        </p>
                        <h3 className="mt-1 text-sm font-semibold text-m3-on-surface">
                          {n.title}
                        </h3>
                        <p className="mt-0.5 text-sm leading-relaxed text-m3-on-surface-variant">
                          {n.body}
                        </p>
                        {n.repliedText && (
                          <p className="mt-2 text-xs font-medium text-m3-primary">
                            {t.common.reply}: {n.repliedText}
                          </p>
                        )}
                      </div>

                      <div className="flex shrink-0 items-center gap-1">
                        {n.replyable && (
                          <button
                            type="button"
                            onClick={() => {
                              setReplyOpenId(isReplying ? null : n.id);
                              setReplyDraft('');
                            }}
                            aria-label={t.common.reply}
                            title={t.common.reply}
                            className="flex h-9 w-9 items-center justify-center rounded-full text-m3-on-surface-variant hover:bg-m3-surface-container hover:text-m3-on-surface cursor-pointer"
                          >
                            <MessageSquareReply className="h-4 w-4" />
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => onToggleMuteApp(n.app)}
                          aria-label={isMuted ? t.notifications.unmuteApp : t.notifications.muteApp}
                          title={isMuted ? t.notifications.unmuteApp : t.notifications.muteApp}
                          className={`flex h-9 w-9 items-center justify-center rounded-full transition-colors cursor-pointer ${
                            isMuted
                              ? 'bg-m3-surface-container text-m3-primary'
                              : 'text-m3-on-surface-variant hover:bg-m3-surface-container'
                          }`}
                        >
                          {isMuted ? <BellOff className="h-4 w-4" /> : <Bell className="h-4 w-4" />}
                        </button>
                        <button
                          type="button"
                          onClick={() => onDismiss(n.id)}
                          aria-label={t.common.dismiss}
                          title={t.common.dismiss}
                          className="flex h-9 w-9 items-center justify-center rounded-full text-m3-on-surface-variant hover:bg-m3-surface-container hover:text-m3-on-surface cursor-pointer"
                        >
                          <X className="h-4 w-4" />
                        </button>
                      </div>
                    </div>

                    {isReplying && (
                      <div className="flex items-center gap-2 pt-1">
                        <input
                          type="text"
                          value={replyDraft}
                          autoFocus
                          onChange={(e) => setReplyDraft(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') handleSendReply(n.id);
                          }}
                          placeholder={t.notifications.replyPlaceholder}
                          className="flex-1 rounded-full bg-m3-surface-low px-4 py-2 text-sm text-m3-on-surface placeholder:text-m3-on-surface-variant/75 focus:bg-m3-surface-container focus:outline-none"
                        />
                        <button
                          type="button"
                          onClick={() => handleSendReply(n.id)}
                          className="inline-flex h-9 items-center gap-1.5 rounded-full bg-m3-primary px-4 text-xs font-medium text-m3-on-primary cursor-pointer"
                        >
                          <Send className="h-3.5 w-3.5" />
                          <span>{t.common.send}</span>
                        </button>
                      </div>
                    )}
                  </motion.div>
                );
              })}
            </AnimatePresence>
          </div>
        )}
      </section>

      {mutedApps.length > 0 && (
        <section className="rounded-[24px] bg-m3-surface p-5">
          <p className="text-xs font-medium text-m3-on-surface-variant">
            {t.notifications.mutedApps}
          </p>
          <div className="mt-2.5 flex flex-wrap gap-2">
            {mutedApps.map((app) => (
              <button
                key={app}
                type="button"
                onClick={() => onToggleMuteApp(app)}
                className="inline-flex items-center gap-1.5 rounded-full bg-m3-surface-container px-3.5 py-1.5 text-xs font-medium text-m3-on-surface hover:bg-m3-surface-high cursor-pointer"
              >
                <span>{app}</span>
                <X className="h-3 w-3" />
              </button>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
