export type NavSection =
  | 'overview'
  | 'clipboard'
  | 'share'
  | 'remote'
  | 'media'
  | 'notifications'
  | 'messages'
  | 'commands'
  | 'storage'
  | 'connect'
  | 'settings';

export type ThemeMode = 'light' | 'dark' | 'system';
export type AccentSeed = 'breeze' | 'teal' | 'sage' | 'amber' | 'plum';
export type Language = 'en' | 'bn';

export type DeviceType = 'phone' | 'tablet' | 'laptop' | 'handheld';

export interface Device {
  id: string;
  name: string;
  type: DeviceType;
  os: string;
  paired: boolean;
  reachable: boolean;
  battery: number;
  charging: boolean;
  ip: string;
  network: string;
  signalStrength: number; // 1 to 4
  verificationKey: string;
  lastSeen: string;
  kdeVersion: string;
  muted: boolean;
  locked: boolean;
}

export type ClipboardKind = 'text' | 'url' | 'code';

export interface ClipboardItem {
  id: string;
  content: string;
  kind: ClipboardKind;
  sourceDeviceId: string;
  sourceDeviceName: string;
  direction: 'incoming' | 'outgoing' | 'local';
  timestamp: string;
  pinned: boolean;
  sensitive?: boolean;
}

export interface FileTransfer {
  id: string;
  name: string;
  sizeBytes: number;
  type: 'file' | 'url' | 'photo';
  direction: 'sent' | 'received';
  deviceId: string;
  deviceName: string;
  progress: number; // 0 to 100
  status: 'transferring' | 'completed' | 'cancelled';
  speedMBps: number;
  timestamp: string;
  url?: string;
}

export interface MediaTrack {
  id: string;
  player: 'Spotify' | 'VLC' | 'Firefox' | 'Elisa';
  title: string;
  artist: string;
  album: string;
  durationSec: number;
  positionSec: number;
  playing: boolean;
  shuffle: boolean;
  repeat: 'off' | 'all' | 'one';
  coverUrl: string;
  volume: number;
}

export interface VolumeSink {
  id: string;
  name: string;
  description: string;
  volume: number;
  muted: boolean;
  isDefault: boolean;
  kind: 'speakers' | 'headphones' | 'bluetooth' | 'mic';
}

export interface NotificationItem {
  id: string;
  app: string;
  title: string;
  body: string;
  time: string;
  deviceId: string;
  deviceName: string;
  replyable: boolean;
  muted?: boolean;
  read?: boolean;
  repliedText?: string;
  requestReplyId?: string;
}

export interface SmsMessage {
  id: string;
  sender: 'me' | 'them';
  text: string;
  time: string;
}

export interface SmsThread {
  id: string;
  contact: string;
  phone: string;
  unread: number;
  lastTime: string;
  messages: SmsMessage[];
}

export interface RemoteCommand {
  id: string;
  name: string;
  command: string;
  category: 'System' | 'Audio & Display' | 'Utilities' | 'Custom';
  lastOutput?: string;
  lastRunAt?: string;
  remoteKey?: string;
}

export interface FileEntry {
  id: string;
  name: string;
  path: string;
  parentPath: string;
  isFolder: boolean;
  sizeBytes?: number;
  modified: string;
  mimeType?: 'image' | 'pdf' | 'audio' | 'archive' | 'doc' | 'video';
  previewUrl?: string;
}

export interface PluginConfig {
  id: string;
  name: string;
  nameBn: string;
  description: string;
  descriptionBn: string;
  category: 'Sync' | 'Control' | 'Media' | 'System';
  enabled: boolean;
}

export interface ToastMessage {
  id: string;
  message: string;
  detail?: string;
  actionLabel?: string;
  onAction?: () => void;
  tone?: 'default' | 'success' | 'warning';
}
