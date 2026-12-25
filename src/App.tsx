/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, MotionConfig, motion } from 'framer-motion';
import { Moon, Sun } from 'lucide-react';
import type {
  AccentSeed,
  ClipboardItem,
  ClipboardKind,
  Device,
  FileEntry,
  FileTransfer,
  Language,
  MediaTrack,
  NavSection,
  NotificationItem,
  PluginConfig,
  RemoteCommand,
  SmsThread,
  ThemeMode,
  ToastMessage,
  VolumeSink,
} from './types';
import { TRANSLATIONS } from './i18n';
import {
  INITIAL_CLIPBOARD,
  INITIAL_COMMANDS,
  INITIAL_DEVICES,
  INITIAL_FILES,
  INITIAL_NOTIFICATIONS,
  INITIAL_PLUGINS,
  INITIAL_SINKS,
  INITIAL_SMS_THREADS,
  INITIAL_TRACKS,
  INITIAL_TRANSFERS,
  SIMULATED_CLIPBOARD_SAMPLES,
} from './data/initialState';
import { Sidebar } from './components/Sidebar';
import { M3_EASE, ToastHost } from './components/M3Controls';
import { OverviewView } from './components/views/OverviewView';
import { ClipboardView } from './components/views/ClipboardView';
import { ShareView } from './components/views/ShareView';
import { RemoteInputView } from './components/views/RemoteInputView';
import { MediaView } from './components/views/MediaView';
import { NotificationsView } from './components/views/NotificationsView';
import { MessagesView } from './components/views/MessagesView';
import { CommandsView } from './components/views/CommandsView';
import { StorageView } from './components/views/StorageView';
import { ConnectPCView } from './components/views/ConnectPCView';
import { SettingsView } from './components/views/SettingsView';
import { PWAInstallButton } from './components/PWAInstallButton';
import { useOnlineStatus } from './hooks/useOnlineStatus';
import {
  bridgeLock,
  bridgePair,
  bridgePing,
  bridgePullClipboard,
  bridgePushClipboard,
  bridgeRing,
  bridgeSendSms,
  bridgeShareFile,
  bridgeShareUrl,
  bridgeUnpair,
  checkBridgeHealth,
  fetchBridgeDevices,
  refreshBridgeDevices,
  subscribeBridgeEvents,
  type BridgeConfig,
  type BridgeHealth,
} from './services/bridgeClient';
import {
  fileToBase64,
  getNativeKde,
  KDE_SPECIAL_KEYS,
} from './services/nativeKdeConnect';
import { IMG_ALBUM_HORIZON } from './data/initialState';

function loadStored<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function classifyClipboard(text: string): ClipboardKind {
  const trimmed = text.trim();
  if (/^https?:\/\/\S+$/i.test(trimmed)) return 'url';
  if (
    /[{};()=>]/.test(trimmed) ||
    /\b(const|let|var|sudo|git|npm|dnf|systemctl|kdeconnect-cli|qdbus6)\b/.test(trimmed)
  ) {
    return 'code';
  }
  return 'text';
}

function looksSensitive(text: string): boolean {
  return /\b(sk-[a-z0-9_-]{8,}|ghp_[a-z0-9]{10,}|password\s*[:=]|api[_-]?key\s*[:=])\b/i.test(text);
}

function nowTimeLabel(): string {
  return new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false });
}

export default function App() {
  const [themeMode, setThemeMode] = useState<ThemeMode>(() => {
    try {
      const val = localStorage.getItem('kdec_theme') as ThemeMode | null;
      return val === 'light' || val === 'dark' || val === 'system' ? val : 'system';
    } catch {
      return 'system';
    }
  });
  const [systemDark, setSystemDark] = useState<boolean>(() =>
    typeof window !== 'undefined'
      ? window.matchMedia('(prefers-color-scheme: dark)').matches
      : false
  );
  const [accentSeed, setAccentSeed] = useState<AccentSeed>(() => {
    try {
      const val = localStorage.getItem('kdec_accent') as AccentSeed | null;
      if (val && ['breeze', 'teal', 'sage', 'amber', 'plum'].includes(val)) return val;
      return 'breeze';
    } catch {
      return 'breeze';
    }
  });
  const [language, setLanguage] = useState<Language>(() =>
    loadStored<Language>('kdec_lang', 'en')
  );
  const [localDeviceName, setLocalDeviceName] = useState<string>(() =>
    loadStored<string>('kdec_local_name', 'Workstation · Plasma')
  );
  const [discoverable, setDiscoverable] = useState<boolean>(() =>
    loadStored<boolean>('kdec_discoverable', true)
  );
  const [compactMode, setCompactMode] = useState<boolean>(() =>
    loadStored<boolean>('kdec_compact', false)
  );

  const [activeSection, setActiveSection] = useState<NavSection>('overview');
  const [devices, setDevices] = useState<Device[]>(() =>
    loadStored<Device[]>('kdec_devices', INITIAL_DEVICES)
  );
  const [activeDeviceId, setActiveDeviceId] = useState<string>('pixel-9-pro');
  const [autoClipboardSync, setAutoClipboardSync] = useState<boolean>(() =>
    loadStored<boolean>('kdec_auto_clip', true)
  );
  const [ignoreSensitive, setIgnoreSensitive] = useState<boolean>(() =>
    loadStored<boolean>('kdec_ignore_sensitive', true)
  );
  const [clipboard, setClipboard] = useState<ClipboardItem[]>(() =>
    loadStored<ClipboardItem[]>('kdec_clipboard', INITIAL_CLIPBOARD)
  );
  const [transfers, setTransfers] = useState<FileTransfer[]>(INITIAL_TRANSFERS);
  const [tracks, setTracks] = useState<MediaTrack[]>(INITIAL_TRACKS);
  const [activeTrackId, setActiveTrackId] = useState<string>(INITIAL_TRACKS[0].id);
  const [sinks, setSinks] = useState<VolumeSink[]>(INITIAL_SINKS);
  const [notifications, setNotifications] = useState<NotificationItem[]>(INITIAL_NOTIFICATIONS);
  const [mutedApps, setMutedApps] = useState<string[]>(() =>
    loadStored<string[]>('kdec_muted_apps', [])
  );
  const [smsThreads, setSmsThreads] = useState<SmsThread[]>(() =>
    loadStored<SmsThread[]>('kdec_sms', INITIAL_SMS_THREADS)
  );
  const [commands, setCommands] = useState<RemoteCommand[]>(() =>
    loadStored<RemoteCommand[]>('kdec_commands', INITIAL_COMMANDS)
  );
  const [plugins, setPlugins] = useState<PluginConfig[]>(() =>
    loadStored<PluginConfig[]>('kdec_plugins', INITIAL_PLUGINS)
  );

  const [ringingDeviceId, setRingingDeviceId] = useState<string | null>(null);
  const [runningCommandId, setRunningCommandId] = useState<string | null>(null);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [bridgeConfig, setBridgeConfig] = useState<BridgeConfig>(() =>
    loadStored<BridgeConfig>('kdec_bridge_config', { url: '', token: '' })
  );
  const [bridgeConnected, setBridgeConnected] = useState<boolean>(false);
  const [bridgeHealth, setBridgeHealth] = useState<BridgeHealth | null>(null);
  const [bridgeError, setBridgeError] = useState<string | null>(null);
  const [bridgeConnecting, setBridgeConnecting] = useState<boolean>(false);
  const [nativeActive, setNativeActive] = useState<boolean>(false);
  const [nativeInfo, setNativeInfo] = useState<{
    deviceId: string;
    deviceName: string;
    tcpPort: number;
  } | null>(null);
  const isOnline = useOnlineStatus();
  const simSampleIdx = useRef(0);
  const ringIntervalRef = useRef<number | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);

  const t = TRANSLATIONS[language];
  const isDarkResolved = themeMode === 'dark' || (themeMode === 'system' && systemDark);

  const activeDevice = useMemo(() => {
    const found = devices.find((d) => d.id === activeDeviceId && d.paired);
    return found ?? devices.find((d) => d.paired) ?? devices[0];
  }, [devices, activeDeviceId]);

  const activeTrack = useMemo(
    () => tracks.find((tr) => tr.id === activeTrackId) ?? tracks[0],
    [tracks, activeTrackId]
  );

  const unreadMessages = useMemo(
    () => smsThreads.reduce((acc, th) => acc + th.unread, 0),
    [smsThreads]
  );

  const pushToast = useCallback(
    (message: string, detail?: string, actionLabel?: string, onAction?: () => void) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      setToasts((prev) => [...prev.slice(-2), { id, message, detail, actionLabel, onAction }]);
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((item) => item.id !== id));
      }, 3600);
    },
    []
  );

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  // OS theme listener
  useEffect(() => {
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const handler = (e: MediaQueryListEvent) => setSystemDark(e.matches);
    mq.addEventListener('change', handler);
    return () => mq.removeEventListener('change', handler);
  }, []);

  // Apply theme class and M3 accent seed to <html>
  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle('dark', isDarkResolved);
    root.setAttribute('data-accent', accentSeed);
    try {
      localStorage.setItem('kdec_theme', themeMode);
      localStorage.setItem('kdec_accent', accentSeed);
    } catch {
      // ignore storage errors
    }
  }, [isDarkResolved, themeMode, accentSeed]);

  // Persist user data
  useEffect(() => {
    try {
      localStorage.setItem('kdec_lang', JSON.stringify(language));
      localStorage.setItem('kdec_local_name', JSON.stringify(localDeviceName));
      localStorage.setItem('kdec_discoverable', JSON.stringify(discoverable));
      localStorage.setItem('kdec_compact', JSON.stringify(compactMode));
      localStorage.setItem('kdec_devices', JSON.stringify(devices));
      localStorage.setItem('kdec_auto_clip', JSON.stringify(autoClipboardSync));
      localStorage.setItem('kdec_ignore_sensitive', JSON.stringify(ignoreSensitive));
      localStorage.setItem('kdec_clipboard', JSON.stringify(clipboard));
      localStorage.setItem('kdec_muted_apps', JSON.stringify(mutedApps));
      localStorage.setItem('kdec_sms', JSON.stringify(smsThreads));
      localStorage.setItem('kdec_commands', JSON.stringify(commands));
      localStorage.setItem('kdec_plugins', JSON.stringify(plugins));
    } catch {
      // ignore storage quota errors
    }
  }, [
    language,
    localDeviceName,
    discoverable,
    compactMode,
    devices,
    autoClipboardSync,
    ignoreSensitive,
    clipboard,
    mutedApps,
    smsThreads,
    commands,
    plugins,
  ]);

  // Advance active media track position
  useEffect(() => {
    if (!activeTrack.playing) return;
    const timer = window.setInterval(() => {
      setTracks((prev) =>
        prev.map((tr) => {
          if (tr.id !== activeTrackId || !tr.playing) return tr;
          if (tr.positionSec + 1 >= tr.durationSec) {
            return { ...tr, positionSec: 0, playing: tr.repeat !== 'off' };
          }
          return { ...tr, positionSec: tr.positionSec + 1 };
        })
      );
    }, 1000);
    return () => window.clearInterval(timer);
  }, [activeTrack.playing, activeTrackId]);

  // Persist bridge config
  useEffect(() => {
    try {
      localStorage.setItem('kdec_bridge_config', JSON.stringify(bridgeConfig));
    } catch {
      // ignore storage errors
    }
  }, [bridgeConfig]);

  // Auto-start native Android KDE Connect protocol engine when running inside the APK
  useEffect(() => {
    const native = getNativeKde();
    if (!native) return;

    let cancelled = false;
    const handles: Array<{ remove: () => Promise<void> }> = [];

    const boot = async () => {
      try {
        const info = await native.startService();
        if (cancelled) return;
        setNativeActive(true);
        setNativeInfo({
          deviceId: info.deviceId,
          deviceName: info.deviceName,
          tcpPort: info.tcpPort,
        });
        setLocalDeviceName(info.deviceName);
        pushToast(
          language === 'bn' ? 'KDE Connect চালু হয়েছে' : 'KDE Connect LAN service ready',
          `${info.deviceName} · port ${info.tcpPort}`
        );

        const existing = await native.getDevices();
        if (!cancelled && Array.isArray(existing.devices) && existing.devices.length > 0) {
          setDevices(existing.devices);
          const first = existing.devices.find((d) => d.paired) ?? existing.devices[0];
          setActiveDeviceId(first.id);
        }
      } catch (err) {
        if (!cancelled) {
          pushToast(
            'Native KDE Connect failed to start',
            err instanceof Error ? err.message : undefined
          );
        }
        return;
      }

      const add = async (event: string, fn: (data: Record<string, unknown>) => void) => {
        const h = await native.addListener(event, fn);
        handles.push(h);
      };

      await add('deviceFound', (data) => {
        const dev = data as unknown as Device;
        if (!dev.id) return;
        setDevices((prev) => {
          const rest = prev.filter((d) => d.id !== dev.id && !['pixel-9-pro', 'galaxy-tab-s9', 'thinkpad-x1', 'steam-deck', 'oneplus-12'].includes(d.id));
          return [dev, ...rest];
        });
        setActiveDeviceId((cur) =>
          ['pixel-9-pro', 'galaxy-tab-s9', 'thinkpad-x1'].includes(cur) ? dev.id : cur
        );
      });

      await add('deviceLost', (data) => {
        const lostId = String(data.id || '');
        if (!lostId) return;
        setDevices((prev) =>
          prev.map((d) => (d.id === lostId ? { ...d, reachable: false, lastSeen: 'Offline' } : d))
        );
      });

      await add('pairRequest', (data) => {
        const devId = String(data.deviceId || '');
        const devName = String(data.deviceName || 'Fedora PC');
        const key = String(data.verificationKey || '');
        pushToast(
          language === 'bn' ? `${devName} পেয়ার করতে চায়` : `Pair request from ${devName}`,
          key ? `Key: ${key}` : undefined,
          language === 'bn' ? 'গ্রহণ করুন' : 'Accept',
          () => {
            native.sendPair({ deviceId: devId, pair: true }).catch(() => undefined);
          }
        );
      });

      await add('pairState', (data) => {
        const devId = String(data.deviceId || '');
        const paired = Boolean(data.paired);
        setDevices((prev) => prev.map((d) => (d.id === devId ? { ...d, paired } : d)));
        if (paired) setActiveDeviceId(devId);
      });

      await add('batteryUpdate', (data) => {
        const devId = String(data.deviceId || '');
        const battery = Number(data.battery ?? -1);
        const charging = Boolean(data.charging);
        if (battery < 0) return;
        setDevices((prev) =>
          prev.map((d) => (d.id === devId ? { ...d, battery, charging } : d))
        );
      });

      await add('lockUpdate', (data) => {
        const devId = String(data.deviceId || '');
        const locked = Boolean(data.locked);
        setDevices((prev) => prev.map((d) => (d.id === devId ? { ...d, locked } : d)));
      });

      await add('pingReceived', (data) => {
        pushToast('Ping received', String(data.message || 'Ping!'));
      });

      await add('clipboardUpdate', (data) => {
        const content = String(data.content || '');
        const source = String(data.source || 'Fedora PC');
        const dir = data.direction === 'local' ? 'local' : 'incoming';
        if (!content) return;
        setClipboard((prev) => {
          if (prev[0]?.content === content) return prev;
          return [
            {
              id: `clip-nat-${Date.now()}`,
              content,
              kind: classifyClipboard(content),
              sourceDeviceId: String(data.deviceId || 'native'),
              sourceDeviceName: source,
              direction: dir,
              timestamp: nowTimeLabel(),
              pinned: false,
            },
            ...prev.slice(0, 49),
          ];
        });
      });

      await add('mprisUpdate', (data) => {
        const playerList = data.playerList as string[] | undefined;
        if (Array.isArray(playerList) && playerList.length > 0) {
          setTracks((prev) =>
            playerList.map((playerName, idx) => {
              const existing = prev.find((tr) => tr.player === playerName);
              if (existing) return existing;
              return {
                id: `mpris-${playerName}`,
                player: playerName as MediaTrack['player'],
                title: idx === 0 ? 'Waiting for playback' : playerName,
                artist: 'Fedora Media',
                album: playerName,
                durationSec: 180,
                positionSec: 0,
                playing: false,
                shuffle: false,
                repeat: 'off',
                coverUrl: IMG_ALBUM_HORIZON,
                volume: 70,
              };
            })
          );
          setActiveTrackId(`mpris-${playerList[0]}`);
          native.sendMprisAction({
            deviceId: String(data.deviceId || ''),
            player: playerList[0],
            requestNowPlaying: true,
          }).catch(() => undefined);
          return;
        }
        const player = String(data.player || '');
        if (!player) return;
        const lengthMs = Number(data.length ?? 0);
        const posMs = Number(data.pos ?? 0);
        setTracks((prev) => {
          const id = `mpris-${player}`;
          const exists = prev.some((tr) => tr.id === id);
          const updated: MediaTrack = {
            id,
            player: player as MediaTrack['player'],
            title: String(data.title || data.nowPlaying || 'Unknown title'),
            artist: String(data.artist || ''),
            album: String(data.album || player),
            durationSec: lengthMs > 0 ? Math.round(lengthMs / 1000) : 180,
            positionSec: posMs > 0 ? Math.round(posMs / 1000) : 0,
            playing: Boolean(data.isPlaying),
            shuffle: Boolean(data.shuffle),
            repeat:
              data.loopStatus === 'Track'
                ? 'one'
                : data.loopStatus === 'Playlist'
                  ? 'all'
                  : 'off',
            coverUrl: IMG_ALBUM_HORIZON,
            volume: typeof data.volume === 'number' ? data.volume : 70,
          };
          return exists
            ? prev.map((tr) => (tr.id === id ? { ...tr, ...updated } : tr))
            : [updated, ...prev];
        });
      });

      await add('systemVolumeUpdate', (data) => {
        const sinkList = data.sinkList as Array<Record<string, unknown>> | undefined;
        if (!Array.isArray(sinkList)) return;
        setSinks(
          sinkList.map((s) => {
            const maxVol = Number(s.maxVolume ?? 65536) || 65536;
            const rawVol = Number(s.volume ?? 0);
            const name = String(s.name || 'output');
            return {
              id: name,
              name: String(s.description || name),
              description: name,
              volume: Math.round((rawVol / maxVol) * 100),
              muted: Boolean(s.muted),
              isDefault: Boolean(s.enabled),
              kind: /head|ear/i.test(String(s.description || ''))
                ? 'headphones'
                : /blue|bt|xm/i.test(String(s.description || ''))
                  ? 'bluetooth'
                  : 'speakers',
            };
          })
        );
      });

      await add('commandsUpdate', (data) => {
        const rawList = data.commandList;
        if (!rawList) return;
        try {
          const parsed = typeof rawList === 'string' ? JSON.parse(rawList) : rawList;
          const entries = Object.entries(parsed as Record<string, { name: string; command: string }>);
          if (entries.length === 0) return;
          setCommands(
            entries.map(([key, val]) => ({
              id: `rc-${key}`,
              remoteKey: key,
              name: String(val.name || 'Command'),
              command: String(val.command || ''),
              category: 'Custom',
            }))
          );
        } catch {
          // ignore malformed command list
        }
      });

      await add('notificationReceived', (data) => {
        if (data.isCancel) {
          const notifId = String(data.id || '');
          setNotifications((prev) => prev.filter((n) => n.id !== notifId));
          return;
        }
        const item: NotificationItem = {
          id: String(data.id || Date.now()),
          app: String(data.app || 'System'),
          title: String(data.title || 'Notification'),
          body: String(data.body || ''),
          time: nowTimeLabel(),
          deviceId: String(data.deviceId || ''),
          deviceName: String(data.deviceName || 'Fedora PC'),
          replyable: Boolean(data.replyable),
          requestReplyId: data.requestReplyId ? String(data.requestReplyId) : undefined,
        };
        setNotifications((prev) => [item, ...prev.filter((n) => n.id !== item.id)]);
      });
    };

    boot();
    return () => {
      cancelled = true;
      handles.forEach((h) => h.remove().catch(() => undefined));
    };
  }, [language, pushToast]);

  // Subscribe to real PC Bridge SSE events for live auto clipboard sync
  useEffect(() => {
    if (!bridgeConnected || !bridgeConfig.url) return;
    return subscribeBridgeEvents(bridgeConfig, {
      onClipboard: ({ content, source }) => {
        if (!content || (ignoreSensitive && looksSensitive(content))) return;
        setClipboard((prev) => {
          if (prev[0]?.content === content) return prev;
          const entry: ClipboardItem = {
            id: `clip-pc-${Date.now()}`,
            content,
            kind: classifyClipboard(content),
            sourceDeviceId: 'pc-bridge',
            sourceDeviceName: source,
            direction: 'incoming',
            timestamp: language === 'bn' ? 'এইমাত্র' : 'Just now',
            pinned: false,
          };
          return [entry, ...prev.slice(0, 49)];
        });
        if (autoClipboardSync) {
          navigator.clipboard?.writeText(content).catch(() => undefined);
          pushToast(
            language === 'bn' ? `পিসি থেকে অটো সিংক · ${source}` : `Auto-synced from ${source}`,
            content.slice(0, 60)
          );
        }
      },
      onDevices: ({ devices: liveDevices }) => {
        if (Array.isArray(liveDevices) && liveDevices.length > 0) {
          setDevices(liveDevices);
        }
      },
    });
  }, [bridgeConnected, bridgeConfig, autoClipboardSync, ignoreSensitive, language, pushToast]);

  const handleConnectBridge = useCallback(
    async (config: BridgeConfig) => {
      setBridgeConnecting(true);
      setBridgeError(null);
      try {
        const health = await checkBridgeHealth(config);
        if (!health.authenticated) {
          throw new Error(
            language === 'bn'
              ? 'পেয়ারিং টোকেন মেলেনি। টার্মিনালে দেখানো Token দিন।'
              : 'Pairing token did not match. Check the token printed in your PC terminal.'
          );
        }
        setBridgeConfig(config);
        setBridgeHealth(health);
        setBridgeConnected(true);
        const res = await fetchBridgeDevices(config);
        if (res.devices.length > 0) {
          setDevices(res.devices);
          const firstPaired = res.devices.find((d) => d.paired) ?? res.devices[0];
          setActiveDeviceId(firstPaired.id);
        }
        pushToast(
          language === 'bn' ? 'পিসির সাথে সংযুক্ত হয়েছে' : 'Connected to PC bridge',
          health.hostname
        );
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Unable to reach PC bridge';
        setBridgeConnected(false);
        setBridgeHealth(null);
        setBridgeError(message);
        pushToast(
          language === 'bn' ? 'পিসি সংযোগ ব্যর্থ' : 'Connection failed',
          message
        );
      } finally {
        setBridgeConnecting(false);
      }
    },
    [language, pushToast]
  );

  const handleDisconnectBridge = useCallback(() => {
    setBridgeConnected(false);
    setBridgeHealth(null);
    setBridgeError(null);
    setDevices(INITIAL_DEVICES);
    setActiveDeviceId('pixel-9-pro');
    pushToast(
      language === 'bn' ? 'পিসি থেকে বিচ্ছিন্ন করা হয়েছে' : 'Disconnected from PC bridge'
    );
  }, [language, pushToast]);

  const handleSyncBridgeDevices = useCallback(async () => {
    if (!bridgeConnected) return;
    try {
      const res = await refreshBridgeDevices(bridgeConfig);
      if (res.devices.length > 0) setDevices(res.devices);
      pushToast(
        language === 'bn' ? 'ডিভাইস তালিকা আপডেট হয়েছে' : 'Synced live devices from PC'
      );
    } catch (err) {
      pushToast(
        language === 'bn' ? 'রিফ্রেশ ব্যর্থ' : 'Refresh failed',
        err instanceof Error ? err.message : undefined
      );
    }
  }, [bridgeConnected, bridgeConfig, language, pushToast]);

  // Clean up ring tone on unmount
  useEffect(() => {
    return () => {
      if (ringIntervalRef.current) window.clearInterval(ringIntervalRef.current);
      audioCtxRef.current?.close().catch(() => undefined);
    };
  }, []);

  const stopRingTone = useCallback(() => {
    if (ringIntervalRef.current) {
      window.clearInterval(ringIntervalRef.current);
      ringIntervalRef.current = null;
    }
    setRingingDeviceId(null);
  }, []);

  const playChime = useCallback(() => {
    try {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      if (!audioCtxRef.current) audioCtxRef.current = new AudioCtx();
      const ctx = audioCtxRef.current;
      if (ctx.state === 'suspended') ctx.resume().catch(() => undefined);
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(660, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(880, ctx.currentTime + 0.16);
      gain.gain.setValueAtTime(0.06, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.45);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.46);
    } catch {
      // audio optional
    }
  }, []);

  const handleToggleRing = useCallback(
    (device: Device) => {
      if (ringingDeviceId === device.id) {
        stopRingTone();
        pushToast(
          language === 'bn' ? 'রিং বন্ধ করা হয়েছে' : 'Stopped ringing',
          device.name
        );
      } else {
        stopRingTone();
        setRingingDeviceId(device.id);
        const native = getNativeKde();
        if (native && nativeActive) {
          native.ringDevice({ deviceId: device.id }).catch((err) =>
            pushToast('Ring failed', err instanceof Error ? err.message : undefined)
          );
        } else if (bridgeConnected) {
          bridgeRing(bridgeConfig, device.id).catch((err) =>
            pushToast('Ring failed', err instanceof Error ? err.message : undefined)
          );
        } else {
          playChime();
          ringIntervalRef.current = window.setInterval(playChime, 1600);
        }
        pushToast(
          language === 'bn' ? `${device.name} বাজছে` : `Ringing ${device.name}`,
          t.overview.ringing,
          t.overview.stopRing,
          stopRingTone
        );
      }
    },
    [ringingDeviceId, stopRingTone, playChime, pushToast, language, t, nativeActive, bridgeConnected, bridgeConfig]
  );

  const handleCopyText = useCallback(
    (text: string) => {
      navigator.clipboard?.writeText(text).catch(() => undefined);
      pushToast(t.common.copied, text.slice(0, 60));
    },
    [pushToast, t]
  );

  const handlePushClipboard = useCallback(
    (content: string, kindOverride?: ClipboardKind) => {
      const sensitive = looksSensitive(content);
      if (ignoreSensitive && sensitive) {
        pushToast(
          language === 'bn'
            ? 'সংবেদনশীল ক্লিপবোর্ড উপেক্ষা করা হয়েছে'
            : 'Skipped sensitive clipboard entry',
          t.clipboard.ignoreSensitiveDesc
        );
        return;
      }
      const item: ClipboardItem = {
        id: `clip-${Date.now()}`,
        content,
        kind: kindOverride ?? classifyClipboard(content),
        sourceDeviceId: 'local',
        sourceDeviceName: localDeviceName,
        direction: 'outgoing',
        timestamp: language === 'bn' ? 'এইমাত্র' : 'Just now',
        pinned: false,
        sensitive,
      };
      setClipboard((prev) => [item, ...prev.slice(0, 49)]);
      navigator.clipboard?.writeText(content).catch(() => undefined);
      const native = getNativeKde();
      if (native && nativeActive) {
        native.sendClipboard({ deviceId: activeDevice.id, content }).catch(() => undefined);
      } else if (bridgeConnected) {
        bridgePushClipboard(bridgeConfig, activeDevice.id, content).catch(() => undefined);
      }
      pushToast(
        language === 'bn'
          ? `${activeDevice.name}-এ পাঠানো হয়েছে`
          : `Synced to ${activeDevice.name}`,
        content.slice(0, 60)
      );
    },
    [ignoreSensitive, localDeviceName, activeDevice.id, activeDevice.name, pushToast, language, t, nativeActive, bridgeConnected, bridgeConfig]
  );

  const handleReadSystemClipboard = useCallback(async () => {
    if (bridgeConnected) {
      try {
        const res = await bridgePullClipboard(bridgeConfig);
        if (res.content.trim()) {
          const item: ClipboardItem = {
            id: `clip-pc-${Date.now()}`,
            content: res.content.trim(),
            kind: classifyClipboard(res.content),
            sourceDeviceId: 'pc-bridge',
            sourceDeviceName: res.hostname,
            direction: 'incoming',
            timestamp: language === 'bn' ? 'এইমাত্র' : 'Just now',
            pinned: false,
          };
          setClipboard((prev) => [item, ...prev.slice(0, 49)]);
          navigator.clipboard?.writeText(res.content.trim()).catch(() => undefined);
          pushToast(
            language === 'bn' ? `${res.hostname} থেকে পড়া হয়েছে` : `Pulled from ${res.hostname}`,
            res.content.trim().slice(0, 60)
          );
          return;
        }
      } catch {
        // fallback to browser clipboard
      }
    }
    try {
      const text = await navigator.clipboard.readText();
      if (!text.trim()) {
        pushToast(
          language === 'bn' ? 'ক্লিপবোর্ড খালি' : 'Local clipboard is empty'
        );
        return;
      }
      handlePushClipboard(text.trim());
    } catch {
      pushToast(
        language === 'bn'
          ? 'ব্রাউজার ক্লিপবোর্ড অনুমতি প্রয়োজন'
          : 'Browser blocked clipboard read',
        language === 'bn'
          ? 'সরাসরি উপরের বক্সে পেস্ট করে পাঠাতে পারেন।'
          : 'Paste directly into the box above to push manually.'
      );
    }
  }, [handlePushClipboard, pushToast, language, bridgeConnected, bridgeConfig]);

  const handleSimulateIncomingClipboard = useCallback(() => {
    const sample = SIMULATED_CLIPBOARD_SAMPLES[simSampleIdx.current % SIMULATED_CLIPBOARD_SAMPLES.length];
    simSampleIdx.current += 1;
    const item: ClipboardItem = {
      id: `clip-${Date.now()}`,
      content: sample.content,
      kind: sample.kind,
      sourceDeviceId: activeDevice.id,
      sourceDeviceName: activeDevice.name,
      direction: 'incoming',
      timestamp: language === 'bn' ? 'এইমাত্র' : 'Just now',
      pinned: false,
    };
    setClipboard((prev) => [item, ...prev.slice(0, 49)]);
    if (autoClipboardSync) {
      navigator.clipboard?.writeText(sample.content).catch(() => undefined);
      pushToast(
        language === 'bn'
          ? `অটো সিংক হয়েছে · ${activeDevice.name}`
          : `Auto-synced from ${activeDevice.name}`,
        sample.content,
        t.common.copy,
        () => handleCopyText(sample.content)
      );
    } else {
      pushToast(
        language === 'bn'
          ? `${activeDevice.name} থেকে এসেছে`
          : `Received from ${activeDevice.name}`,
        sample.content
      );
    }
  }, [activeDevice.id, activeDevice.name, autoClipboardSync, handleCopyText, pushToast, language, t]);

  const handleSendFiles = useCallback(
    (files: File[]) => {
      files.forEach((file, index) => {
        const id = `tr-${Date.now()}-${index}`;
        const isImg = file.type.startsWith('image/');
        const entry: FileTransfer = {
          id,
          name: file.name,
          sizeBytes: file.size || 245_000,
          type: isImg ? 'photo' : 'file',
          direction: 'sent',
          deviceId: activeDevice.id,
          deviceName: activeDevice.name,
          progress: 8,
          status: 'transferring',
          speedMBps: 24.6 + Math.random() * 14,
          timestamp: language === 'bn' ? 'এইমাত্র' : 'Just now',
        };
        setTransfers((prev) => [entry, ...prev]);

        const native = getNativeKde();
        if (native && nativeActive) {
          fileToBase64(file)
            .then((base64) =>
              native.shareFile({
                deviceId: activeDevice.id,
                filename: file.name,
                base64,
              })
            )
            .then(() => {
              setTransfers((prev) =>
                prev.map((tr) =>
                  tr.id === id ? { ...tr, progress: 100, status: 'completed' } : tr
                )
              );
              pushToast(
                language === 'bn' ? 'ফাইল পাঠানো সম্পন্ন' : 'Transfer complete',
                `${file.name} → ${activeDevice.name}`
              );
            })
            .catch((err) => {
              setTransfers((prev) =>
                prev.map((tr) => (tr.id === id ? { ...tr, status: 'cancelled' } : tr))
              );
              pushToast(
                language === 'bn' ? 'ফাইল পাঠানো ব্যর্থ' : 'Transfer failed',
                err instanceof Error ? err.message : undefined
              );
            });
          return;
        }

        if (bridgeConnected) {
          bridgeShareFile(bridgeConfig, activeDevice.id, file)
            .then(() => {
              setTransfers((prev) =>
                prev.map((tr) =>
                  tr.id === id ? { ...tr, progress: 100, status: 'completed' } : tr
                )
              );
              pushToast(
                language === 'bn' ? 'ফাইল পাঠানো সম্পন্ন' : 'Transfer complete',
                `${file.name} → ${activeDevice.name}`
              );
            })
            .catch((err) => {
              setTransfers((prev) =>
                prev.map((tr) => (tr.id === id ? { ...tr, status: 'cancelled' } : tr))
              );
              pushToast(
                language === 'bn' ? 'ফাইল পাঠানো ব্যর্থ' : 'Transfer failed',
                err instanceof Error ? err.message : undefined
              );
            });
          return;
        }

        const timer = window.setInterval(() => {
          setTransfers((prev) => {
            const target = prev.find((tr) => tr.id === id);
            if (!target || target.status !== 'transferring') {
              window.clearInterval(timer);
              return prev;
            }
            const nextProgress = Math.min(100, target.progress + 14 + Math.round(Math.random() * 16));
            if (nextProgress >= 100) {
              window.clearInterval(timer);
              pushToast(
                language === 'bn' ? 'ফাইল পাঠানো সম্পন্ন' : 'Transfer complete',
                `${file.name} → ${activeDevice.name}`
              );
              return prev.map((tr) =>
                tr.id === id ? { ...tr, progress: 100, status: 'completed' } : tr
              );
            }
            return prev.map((tr) => (tr.id === id ? { ...tr, progress: nextProgress } : tr));
          });
        }, 280);
      });
    },
    [activeDevice.id, activeDevice.name, pushToast, language, nativeActive, bridgeConnected, bridgeConfig]
  );

  const handleSendUrl = useCallback(
    (url: string) => {
      const native = getNativeKde();
      if (native && nativeActive) {
        native.shareUrl({ deviceId: activeDevice.id, url }).catch((err) =>
          pushToast('Share URL failed', err instanceof Error ? err.message : undefined)
        );
      } else if (bridgeConnected) {
        bridgeShareUrl(bridgeConfig, activeDevice.id, url).catch((err) =>
          pushToast('Share URL failed', err instanceof Error ? err.message : undefined)
        );
      }
      const tr: FileTransfer = {
        id: `tr-${Date.now()}`,
        name: url,
        sizeBytes: 0,
        type: 'url',
        direction: 'sent',
        deviceId: activeDevice.id,
        deviceName: activeDevice.name,
        progress: 100,
        status: 'completed',
        speedMBps: 0,
        timestamp: language === 'bn' ? 'এইমাত্র' : 'Just now',
        url,
      };
      setTransfers((prev) => [tr, ...prev]);
      pushToast(
        language === 'bn' ? `${activeDevice.name}-এ লিংক খোলা হয়েছে` : `Opened URL on ${activeDevice.name}`,
        url
      );
    },
    [activeDevice.id, activeDevice.name, pushToast, language, nativeActive, bridgeConnected, bridgeConfig]
  );

  const handlePairDevice = useCallback(
    (id: string) => {
      const native = getNativeKde();
      if (native && nativeActive) {
        native.sendPair({ deviceId: id, pair: true }).catch((err) =>
          pushToast('Pair failed', err instanceof Error ? err.message : undefined)
        );
      } else if (bridgeConnected) {
        bridgePair(bridgeConfig, id).catch((err) =>
          pushToast('Pair failed', err instanceof Error ? err.message : undefined)
        );
      }
      setDevices((prev) =>
        prev.map((d) => (d.id === id ? { ...d, paired: true, lastSeen: 'Now' } : d))
      );
      setActiveDeviceId(id);
      const dev = devices.find((d) => d.id === id);
      pushToast(
        language === 'bn' ? 'ডিভাইস পেয়ার হয়েছে' : 'Device paired',
        dev?.name
      );
    },
    [devices, pushToast, language, nativeActive, bridgeConnected, bridgeConfig]
  );

  const handleUnpairDevice = useCallback(
    (id: string) => {
      const native = getNativeKde();
      if (native && nativeActive) {
        native.sendPair({ deviceId: id, pair: false }).catch((err) =>
          pushToast('Unpair failed', err instanceof Error ? err.message : undefined)
        );
      } else if (bridgeConnected) {
        bridgeUnpair(bridgeConfig, id).catch((err) =>
          pushToast('Unpair failed', err instanceof Error ? err.message : undefined)
        );
      }
      const dev = devices.find((d) => d.id === id);
      setDevices((prev) =>
        prev.map((d) => (d.id === id ? { ...d, paired: false, lastSeen: 'Unpaired' } : d))
      );
      if (activeDeviceId === id) {
        const next = devices.find((d) => d.paired && d.id !== id);
        if (next) setActiveDeviceId(next.id);
      }
      pushToast(
        language === 'bn' ? 'ডিভাইস আনপেয়ার হয়েছে' : 'Device unpaired',
        dev?.name
      );
    },
    [devices, activeDeviceId, pushToast, language, nativeActive, bridgeConnected, bridgeConfig]
  );

  const handleRunCommand = useCallback(
    (id: string) => {
      setRunningCommandId(id);
      const cmd = commands.find((c) => c.id === id);
      const native = getNativeKde();
      if (native && nativeActive && cmd?.remoteKey) {
        native
          .runCommand({ deviceId: activeDevice.id, key: cmd.remoteKey })
          .then(() => {
            setRunningCommandId(null);
            setCommands((prev) =>
              prev.map((c) =>
                c.id === id
                  ? { ...c, lastOutput: `Sent to ${activeDevice.name}`, lastRunAt: nowTimeLabel() }
                  : c
              )
            );
            pushToast(
              language === 'bn' ? 'কমান্ড পাঠানো হয়েছে' : 'Command sent',
              cmd.name
            );
          })
          .catch((err) => {
            setRunningCommandId(null);
            pushToast('Command failed', err instanceof Error ? err.message : undefined);
          });
        return;
      }
      window.setTimeout(() => {
        setRunningCommandId(null);
        const output = `Executed on ${activeDevice.name} (exit 0)`;
        setCommands((prev) =>
          prev.map((c) =>
            c.id === id ? { ...c, lastOutput: output, lastRunAt: nowTimeLabel() } : c
          )
        );
        pushToast(
          language === 'bn' ? 'কমান্ড সম্পন্ন হয়েছে' : 'Command executed',
          cmd?.name
        );
      }, 600);
    },
    [commands, activeDevice.id, activeDevice.name, pushToast, language, nativeActive]
  );

  const handleCycleTheme = useCallback(() => {
    setThemeMode((prev) => (prev === 'light' ? 'dark' : prev === 'dark' ? 'system' : 'light'));
  }, []);

  const handleToggleLanguage = useCallback(() => {
    setLanguage((prev) => (prev === 'en' ? 'bn' : 'en'));
  }, []);

  const headerSubtitle = useMemo(() => {
    switch (activeSection) {
      case 'overview':
        return `${activeDevice.name} · ${activeDevice.reachable ? t.common.connected : t.common.offline}`;
      case 'clipboard':
        return autoClipboardSync ? t.clipboard.autoSync : t.common.disabled;
      case 'share':
        return t.share.subtitle;
      case 'remote':
        return t.remote.subtitle;
      case 'media':
        return t.media.subtitle;
      case 'notifications':
        return t.notifications.subtitle;
      case 'messages':
        return t.messages.subtitle;
      case 'commands':
        return t.commands.subtitle;
      case 'storage':
        return t.storage.subtitle;
      case 'connect':
        return nativeActive
          ? `${nativeInfo?.deviceName ?? 'Android'} · ${
              language === 'bn' ? 'নেটিভ LAN চালু' : 'Native LAN active'
            }`
          : bridgeConnected && bridgeHealth
            ? `${bridgeHealth.hostname} · ${t.common.connected}`
            : language === 'bn'
              ? 'পুরোনো পিসির KDE Connect-এর সাথে সংযোগ'
              : 'Bridge to native KDE Connect on your PC';
      case 'settings':
        return t.settings.subtitle;
    }
  }, [activeSection, activeDevice.name, activeDevice.reachable, autoClipboardSync, nativeActive, nativeInfo, bridgeConnected, bridgeHealth, language, t]);

  const pageTitle = activeSection === 'overview' ? t.nav.overview : t.nav[activeSection];

  return (
    <MotionConfig reducedMotion="user">
      <div className="flex min-h-screen bg-m3-bg text-m3-on-surface">
        <Sidebar
          activeSection={activeSection}
          onSelectSection={setActiveSection}
          devices={devices}
          activeDeviceId={activeDevice.id}
          onSelectDevice={(id) => {
            setActiveDeviceId(id);
            const dev = devices.find((d) => d.id === id);
            if (dev) {
              pushToast(
                language === 'bn' ? 'সক্রিয় ডিভাইস পরিবর্তন হয়েছে' : 'Switched device',
                dev.name
              );
            }
          }}
          unreadNotifications={notifications.length}
          unreadMessages={unreadMessages}
          themeMode={themeMode}
          onCycleTheme={handleCycleTheme}
          isDarkResolved={isDarkResolved}
          language={language}
          onToggleLanguage={handleToggleLanguage}
          t={t}
        />

        <div className="flex min-w-0 flex-1 flex-col">
          {/* Compact Top App Bar */}
          <header className="sticky top-0 z-30 flex h-14 items-center justify-between gap-4 border-b border-m3-outline-variant/50 bg-m3-bg/88 px-4 backdrop-blur-md sm:h-16 sm:px-8">
            <div className="min-w-0">
              <h1 className="truncate text-lg font-semibold tracking-tight text-m3-on-surface sm:text-xl">
                {pageTitle}
              </h1>
              <p className="hidden truncate text-xs text-m3-on-surface-variant sm:block">
                {headerSubtitle}
              </p>
            </div>

            <div className="flex shrink-0 items-center gap-2">
              <PWAInstallButton language={language} variant="compact" />
              <button
                type="button"
                onClick={handleToggleLanguage}
                className="flex h-9 items-center justify-center rounded-full bg-m3-surface-container px-3 text-xs font-medium text-m3-on-surface lg:hidden cursor-pointer"
              >
                {language === 'en' ? 'বাংলা' : 'EN'}
              </button>
              <button
                type="button"
                onClick={handleCycleTheme}
                aria-label="Toggle theme"
                className="flex h-9 w-9 items-center justify-center rounded-full bg-m3-surface-container text-m3-on-surface hover:bg-m3-surface-high transition-colors cursor-pointer"
              >
                {isDarkResolved ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
              </button>
            </div>
          </header>

          {!isOnline && (
            <div className="bg-m3-surface-container px-4 py-2 text-center text-xs font-medium text-m3-on-surface">
              {language === 'bn'
                ? 'অফলাইন মোড — ক্যাশ করা ডেটা দেখানো হচ্ছে।'
                : 'Offline mode — showing cached app shell and local data.'}
            </div>
          )}

          {/* Main Animated Workspace Viewport */}
          <main
            className={`flex-1 pb-24 lg:pb-10 ${
              compactMode ? 'px-4 py-4 sm:px-6 sm:py-5' : 'px-4 py-5 sm:px-8 sm:py-7'
            }`}
          >
            <AnimatePresence mode="wait">
              <motion.div
                key={activeSection}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.18, ease: M3_EASE }}
              >
                {activeSection === 'overview' && (
                  <OverviewView
                    activeDevice={activeDevice}
                    devices={devices}
                    autoClipboardSync={autoClipboardSync}
                    onToggleAutoClipboard={(v) => {
                      setAutoClipboardSync(v);
                      pushToast(
                        v
                          ? language === 'bn'
                            ? 'অটো ক্লিপবোর্ড সিংক চালু'
                            : 'Auto clipboard sync enabled'
                          : language === 'bn'
                            ? 'অটো ক্লিপবোর্ড সিংক বন্ধ'
                            : 'Auto clipboard sync paused'
                      );
                    }}
                    clipboard={clipboard}
                    media={activeTrack}
                    onTogglePlay={() =>
                      setTracks((prev) =>
                        prev.map((tr) =>
                          tr.id === activeTrackId ? { ...tr, playing: !tr.playing } : tr
                        )
                      )
                    }
                    onNextTrack={() => {
                      const idx = tracks.findIndex((tr) => tr.id === activeTrackId);
                      const next = tracks[(idx + 1) % tracks.length];
                      setActiveTrackId(next.id);
                    }}
                    notifications={notifications}
                    transfers={transfers}
                    ringingDeviceId={ringingDeviceId}
                    onToggleRing={handleToggleRing}
                    onSendPing={(dev) => {
                      const native = getNativeKde();
                      if (native && nativeActive) {
                        native.sendPing({ deviceId: dev.id, message: 'Ping from KDE Connect' }).catch((err) =>
                          pushToast('Ping failed', err instanceof Error ? err.message : undefined)
                        );
                      } else if (bridgeConnected) {
                        bridgePing(bridgeConfig, dev.id).catch((err) =>
                          pushToast('Ping failed', err instanceof Error ? err.message : undefined)
                        );
                      }
                      pushToast(
                        language === 'bn' ? 'পিং পাঠানো হয়েছে' : 'Ping sent',
                        dev.name
                      );
                    }}
                    onToggleLock={(dev) => {
                      const native = getNativeKde();
                      if (native && nativeActive) {
                        native.setLock({ deviceId: dev.id, locked: !dev.locked }).catch((err) =>
                          pushToast('Lock failed', err instanceof Error ? err.message : undefined)
                        );
                      } else if (bridgeConnected && !dev.locked) {
                        bridgeLock(bridgeConfig, dev.id).catch((err) =>
                          pushToast('Lock failed', err instanceof Error ? err.message : undefined)
                        );
                      }
                      setDevices((prev) =>
                        prev.map((d) => (d.id === dev.id ? { ...d, locked: !d.locked } : d))
                      );
                      pushToast(
                        dev.locked
                          ? language === 'bn'
                            ? 'ডিভাইস আনলক করা হয়েছে'
                            : 'Unlock requested'
                          : language === 'bn'
                            ? 'ডিভাইস লক করা হয়েছে'
                            : 'Screen locked',
                        dev.name
                      );
                    }}
                    onPairDevice={handlePairDevice}
                    onUnpairDevice={handleUnpairDevice}
                    onSelectDevice={setActiveDeviceId}
                    onNavigate={setActiveSection}
                    onSyncClipboardNow={handleSimulateIncomingClipboard}
                    onCopyText={handleCopyText}
                    onRefreshDiscovery={() => {
                      const native = getNativeKde();
                      if (native && nativeActive) {
                        native.refreshDiscovery().catch(() => undefined);
                        pushToast(
                          language === 'bn'
                            ? 'Wi-Fi-এ Fedora/PC খোঁজা হচ্ছে'
                            : 'Scanning Wi-Fi for KDE Connect PCs'
                        );
                      } else if (bridgeConnected) {
                        handleSyncBridgeDevices();
                      } else {
                        pushToast(
                          language === 'bn'
                            ? 'লোকাল নেটওয়ার্ক স্ক্যান করা হয়েছে'
                            : 'Refreshed local network discovery'
                        );
                      }
                    }}
                    t={t}
                  />
                )}

                {activeSection === 'clipboard' && (
                  <ClipboardView
                    items={clipboard}
                    activeDevice={activeDevice}
                    autoSync={autoClipboardSync}
                    onToggleAutoSync={setAutoClipboardSync}
                    ignoreSensitive={ignoreSensitive}
                    onToggleIgnoreSensitive={setIgnoreSensitive}
                    onPushClipboard={handlePushClipboard}
                    onReadSystemClipboard={handleReadSystemClipboard}
                    onSimulateIncoming={handleSimulateIncomingClipboard}
                    onCopyItem={handleCopyText}
                    onTogglePin={(id) =>
                      setClipboard((prev) =>
                        prev.map((c) => (c.id === id ? { ...c, pinned: !c.pinned } : c))
                      )
                    }
                    onDeleteItem={(id) =>
                      setClipboard((prev) => prev.filter((c) => c.id !== id))
                    }
                    onClearAll={() => {
                      setClipboard([]);
                      pushToast(
                        language === 'bn' ? 'ক্লিপবোর্ড হিস্ট্রি মুছে ফেলা হয়েছে' : 'Clipboard history cleared'
                      );
                    }}
                    t={t}
                  />
                )}

                {activeSection === 'share' && (
                  <ShareView
                    activeDevice={activeDevice}
                    transfers={transfers}
                    onSendFiles={handleSendFiles}
                    onSendUrl={handleSendUrl}
                    onCancelTransfer={(id) =>
                      setTransfers((prev) =>
                        prev.map((tr) =>
                          tr.id === id ? { ...tr, status: 'cancelled' } : tr
                        )
                      )
                    }
                    onClearHistory={() =>
                      setTransfers((prev) => prev.filter((tr) => tr.status === 'transferring'))
                    }
                    t={t}
                  />
                )}

                {activeSection === 'remote' && (
                  <RemoteInputView
                    activeDevice={activeDevice}
                    onEmitEvent={(label) => pushToast(label)}
                    onMousepadAction={(payload) => {
                      const native = getNativeKde();
                      if (!native || !nativeActive) return;
                      if (payload.shortcut) {
                        const mapped = KDE_SPECIAL_KEYS[payload.shortcut];
                        if (mapped) {
                          native
                            .sendMousepad({ deviceId: activeDevice.id, ...mapped })
                            .catch(() => undefined);
                        }
                        return;
                      }
                      native
                        .sendMousepad({
                          deviceId: activeDevice.id,
                          dx: payload.dx,
                          dy: payload.dy,
                          singleclick: payload.singleclick,
                          rightclick: payload.rightclick,
                          middleclick: payload.middleclick,
                          scroll: payload.scroll,
                          key: payload.key,
                        })
                        .catch(() => undefined);
                    }}
                    onPresenterAction={(payload) => {
                      const native = getNativeKde();
                      if (!native || !nativeActive) return;
                      native
                        .sendPresenter({ deviceId: activeDevice.id, ...payload })
                        .catch(() => undefined);
                    }}
                    t={t}
                  />
                )}

                {activeSection === 'media' && (
                  <MediaView
                    tracks={tracks}
                    activeTrackId={activeTrackId}
                    onSelectTrack={(id) => {
                      setActiveTrackId(id);
                      const native = getNativeKde();
                      const target = tracks.find((tr) => tr.id === id);
                      if (native && nativeActive && target) {
                        native
                          .sendMprisAction({
                            deviceId: activeDevice.id,
                            player: target.player,
                            requestNowPlaying: true,
                          })
                          .catch(() => undefined);
                      }
                    }}
                    onTogglePlay={() => {
                      const native = getNativeKde();
                      if (native && nativeActive) {
                        native
                          .sendMprisAction({
                            deviceId: activeDevice.id,
                            player: activeTrack.player,
                            action: 'PlayPause',
                          })
                          .catch(() => undefined);
                      }
                      setTracks((prev) =>
                        prev.map((tr) =>
                          tr.id === activeTrackId ? { ...tr, playing: !tr.playing } : tr
                        )
                      );
                    }}
                    onPrevTrack={() => {
                      const native = getNativeKde();
                      if (native && nativeActive) {
                        native
                          .sendMprisAction({
                            deviceId: activeDevice.id,
                            player: activeTrack.player,
                            action: 'Previous',
                          })
                          .catch(() => undefined);
                        return;
                      }
                      const idx = tracks.findIndex((tr) => tr.id === activeTrackId);
                      const prevTrack = tracks[(idx - 1 + tracks.length) % tracks.length];
                      setActiveTrackId(prevTrack.id);
                    }}
                    onNextTrack={() => {
                      const native = getNativeKde();
                      if (native && nativeActive) {
                        native
                          .sendMprisAction({
                            deviceId: activeDevice.id,
                            player: activeTrack.player,
                            action: 'Next',
                          })
                          .catch(() => undefined);
                        return;
                      }
                      const idx = tracks.findIndex((tr) => tr.id === activeTrackId);
                      const next = tracks[(idx + 1) % tracks.length];
                      setActiveTrackId(next.id);
                    }}
                    onSeek={(sec) => {
                      const native = getNativeKde();
                      if (native && nativeActive) {
                        native
                          .sendMprisAction({
                            deviceId: activeDevice.id,
                            player: activeTrack.player,
                            SetPosition: sec * 1000,
                          })
                          .catch(() => undefined);
                      }
                      setTracks((prev) =>
                        prev.map((tr) =>
                          tr.id === activeTrackId ? { ...tr, positionSec: sec } : tr
                        )
                      );
                    }}
                    onToggleShuffle={() => {
                      const native = getNativeKde();
                      if (native && nativeActive) {
                        native
                          .sendMprisAction({
                            deviceId: activeDevice.id,
                            player: activeTrack.player,
                            setShuffle: !activeTrack.shuffle,
                          })
                          .catch(() => undefined);
                      }
                      setTracks((prev) =>
                        prev.map((tr) =>
                          tr.id === activeTrackId ? { ...tr, shuffle: !tr.shuffle } : tr
                        )
                      );
                    }}
                    onCycleRepeat={() => {
                      const nextLoop =
                        activeTrack.repeat === 'off'
                          ? 'all'
                          : activeTrack.repeat === 'all'
                            ? 'one'
                            : 'off';
                      const native = getNativeKde();
                      if (native && nativeActive) {
                        native
                          .sendMprisAction({
                            deviceId: activeDevice.id,
                            player: activeTrack.player,
                            setLoopStatus:
                              nextLoop === 'one'
                                ? 'Track'
                                : nextLoop === 'all'
                                  ? 'Playlist'
                                  : 'None',
                          })
                          .catch(() => undefined);
                      }
                      setTracks((prev) =>
                        prev.map((tr) =>
                          tr.id === activeTrackId ? { ...tr, repeat: nextLoop } : tr
                        )
                      );
                    }}
                    onTrackVolume={(vol) => {
                      const native = getNativeKde();
                      if (native && nativeActive) {
                        native
                          .sendMprisAction({
                            deviceId: activeDevice.id,
                            player: activeTrack.player,
                            setVolume: vol,
                          })
                          .catch(() => undefined);
                      }
                      setTracks((prev) =>
                        prev.map((tr) =>
                          tr.id === activeTrackId ? { ...tr, volume: vol } : tr
                        )
                      );
                    }}
                    sinks={sinks}
                    onSinkVolume={(id, volume) => {
                      const native = getNativeKde();
                      if (native && nativeActive) {
                        native
                          .sendSystemVolume({
                            deviceId: activeDevice.id,
                            name: id,
                            volume: Math.round((volume / 100) * 65536),
                          })
                          .catch(() => undefined);
                      }
                      setSinks((prev) =>
                        prev.map((s) => (s.id === id ? { ...s, volume, muted: volume === 0 } : s))
                      );
                    }}
                    onToggleSinkMute={(id) => {
                      const target = sinks.find((s) => s.id === id);
                      const nextMuted = target ? !target.muted : true;
                      const native = getNativeKde();
                      if (native && nativeActive) {
                        native
                          .sendSystemVolume({
                            deviceId: activeDevice.id,
                            name: id,
                            muted: nextMuted,
                          })
                          .catch(() => undefined);
                      }
                      setSinks((prev) =>
                        prev.map((s) => (s.id === id ? { ...s, muted: nextMuted } : s))
                      );
                    }}
                    onSetDefaultSink={(id) => {
                      const native = getNativeKde();
                      if (native && nativeActive) {
                        native
                          .sendSystemVolume({
                            deviceId: activeDevice.id,
                            name: id,
                            enabled: true,
                          })
                          .catch(() => undefined);
                      }
                      setSinks((prev) =>
                        prev.map((s) =>
                          s.kind === 'mic' ? s : { ...s, isDefault: s.id === id }
                        )
                      );
                    }}
                    t={t}
                  />
                )}

                {activeSection === 'notifications' && (
                  <NotificationsView
                    notifications={notifications}
                    mutedApps={mutedApps}
                    onDismiss={(id) =>
                      setNotifications((prev) => prev.filter((n) => n.id !== id))
                    }
                    onClearAll={() => setNotifications([])}
                    onReply={(id, text) => {
                      const target = notifications.find((n) => n.id === id);
                      const native = getNativeKde();
                      if (native && nativeActive && target?.requestReplyId) {
                        native
                          .replyNotification({
                            deviceId: target.deviceId || activeDevice.id,
                            requestReplyId: target.requestReplyId,
                            message: text,
                          })
                          .catch(() => undefined);
                      }
                      setNotifications((prev) =>
                        prev.map((n) => (n.id === id ? { ...n, repliedText: text } : n))
                      );
                      pushToast(
                        language === 'bn' ? 'রিপ্লাই পাঠানো হয়েছে' : 'Reply sent',
                        text
                      );
                    }}
                    onToggleMuteApp={(app) => {
                      setMutedApps((prev) =>
                        prev.includes(app) ? prev.filter((a) => a !== app) : [...prev, app]
                      );
                      pushToast(
                        mutedApps.includes(app)
                          ? `${t.notifications.unmuteApp}: ${app}`
                          : `${t.notifications.muteApp}: ${app}`
                      );
                    }}
                    onSimulateNotification={() => {
                      const next: NotificationItem = {
                        id: `notif-${Date.now()}`,
                        app: 'Signal',
                        title: 'Rafi Hasan',
                        body: 'The dark theme contrast feels super comfortable at night.',
                        time: language === 'bn' ? 'এইমাত্র' : 'Just now',
                        deviceId: activeDevice.id,
                        deviceName: activeDevice.name,
                        replyable: true,
                      };
                      setNotifications((prev) => [next, ...prev]);
                      pushToast(`${next.app} · ${next.title}`, next.body);
                    }}
                    t={t}
                  />
                )}

                {activeSection === 'messages' && (
                  <MessagesView
                    threads={smsThreads}
                    onSendMessage={(threadId, text) => {
                      const targetThread = smsThreads.find((th) => th.id === threadId);
                      if (bridgeConnected && targetThread?.phone) {
                        bridgeSendSms(bridgeConfig, activeDevice.id, targetThread.phone, text).catch(
                          (err) =>
                            pushToast('SMS failed', err instanceof Error ? err.message : undefined)
                        );
                      }
                      const time = nowTimeLabel();
                      setSmsThreads((prev) =>
                        prev.map((th) =>
                          th.id === threadId
                            ? {
                                ...th,
                                lastTime: time,
                                unread: 0,
                                messages: [
                                  ...th.messages,
                                  { id: `m-${Date.now()}`, sender: 'me', text, time },
                                ],
                              }
                            : th
                        )
                      );
                      pushToast(
                        language === 'bn' ? 'মেসেজ পাঠানো হয়েছে' : 'Message sent',
                        activeDevice.name
                      );
                    }}
                    onMarkRead={(threadId) =>
                      setSmsThreads((prev) =>
                        prev.map((th) => (th.id === threadId ? { ...th, unread: 0 } : th))
                      )
                    }
                    onCreateThread={(contact, phone, text) => {
                      const time = nowTimeLabel();
                      const created: SmsThread = {
                        id: `sms-${Date.now()}`,
                        contact,
                        phone,
                        unread: 0,
                        lastTime: time,
                        messages: [{ id: `m-${Date.now()}`, sender: 'me', text, time }],
                      };
                      setSmsThreads((prev) => [created, ...prev]);
                      pushToast(
                        language === 'bn' ? 'নতুন মেসেজ পাঠানো হয়েছে' : 'New message sent',
                        contact
                      );
                    }}
                    onCopyText={handleCopyText}
                    t={t}
                  />
                )}

                {activeSection === 'commands' && (
                  <CommandsView
                    commands={commands}
                    onRunCommand={handleRunCommand}
                    runningId={runningCommandId}
                    onSaveCommand={(cmd, editId) => {
                      if (editId) {
                        setCommands((prev) =>
                          prev.map((c) => (c.id === editId ? { ...c, ...cmd } : c))
                        );
                      } else {
                        setCommands((prev) => [{ id: `cmd-${Date.now()}`, ...cmd }, ...prev]);
                      }
                      pushToast(
                        language === 'bn' ? 'কমান্ড সংরক্ষিত হয়েছে' : 'Command saved',
                        cmd.name
                      );
                    }}
                    onDeleteCommand={(id) =>
                      setCommands((prev) => prev.filter((c) => c.id !== id))
                    }
                    t={t}
                  />
                )}

                {activeSection === 'storage' && (
                  <StorageView
                    activeDevice={activeDevice}
                    files={INITIAL_FILES}
                    onDownloadFile={(entry: FileEntry) =>
                      pushToast(
                        language === 'bn' ? 'ডাউনলোড শুরু হয়েছে' : 'Downloading file',
                        `${entry.name} · ${activeDevice.name}`
                      )
                    }
                    t={t}
                  />
                )}

                {activeSection === 'connect' && (
                  <ConnectPCView
                    language={language}
                    nativeActive={nativeActive}
                    nativeInfo={nativeInfo}
                    onNativeRefresh={() => {
                      const native = getNativeKde();
                      native?.refreshDiscovery().catch(() => undefined);
                      pushToast(
                        language === 'bn'
                          ? 'Wi-Fi-এ Fedora/PC খোঁজা হচ্ছে'
                          : 'Scanning Wi-Fi for KDE Connect PCs'
                      );
                    }}
                    onNativeAddIp={(ip) => {
                      const native = getNativeKde();
                      native
                        ?.addCustomIp({ ip })
                        .then(() =>
                          pushToast(
                            language === 'bn'
                              ? 'PC IP যোগ করা হয়েছে'
                              : 'Sent direct identity to PC',
                            ip
                          )
                        )
                        .catch((err) =>
                          pushToast('Add IP failed', err instanceof Error ? err.message : undefined)
                        );
                    }}
                    bridgeConfig={bridgeConfig}
                    bridgeConnected={bridgeConnected}
                    bridgeHealth={bridgeHealth}
                    bridgeError={bridgeError}
                    connecting={bridgeConnecting}
                    onConnect={handleConnectBridge}
                    onDisconnect={handleDisconnectBridge}
                    onSyncDevices={handleSyncBridgeDevices}
                    onCopyText={handleCopyText}
                  />
                )}

                {activeSection === 'settings' && (
                  <SettingsView
                    themeMode={themeMode}
                    onChangeThemeMode={setThemeMode}
                    accentSeed={accentSeed}
                    onChangeAccentSeed={setAccentSeed}
                    language={language}
                    onChangeLanguage={setLanguage}
                    localDeviceName={localDeviceName}
                    onChangeLocalDeviceName={(name) => {
                      setLocalDeviceName(name);
                      const native = getNativeKde();
                      if (native && nativeActive && name.trim()) {
                        native.setDeviceName({ name: name.trim() }).catch(() => undefined);
                      }
                    }}
                    discoverable={discoverable}
                    onToggleDiscoverable={setDiscoverable}
                    compactMode={compactMode}
                    onToggleCompactMode={setCompactMode}
                    plugins={plugins}
                    onTogglePlugin={(id, enabled) => {
                      setPlugins((prev) =>
                        prev.map((p) => (p.id === id ? { ...p, enabled } : p))
                      );
                      if (id === 'clipboard') setAutoClipboardSync(enabled);
                      const plugin = plugins.find((p) => p.id === id);
                      if (plugin) {
                        pushToast(
                          `${language === 'bn' ? plugin.nameBn : plugin.name}: ${
                            enabled ? t.common.enabled : t.common.disabled
                          }`
                        );
                      }
                    }}
                    t={t}
                  />
                )}
              </motion.div>
            </AnimatePresence>
          </main>
        </div>

        <ToastHost toasts={toasts} onDismiss={dismissToast} />
      </div>
    </MotionConfig>
  );
}
