import { useState } from 'react';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  BatteryCharging,
  BellRing,
  ClipboardCopy,
  Copy,
  Lock,
  MousePointerClick,
  Pause,
  Play,
  Radio,
  RefreshCw,
  Send,
  SkipForward,
  Unlock,
  Upload,
} from 'lucide-react';
import type {
  ClipboardItem,
  Device,
  FileTransfer,
  MediaTrack,
  NavSection,
  NotificationItem,
} from '../../types';
import type { Translations } from '../../i18n';
import { formatBytes, formatDuration } from '../../data/initialState';
import { DeviceIcon } from '../DeviceIcon';
import { M3_EASE, M3Switch, ModalSheet } from '../M3Controls';

interface OverviewViewProps {
  activeDevice: Device;
  devices: Device[];
  autoClipboardSync: boolean;
  onToggleAutoClipboard: (val: boolean) => void;
  clipboard: ClipboardItem[];
  media: MediaTrack;
  onTogglePlay: () => void;
  onNextTrack: () => void;
  notifications: NotificationItem[];
  transfers: FileTransfer[];
  ringingDeviceId: string | null;
  onToggleRing: (device: Device) => void;
  onSendPing: (device: Device) => void;
  onToggleLock: (device: Device) => void;
  onPairDevice: (id: string) => void;
  onUnpairDevice: (id: string) => void;
  onSelectDevice: (id: string) => void;
  onNavigate: (section: NavSection) => void;
  onSyncClipboardNow: () => void;
  onCopyText: (text: string) => void;
  onRefreshDiscovery: () => void;
  t: Translations;
}

export function OverviewView({
  activeDevice,
  devices,
  autoClipboardSync,
  onToggleAutoClipboard,
  clipboard,
  media,
  onTogglePlay,
  onNextTrack,
  notifications,
  transfers,
  ringingDeviceId,
  onToggleRing,
  onSendPing,
  onToggleLock,
  onPairDevice,
  onUnpairDevice,
  onSelectDevice,
  onNavigate,
  onSyncClipboardNow,
  onCopyText,
  onRefreshDiscovery,
  t,
}: OverviewViewProps) {
  const [pairingTarget, setPairingTarget] = useState<Device | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const isRinging = ringingDeviceId === activeDevice.id;
  const otherDevices = devices.filter((d) => d.id !== activeDevice.id);
  const latestClips = clipboard.slice(0, 3);
  const latestNotifs = notifications.slice(0, 3);
  const latestTransfers = transfers.slice(0, 3);

  const batteryRadius = 38;
  const batteryCircumference = 2 * Math.PI * batteryRadius;
  const batteryOffset = batteryCircumference * (1 - activeDevice.battery / 100);

  const handleRefresh = () => {
    setRefreshing(true);
    onRefreshDiscovery();
    window.setTimeout(() => setRefreshing(false), 650);
  };

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6">
      {/* Primary Active Device Hero Panel */}
      <section className="relative overflow-hidden rounded-[28px] bg-m3-surface p-6 sm:p-7">
        {/* Expanding ring sonar animation when ringing */}
        {isRinging && (
          <div className="pointer-events-none absolute -right-12 -top-12 flex h-64 w-64 items-center justify-center">
            {[0, 0.55, 1.1].map((delay) => (
              <motion.span
                key={delay}
                initial={{ scale: 0.35, opacity: 0.5 }}
                animate={{ scale: 1.9, opacity: 0 }}
                transition={{ duration: 1.8, repeat: Infinity, delay, ease: 'easeOut' }}
                className="absolute h-40 w-40 rounded-full border-2 border-m3-primary"
              />
            ))}
          </div>
        )}

        <div className="relative z-10 flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
          <div className="flex items-start gap-5">
            {/* Material 3 Battery Arc + Device Icon */}
            <div className="relative flex h-[92px] w-[92px] shrink-0 items-center justify-center">
              <svg className="h-[92px] w-[92px] -rotate-90" viewBox="0 0 92 92">
                <circle
                  cx="46"
                  cy="46"
                  r={batteryRadius}
                  fill="none"
                  stroke="var(--m3-surface-high)"
                  strokeWidth="6"
                />
                <motion.circle
                  cx="46"
                  cy="46"
                  r={batteryRadius}
                  fill="none"
                  stroke="var(--m3-primary)"
                  strokeWidth="6"
                  strokeLinecap="round"
                  strokeDasharray={batteryCircumference}
                  initial={{ strokeDashoffset: batteryCircumference }}
                  animate={{ strokeDashoffset: batteryOffset }}
                  transition={{ duration: 0.7, ease: M3_EASE }}
                />
              </svg>
              <div className="absolute flex flex-col items-center justify-center text-m3-on-surface">
                <DeviceIcon type={activeDevice.type} className="h-6 w-6 text-m3-primary" />
                <span className="mt-0.5 text-[11px] font-semibold tabular">
                  {activeDevice.battery}%
                </span>
              </div>
            </div>

            <div className="min-w-0">
              <h2 className="text-2xl font-semibold tracking-tight text-m3-on-surface sm:text-[28px]">
                {activeDevice.name}
              </h2>
              <p className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-sm text-m3-on-surface-variant">
                <span>{activeDevice.reachable ? t.common.connected : t.common.offline}</span>
                <span aria-hidden="true">·</span>
                <span>{activeDevice.os}</span>
                <span aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1 tabular">
                  {activeDevice.charging && <BatteryCharging className="h-3.5 w-3.5 text-m3-primary" />}
                  {activeDevice.charging ? t.common.charging : t.common.onBattery}
                </span>
              </p>
              <p className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-m3-on-surface-variant font-mono tabular">
                <span>{activeDevice.ip}</span>
                <span aria-hidden="true">·</span>
                <span>{activeDevice.network}</span>
                <span aria-hidden="true">·</span>
                <span>
                  {t.overview.verificationKey}: {activeDevice.verificationKey}
                </span>
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => onToggleRing(activeDevice)}
              className={`inline-flex min-h-[42px] items-center gap-2 rounded-full px-5 py-2.5 text-sm font-medium transition-colors cursor-pointer whitespace-nowrap ${
                isRinging
                  ? 'bg-m3-on-surface text-m3-surface'
                  : 'bg-m3-primary text-m3-on-primary hover:opacity-92'
              }`}
            >
              <BellRing className="h-4 w-4" />
              <span>{isRinging ? t.overview.stopRing : t.overview.ringPhone}</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('share')}
              className="inline-flex min-h-[42px] items-center gap-2 rounded-full bg-m3-primary-container px-5 py-2.5 text-sm font-medium text-m3-on-primary-container hover:opacity-90 transition-opacity cursor-pointer whitespace-nowrap"
            >
              <Upload className="h-4 w-4" />
              <span>{t.overview.shareFile}</span>
            </button>
          </div>
        </div>

        {/* Quick Action Row */}
        <div className="relative z-10 mt-6 grid grid-cols-2 gap-2.5 border-t border-m3-outline-variant/60 pt-5 sm:grid-cols-4">
          <button
            type="button"
            onClick={() => onSendPing(activeDevice)}
            className="flex min-h-[48px] items-center gap-3 rounded-2xl bg-m3-surface-low px-4 py-3 text-left text-sm font-medium text-m3-on-surface hover:bg-m3-surface-container transition-colors cursor-pointer"
          >
            <Radio className="h-4 w-4 shrink-0 text-m3-primary" />
            <span className="truncate">{t.overview.sendPing}</span>
          </button>
          <button
            type="button"
            onClick={onSyncClipboardNow}
            className="flex min-h-[48px] items-center gap-3 rounded-2xl bg-m3-surface-low px-4 py-3 text-left text-sm font-medium text-m3-on-surface hover:bg-m3-surface-container transition-colors cursor-pointer"
          >
            <ClipboardCopy className="h-4 w-4 shrink-0 text-m3-primary" />
            <span className="truncate">{t.overview.sendClipboard}</span>
          </button>
          <button
            type="button"
            onClick={() => onToggleLock(activeDevice)}
            className="flex min-h-[48px] items-center gap-3 rounded-2xl bg-m3-surface-low px-4 py-3 text-left text-sm font-medium text-m3-on-surface hover:bg-m3-surface-container transition-colors cursor-pointer"
          >
            {activeDevice.locked ? (
              <Unlock className="h-4 w-4 shrink-0 text-m3-primary" />
            ) : (
              <Lock className="h-4 w-4 shrink-0 text-m3-primary" />
            )}
            <span className="truncate">
              {activeDevice.locked ? t.overview.unlockDevice : t.overview.lockDevice}
            </span>
          </button>
          <button
            type="button"
            onClick={() => onNavigate('remote')}
            className="flex min-h-[48px] items-center gap-3 rounded-2xl bg-m3-surface-low px-4 py-3 text-left text-sm font-medium text-m3-on-surface hover:bg-m3-surface-container transition-colors cursor-pointer"
          >
            <MousePointerClick className="h-4 w-4 shrink-0 text-m3-primary" />
            <span className="truncate">{t.overview.remoteControl}</span>
          </button>
        </div>
      </section>

      {/* Two-column Workspace Row */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Auto Clipboard Sync Highlight Card */}
        <section className="flex flex-col rounded-[28px] bg-m3-surface p-6 lg:col-span-7">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h3 className="text-base font-semibold text-m3-on-surface">
                {t.overview.autoClipboard}
              </h3>
              <p className="mt-1 text-sm text-m3-on-surface-variant">
                {t.overview.autoClipboardDesc}
              </p>
            </div>
            <M3Switch
              checked={autoClipboardSync}
              onChange={onToggleAutoClipboard}
              label={t.overview.autoClipboard}
            />
          </div>

          <div className="mt-5 flex flex-col divide-y divide-m3-outline-variant/60">
            {latestClips.map((item) => (
              <div
                key={item.id}
                className="flex items-center justify-between gap-4 py-3 first:pt-1 last:pb-1"
              >
                <div className="min-w-0 flex-1">
                  <p
                    className={`truncate text-sm text-m3-on-surface ${
                      item.kind === 'code' ? 'font-mono text-[13px]' : ''
                    }`}
                  >
                    {item.sensitive ? '••••••••••••••••••••' : item.content}
                  </p>
                  <p className="mt-0.5 text-xs text-m3-on-surface-variant">
                    {item.sourceDeviceName} · {item.timestamp}
                  </p>
                </div>
                {!item.sensitive && (
                  <button
                    type="button"
                    onClick={() => onCopyText(item.content)}
                    aria-label={t.common.copy}
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-m3-on-surface-variant hover:bg-m3-surface-container hover:text-m3-on-surface transition-colors cursor-pointer"
                  >
                    <Copy className="h-4 w-4" />
                  </button>
                )}
              </div>
            ))}
          </div>

          <div className="mt-4 flex justify-end pt-2">
            <button
              type="button"
              onClick={() => onNavigate('clipboard')}
              className="inline-flex items-center gap-1.5 text-sm font-medium text-m3-primary hover:underline cursor-pointer"
            >
              <span>{t.overview.viewAll}</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </section>

        {/* Compact Now Playing Card */}
        <section className="flex flex-col justify-between rounded-[28px] bg-m3-surface p-6 lg:col-span-5">
          <div>
            <div className="flex items-center justify-between gap-3">
              <h3 className="text-base font-semibold text-m3-on-surface">
                {t.overview.nowPlaying}
              </h3>
              <span className="text-xs text-m3-on-surface-variant">{media.player}</span>
            </div>

            <div className="mt-5 flex items-center gap-4">
              <div className="h-20 w-20 shrink-0 overflow-hidden rounded-2xl bg-m3-surface-container">
                <img
                  src={media.coverUrl}
                  alt={`${media.title} cover`}
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover"
                />
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-base font-semibold text-m3-on-surface">
                  {media.title}
                </p>
                <p className="mt-0.5 truncate text-sm text-m3-on-surface-variant">
                  {media.artist} · {media.album}
                </p>
                <div className="mt-3 flex items-center gap-2">
                  <button
                    type="button"
                    onClick={onTogglePlay}
                    aria-label={media.playing ? 'Pause' : 'Play'}
                    className="flex h-10 w-10 items-center justify-center rounded-full bg-m3-primary text-m3-on-primary hover:opacity-92 transition-opacity cursor-pointer"
                  >
                    {media.playing ? (
                      <Pause className="h-4 w-4" />
                    ) : (
                      <Play className="h-4 w-4 translate-x-[1px]" />
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={onNextTrack}
                    aria-label="Next track"
                    className="flex h-10 w-10 items-center justify-center rounded-full bg-m3-surface-container text-m3-on-surface hover:bg-m3-surface-high transition-colors cursor-pointer"
                  >
                    <SkipForward className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </div>
          </div>

          <div className="mt-5">
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-m3-surface-high">
              <div
                className="h-full rounded-full bg-m3-primary transition-all duration-300"
                style={{ width: `${Math.min(100, (media.positionSec / media.durationSec) * 100)}%` }}
              />
            </div>
            <div className="mt-2 flex items-center justify-between text-xs text-m3-on-surface-variant tabular">
              <span>{formatDuration(media.positionSec)}</span>
              <button
                type="button"
                onClick={() => onNavigate('media')}
                className="font-medium text-m3-primary hover:underline cursor-pointer"
              >
                {formatDuration(media.durationSec)} · {t.overview.viewAll}
              </button>
            </div>
          </div>
        </section>
      </div>

      {/* Recent Notifications & Transfers Row */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <section className="rounded-[28px] bg-m3-surface p-6">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="text-base font-semibold text-m3-on-surface">
              {t.overview.recentNotifications}
            </h3>
            <button
              type="button"
              onClick={() => onNavigate('notifications')}
              className="text-xs font-medium text-m3-primary hover:underline cursor-pointer"
            >
              {t.overview.viewAll}
            </button>
          </div>
          {latestNotifs.length === 0 ? (
            <p className="py-6 text-sm text-m3-on-surface-variant">{t.notifications.emptyTitle}</p>
          ) : (
            <div className="flex flex-col divide-y divide-m3-outline-variant/60">
              {latestNotifs.map((n) => (
                <div key={n.id} className="py-3 first:pt-1 last:pb-1">
                  <div className="flex items-baseline justify-between gap-2">
                    <p className="truncate text-sm font-medium text-m3-on-surface">{n.title}</p>
                    <span className="shrink-0 text-xs text-m3-on-surface-variant">{n.time}</span>
                  </div>
                  <p className="mt-0.5 truncate text-xs text-m3-on-surface-variant">
                    {n.app} · {n.body}
                  </p>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="rounded-[28px] bg-m3-surface p-6">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="text-base font-semibold text-m3-on-surface">
              {t.overview.recentTransfers}
            </h3>
            <button
              type="button"
              onClick={() => onNavigate('share')}
              className="text-xs font-medium text-m3-primary hover:underline cursor-pointer"
            >
              {t.overview.viewAll}
            </button>
          </div>
          <div className="flex flex-col divide-y divide-m3-outline-variant/60">
            {latestTransfers.map((tr) => (
              <div
                key={tr.id}
                className="flex items-center justify-between gap-4 py-3 first:pt-1 last:pb-1"
              >
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-m3-on-surface">{tr.name}</p>
                  <p className="mt-0.5 text-xs text-m3-on-surface-variant tabular">
                    {tr.deviceName} · {formatBytes(tr.sizeBytes)} · {tr.timestamp}
                  </p>
                </div>
                <span className="shrink-0 text-xs font-medium text-m3-primary">
                  {tr.status === 'transferring' ? `${tr.progress}%` : t.share.completed}
                </span>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* Other Paired & Nearby Discoverable Devices */}
      <section className="rounded-[28px] bg-m3-surface p-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-semibold text-m3-on-surface">
              {t.overview.nearbyDevices}
            </h3>
            <p className="mt-0.5 text-sm text-m3-on-surface-variant">
              {t.overview.nearbyDevicesDesc}
            </p>
          </div>
          <button
            type="button"
            onClick={handleRefresh}
            className="inline-flex min-h-[38px] items-center gap-2 rounded-full bg-m3-surface-container px-4 py-1.5 text-xs font-medium text-m3-on-surface hover:bg-m3-surface-high transition-colors cursor-pointer"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin' : ''}`} />
            <span>{t.common.refresh}</span>
          </button>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {otherDevices.map((device) => (
            <div
              key={device.id}
              className="flex items-center justify-between gap-4 rounded-2xl bg-m3-surface-low p-4"
            >
              <button
                type="button"
                onClick={() => device.paired && onSelectDevice(device.id)}
                className="flex min-w-0 flex-1 items-center gap-3.5 text-left cursor-pointer disabled:cursor-default"
                disabled={!device.paired}
              >
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-m3-surface-container text-m3-on-surface">
                  <DeviceIcon type={device.type} className="h-5 w-5" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-m3-on-surface">
                    {device.name}
                  </p>
                  <p className="mt-0.5 truncate text-xs text-m3-on-surface-variant tabular">
                    {device.paired
                      ? device.reachable
                        ? `${t.common.connected} · ${device.battery}%`
                        : `${t.common.offline} · ${device.lastSeen}`
                      : `${t.common.available} · ${device.os}`}
                  </p>
                </div>
              </button>

              {device.paired ? (
                <button
                  type="button"
                  onClick={() => onUnpairDevice(device.id)}
                  className="shrink-0 rounded-full px-3.5 py-1.5 text-xs font-medium text-m3-on-surface-variant hover:bg-m3-surface-container hover:text-m3-on-surface transition-colors cursor-pointer"
                >
                  {t.common.unpair}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setPairingTarget(device)}
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-m3-primary-container px-4 py-1.5 text-xs font-medium text-m3-on-primary-container hover:opacity-90 transition-opacity cursor-pointer"
                >
                  <Send className="h-3 w-3" />
                  <span>{t.common.pair}</span>
                </button>
              )}
            </div>
          ))}
        </div>
      </section>

      {/* Pairing Verification Modal */}
      <ModalSheet
        open={Boolean(pairingTarget)}
        onClose={() => setPairingTarget(null)}
        title={t.overview.pairRequestTitle}
        subtitle={t.overview.pairRequestBody}
      >
        {pairingTarget && (
          <div className="flex flex-col gap-5">
            <div className="flex items-center gap-4 rounded-2xl bg-m3-surface-low p-4">
              <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-m3-primary-container text-m3-on-primary-container">
                <DeviceIcon type={pairingTarget.type} className="h-6 w-6" />
              </span>
              <div>
                <p className="text-base font-semibold text-m3-on-surface">{pairingTarget.name}</p>
                <p className="text-xs text-m3-on-surface-variant">
                  {pairingTarget.os} · {pairingTarget.ip}
                </p>
              </div>
            </div>

            <div className="rounded-2xl bg-m3-surface-container p-4 text-center">
              <p className="text-xs text-m3-on-surface-variant">{t.overview.verificationKey}</p>
              <p className="mt-1.5 font-mono text-xl font-semibold tracking-widest text-m3-on-surface tabular">
                {pairingTarget.verificationKey}
              </p>
            </div>

            <div className="flex justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setPairingTarget(null)}
                className="rounded-full px-5 py-2.5 text-sm font-medium text-m3-on-surface-variant hover:bg-m3-surface-container cursor-pointer"
              >
                {t.common.cancel}
              </button>
              <button
                type="button"
                onClick={() => {
                  onPairDevice(pairingTarget.id);
                  setPairingTarget(null);
                }}
                className="rounded-full bg-m3-primary px-6 py-2.5 text-sm font-medium text-m3-on-primary hover:opacity-92 cursor-pointer"
              >
                {t.overview.confirmPair}
              </button>
            </div>
          </div>
        )}
      </ModalSheet>
    </div>
  );
}
