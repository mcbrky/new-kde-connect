import type { Device } from '../types';

export interface BridgeConfig {
  url: string;
  token: string;
}

export interface BridgeHealth {
  ok: boolean;
  hostname: string;
  platform: string;
  cliFound: boolean;
  cliVersion: string | null;
  requiresToken: boolean;
  authenticated: boolean;
}

export function normalizeBridgeUrl(input: string): string {
  const trimmed = input.trim().replace(/\/+$/, '');
  if (!trimmed) return '';
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return `http://${trimmed}`;
}

export function isValidBridgeUrl(input: string): boolean {
  try {
    const parsed = new URL(normalizeBridgeUrl(input));
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

async function bridgeFetch<T>(
  config: BridgeConfig,
  path: string,
  options: RequestInit = {},
  timeoutMs = 7000
): Promise<T> {
  const base = normalizeBridgeUrl(config.url);
  if (!base || !isValidBridgeUrl(base)) {
    throw new Error('Invalid PC Bridge URL');
  }

  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), timeoutMs);
  try {
    const headers = new Headers(options.headers);
    if (config.token.trim()) {
      headers.set('X-Bridge-Token', config.token.trim());
    }
    const res = await fetch(`${base}${path}`, {
      ...options,
      headers,
      signal: controller.signal,
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(
        (data as { error?: string }).error || `Bridge responded with HTTP ${res.status}`
      );
    }
    return data as T;
  } finally {
    window.clearTimeout(timer);
  }
}

export async function checkBridgeHealth(config: BridgeConfig): Promise<BridgeHealth> {
  return bridgeFetch<BridgeHealth>(config, '/api/health', { method: 'GET' }, 5000);
}

export async function fetchBridgeDevices(
  config: BridgeConfig
): Promise<{ ok: boolean; devices: Device[]; hostname: string }> {
  return bridgeFetch(config, '/api/devices', { method: 'GET' });
}

export async function refreshBridgeDevices(
  config: BridgeConfig
): Promise<{ ok: boolean; devices: Device[] }> {
  return bridgeFetch(config, '/api/refresh', { method: 'POST' }, 10000);
}

export async function bridgePing(
  config: BridgeConfig,
  deviceId: string,
  message = 'Ping from KDE Connect'
): Promise<void> {
  await bridgeFetch(config, `/api/devices/${encodeURIComponent(deviceId)}/ping`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ message }),
  });
}

export async function bridgeRing(config: BridgeConfig, deviceId: string): Promise<void> {
  await bridgeFetch(config, `/api/devices/${encodeURIComponent(deviceId)}/ring`, {
    method: 'POST',
  });
}

export async function bridgeLock(config: BridgeConfig, deviceId: string): Promise<void> {
  await bridgeFetch(config, `/api/devices/${encodeURIComponent(deviceId)}/lock`, {
    method: 'POST',
  });
}

export async function bridgePair(config: BridgeConfig, deviceId: string): Promise<void> {
  await bridgeFetch(config, `/api/devices/${encodeURIComponent(deviceId)}/pair`, {
    method: 'POST',
  });
}

export async function bridgeUnpair(config: BridgeConfig, deviceId: string): Promise<void> {
  await bridgeFetch(config, `/api/devices/${encodeURIComponent(deviceId)}/unpair`, {
    method: 'POST',
  });
}

export async function bridgePushClipboard(
  config: BridgeConfig,
  deviceId: string,
  text: string
): Promise<void> {
  await bridgeFetch(config, `/api/devices/${encodeURIComponent(deviceId)}/clipboard`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ text }),
  });
}

export async function bridgePullClipboard(
  config: BridgeConfig
): Promise<{ ok: boolean; content: string; hostname: string }> {
  return bridgeFetch(config, '/api/clipboard', { method: 'GET' });
}

export async function bridgeShareUrl(
  config: BridgeConfig,
  deviceId: string,
  url: string
): Promise<void> {
  await bridgeFetch(config, `/api/devices/${encodeURIComponent(deviceId)}/share-url`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ url }),
  });
}

export async function bridgeShareFile(
  config: BridgeConfig,
  deviceId: string,
  file: File
): Promise<void> {
  await bridgeFetch(
    config,
    `/api/devices/${encodeURIComponent(deviceId)}/share-file`,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/octet-stream',
        'X-File-Name': encodeURIComponent(file.name),
      },
      body: file,
    },
    30000
  );
}

export async function bridgeSendSms(
  config: BridgeConfig,
  deviceId: string,
  destination: string,
  message: string
): Promise<void> {
  await bridgeFetch(config, `/api/devices/${encodeURIComponent(deviceId)}/sms`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ destination, message }),
  });
}

export function subscribeBridgeEvents(
  config: BridgeConfig,
  handlers: {
    onClipboard?: (payload: { content: string; source: string }) => void;
    onDevices?: (payload: { devices: Device[] }) => void;
    onError?: () => void;
  }
): () => void {
  const base = normalizeBridgeUrl(config.url);
  if (!base || !isValidBridgeUrl(base)) return () => undefined;

  const url = `${base}/api/events?token=${encodeURIComponent(config.token.trim())}`;
  const es = new EventSource(url);

  es.addEventListener('clipboard', (e) => {
    try {
      const payload = JSON.parse((e as MessageEvent).data);
      handlers.onClipboard?.(payload);
    } catch {
      // ignore malformed events
    }
  });

  es.addEventListener('devices', (e) => {
    try {
      const payload = JSON.parse((e as MessageEvent).data);
      handlers.onDevices?.(payload);
    } catch {
      // ignore malformed events
    }
  });

  es.onerror = () => {
    handlers.onError?.();
  };

  return () => es.close();
}
