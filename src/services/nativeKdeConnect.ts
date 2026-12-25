import type { Device } from '../types';

interface PluginListenerHandle {
  remove: () => Promise<void>;
}

interface NativeKdePlugin {
  startService: () => Promise<{ ok: boolean; deviceId: string; deviceName: string; tcpPort: number }>;
  getLocalInfo: () => Promise<{ deviceId: string; deviceName: string; running: boolean; tcpPort: number }>;
  setDeviceName: (opts: { name: string }) => Promise<{ deviceName: string }>;
  refreshDiscovery: () => Promise<{ ok: boolean }>;
  addCustomIp: (opts: { ip: string }) => Promise<{ ok: boolean; ip: string }>;
  getDevices: () => Promise<{ devices: Device[] }>;
  sendPair: (opts: { deviceId: string; pair: boolean }) => Promise<{ ok: boolean }>;
  sendPing: (opts: { deviceId: string; message?: string }) => Promise<{ ok: boolean }>;
  ringDevice: (opts: { deviceId: string }) => Promise<{ ok: boolean }>;
  setLock: (opts: { deviceId: string; locked: boolean }) => Promise<{ ok: boolean }>;
  sendClipboard: (opts: { deviceId: string; content: string }) => Promise<{ ok: boolean }>;
  sendMousepad: (opts: {
    deviceId: string;
    dx?: number;
    dy?: number;
    singleclick?: boolean;
    rightclick?: boolean;
    middleclick?: boolean;
    scroll?: boolean;
    key?: string;
    specialKey?: number;
    ctrl?: boolean;
    alt?: boolean;
    shift?: boolean;
    super?: boolean;
  }) => Promise<{ ok: boolean }>;
  sendPresenter: (opts: {
    deviceId: string;
    dx?: number;
    dy?: number;
    stop?: boolean;
  }) => Promise<{ ok: boolean }>;
  sendMprisAction: (opts: {
    deviceId: string;
    player?: string;
    action?: string;
    requestPlayerList?: boolean;
    requestNowPlaying?: boolean;
    setVolume?: number;
    Seek?: number;
    SetPosition?: number;
    setShuffle?: boolean;
    setLoopStatus?: 'None' | 'Track' | 'Playlist';
  }) => Promise<{ ok: boolean }>;
  sendSystemVolume: (opts: {
    deviceId: string;
    requestSinks?: boolean;
    name?: string;
    volume?: number;
    muted?: boolean;
    enabled?: boolean;
  }) => Promise<{ ok: boolean }>;
  requestCommands: (opts: { deviceId: string }) => Promise<{ ok: boolean }>;
  runCommand: (opts: { deviceId: string; key: string }) => Promise<{ ok: boolean }>;
  shareUrl: (opts: { deviceId: string; url: string }) => Promise<{ ok: boolean }>;
  shareFile: (opts: { deviceId: string; filename: string; base64: string }) => Promise<{ ok: boolean }>;
  replyNotification: (opts: {
    deviceId: string;
    requestReplyId: string;
    message: string;
  }) => Promise<{ ok: boolean }>;
  addListener: (
    eventName: string,
    listener: (data: Record<string, unknown>) => void
  ) => Promise<PluginListenerHandle>;
}

interface CapacitorWindow extends Window {
  Capacitor?: {
    isNativePlatform?: () => boolean;
    Plugins?: {
      KdeConnect?: NativeKdePlugin;
    };
  };
}

export function getNativeKde(): NativeKdePlugin | null {
  if (typeof window === 'undefined') return null;
  const win = window as CapacitorWindow;
  const plugin = win.Capacitor?.Plugins?.KdeConnect;
  if (!plugin) return null;
  if (typeof win.Capacitor?.isNativePlatform === 'function' && !win.Capacitor.isNativePlatform()) {
    return null;
  }
  return plugin;
}

export function isNativeKdeAvailable(): boolean {
  return getNativeKde() !== null;
}

export async function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = String(reader.result || '');
      const idx = result.indexOf(',');
      resolve(idx >= 0 ? result.slice(idx + 1) : result);
    };
    reader.onerror = () => reject(reader.error || new Error('Failed to read file'));
    reader.readAsDataURL(file);
  });
}

/**
 * KDE Connect official specialKey codes (from KDE/kdeconnect-kde mousepadplugin.cpp)
 */
export const KDE_SPECIAL_KEYS: Record<string, { specialKey?: number; key?: string; ctrl?: boolean; alt?: boolean; shift?: boolean; super?: boolean }> = {
  Esc: { specialKey: 16 },
  Tab: { specialKey: 15 },
  Enter: { specialKey: 12 },
  Backspace: { specialKey: 1 },
  Space: { key: ' ' },
  'Ctrl+C': { key: 'c', ctrl: true },
  'Ctrl+V': { key: 'v', ctrl: true },
  'Ctrl+Z': { key: 'z', ctrl: true },
  'Alt+Tab': { specialKey: 15, alt: true },
  Super: { super: true },
  'Ctrl+Shift+Esc': { specialKey: 16, ctrl: true, shift: true },
  Mute: { specialKey: 32 },
  Left: { specialKey: 4 },
  Right: { specialKey: 6 },
  F5: { specialKey: 25 },
};
