import { useState } from 'react';
import {
  Check,
  Copy,
  Download,
  Laptop,
  Loader2,
  Plug,
  RefreshCw,
  ShieldCheck,
  Smartphone,
  Unplug,
} from 'lucide-react';
import type { Language } from '../../types';
import type { BridgeConfig, BridgeHealth } from '../../services/bridgeClient';
import { isValidBridgeUrl, normalizeBridgeUrl } from '../../services/bridgeClient';
import { PWAInstallButton } from '../PWAInstallButton';

interface ConnectPCViewProps {
  language: Language;
  nativeActive: boolean;
  nativeInfo: { deviceId: string; deviceName: string; tcpPort: number } | null;
  onNativeRefresh: () => void;
  onNativeAddIp: (ip: string) => void;
  bridgeConfig: BridgeConfig;
  bridgeConnected: boolean;
  bridgeHealth: BridgeHealth | null;
  bridgeError: string | null;
  connecting: boolean;
  onConnect: (config: BridgeConfig) => Promise<void>;
  onDisconnect: () => void;
  onSyncDevices: () => Promise<void>;
  onCopyText: (text: string) => void;
}

const RUN_CMD = 'node kdeconnect-bridge.mjs';

export function ConnectPCView({
  language,
  nativeActive,
  nativeInfo,
  onNativeRefresh,
  onNativeAddIp,
  bridgeConfig,
  bridgeConnected,
  bridgeHealth,
  bridgeError,
  connecting,
  onConnect,
  onDisconnect,
  onSyncDevices,
  onCopyText,
}: ConnectPCViewProps) {
  const [url, setUrl] = useState(bridgeConfig.url || 'http://192.168.1.10:1765');
  const [token, setToken] = useState(bridgeConfig.token || '');
  const [customIp, setCustomIp] = useState('');
  const [copied, setCopied] = useState(false);

  const isBn = language === 'bn';
  const isHttpsPage =
    typeof window !== 'undefined' && window.location.protocol === 'https:';
  const targetIsHttp = normalizeBridgeUrl(url).startsWith('http://');
  const showMixedContentHint = isHttpsPage && targetIsHttp;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isValidBridgeUrl(url)) return;
    await onConnect({ url: normalizeBridgeUrl(url), token: token.trim() });
  };

  const handleCopyCmd = () => {
    onCopyText(RUN_CMD);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div className="mx-auto flex w-full max-w-4xl flex-col gap-6">
      {/* Native Direct KDE Connect LAN Card (Active inside Android APK) */}
      {nativeActive && (
        <section className="rounded-[28px] bg-m3-surface p-6">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="flex items-start gap-3.5">
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-m3-primary-container text-m3-on-primary-container">
                <ShieldCheck className="h-6 w-6" />
              </span>
              <div>
                <h2 className="text-base font-semibold text-m3-on-surface">
                  {isBn
                    ? 'নেটিভ KDE Connect প্রোটোকল চালু'
                    : 'Native KDE Connect protocol active'}
                </h2>
                <p className="mt-1 text-sm text-m3-on-surface-variant">
                  {isBn
                    ? `কোনো ব্রিজ স্ক্রিপ্ট ছাড়াই একই Wi-Fi-এ থাকা Fedora/PC-এর KDE Connect-এর সাথে সরাসরি যুক্ত হবে (UDP/TCP পোর্ট ${nativeInfo?.tcpPort ?? 1716})।`
                    : `Directly discovers and pairs with Fedora / Linux / Windows KDE Connect over LAN (UDP/TCP port ${nativeInfo?.tcpPort ?? 1716}) — no bridge script required.`}
                </p>
                {nativeInfo && (
                  <p className="mt-1.5 font-mono text-xs text-m3-on-surface-variant">
                    {nativeInfo.deviceName} · {nativeInfo.deviceId.slice(0, 12)}
                  </p>
                )}
              </div>
            </div>

            <button
              type="button"
              onClick={onNativeRefresh}
              className="inline-flex min-h-[40px] items-center gap-2 rounded-full bg-m3-primary px-5 py-2 text-xs font-medium text-m3-on-primary cursor-pointer whitespace-nowrap"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              <span>{isBn ? 'নেটওয়ার্ক স্ক্যান করুন' : 'Scan Wi-Fi'}</span>
            </button>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!customIp.trim()) return;
              onNativeAddIp(customIp.trim());
              setCustomIp('');
            }}
            className="mt-5 flex flex-col gap-3 border-t border-m3-outline-variant/60 pt-5 sm:flex-row sm:items-center"
          >
            <input
              type="text"
              value={customIp}
              onChange={(e) => setCustomIp(e.target.value)}
              placeholder={
                isBn
                  ? 'Fedora / PC IP লিখুন (যেমন 192.168.1.10)'
                  : 'Add Fedora / PC by IP (e.g. 192.168.1.10)'
              }
              className="flex-1 rounded-full bg-m3-surface-low px-4 py-2.5 font-mono text-xs text-m3-on-surface placeholder:text-m3-on-surface-variant/75 focus:bg-m3-surface-container focus:outline-none"
            />
            <button
              type="submit"
              disabled={!customIp.trim()}
              className="inline-flex min-h-[40px] shrink-0 items-center justify-center rounded-full bg-m3-primary-container px-5 py-2 text-xs font-medium text-m3-on-primary-container disabled:opacity-45 cursor-pointer whitespace-nowrap"
            >
              {isBn ? 'সরাসরি যুক্ত করুন' : 'Add PC by IP'}
            </button>
          </form>

          <p className="mt-3 text-xs text-m3-on-surface-variant">
            {isBn
              ? 'Fedora টিপস: ফায়ারওয়ালে ports 1714-1764 (TCP ও UDP) চালু থাকতে হবে (sudo firewall-cmd --add-service=kdeconnect --permanent && sudo firewall-cmd --reload)।'
              : 'Fedora tip: make sure KDE Connect firewall ports 1714–1764 (TCP/UDP) are open: sudo firewall-cmd --add-service=kdeconnect --permanent && sudo firewall-cmd --reload'}
          </p>
        </section>
      )}

      {/* Install as Phone App Card */}
      {!nativeActive && (
      <section className="flex flex-col gap-4 rounded-[28px] bg-m3-surface p-6 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-4">
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-m3-primary-container text-m3-on-primary-container">
            <Smartphone className="h-6 w-6" />
          </span>
          <div>
            <h2 className="text-base font-semibold text-m3-on-surface">
              {isBn ? 'ফোনে অ্যাপটি ইনস্টল করুন' : 'Install this app on your phone'}
            </h2>
            <p className="mt-1 text-sm text-m3-on-surface-variant">
              {isBn
                ? 'অ্যান্ড্রয়েড বা আইফোনের হোম স্ক্রিনে ইনস্টল করে ফুলস্ক্রিন অ্যাপের মতো ব্যবহার করুন।'
                : 'Add KDE Connect to your Android or iPhone home screen for fullscreen access and offline caching.'}
            </p>
          </div>
        </div>
        <div className="shrink-0">
          <PWAInstallButton language={language} variant="primary" showFallbackHint />
        </div>
      </section>
      )}

      {/* Live PC Bridge Connection Form */}
      <section className="rounded-[28px] bg-m3-surface p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-m3-surface-container text-m3-primary">
              <Laptop className="h-5 w-5" />
            </span>
            <div>
              <h2 className="text-base font-semibold text-m3-on-surface">
                {isBn
                  ? 'পুরোনো পিসির KDE Connect-এর সাথে যুক্ত করুন'
                  : 'Connect to your existing PC KDE Connect'}
              </h2>
              <p className="mt-1 text-sm text-m3-on-surface-variant">
                {bridgeConnected && bridgeHealth
                  ? isBn
                    ? `সংযুক্ত: ${bridgeHealth.hostname} · ${bridgeHealth.cliVersion || 'kdeconnect-cli'}`
                    : `Connected to ${bridgeHealth.hostname} · ${bridgeHealth.cliVersion || 'kdeconnect-cli'}`
                  : isBn
                    ? 'আপনার পিসিতে ছোট ব্রিজ স্ক্রিপ্টটি চালু করে নিচে URL ও টোকেন দিন।'
                    : 'Run the lightweight bridge script on your PC and enter the printed URL and token below.'}
              </p>
            </div>
          </div>

          {bridgeConnected && (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onSyncDevices}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full bg-m3-surface-container px-4 py-1.5 text-xs font-medium text-m3-on-surface hover:bg-m3-surface-high cursor-pointer"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                <span>{isBn ? 'রিফ্রেশ' : 'Sync now'}</span>
              </button>
              <button
                type="button"
                onClick={onDisconnect}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full bg-m3-surface-low px-4 py-1.5 text-xs font-medium text-m3-on-surface-variant hover:bg-m3-surface-container hover:text-m3-on-surface cursor-pointer"
              >
                <Unplug className="h-3.5 w-3.5" />
                <span>{isBn ? 'বিচ্ছিন্ন করুন' : 'Disconnect'}</span>
              </button>
            </div>
          )}
        </div>

        <form onSubmit={handleSubmit} className="mt-6 flex flex-col gap-4 border-t border-m3-outline-variant/60 pt-5">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-[1fr_200px]">
            <label className="flex flex-col gap-1.5 text-sm">
              <span className="font-medium text-m3-on-surface">
                {isBn ? 'PC Bridge URL' : 'PC Bridge URL'}
              </span>
              <input
                type="text"
                required
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                placeholder="http://192.168.1.10:1765"
                className="rounded-2xl bg-m3-surface-low px-4 py-3 font-mono text-xs text-m3-on-surface placeholder:text-m3-on-surface-variant/70 focus:bg-m3-surface-container focus:outline-none"
              />
            </label>

            <label className="flex flex-col gap-1.5 text-sm">
              <span className="font-medium text-m3-on-surface">
                {isBn ? 'পেয়ারিং টোকেন' : 'Pairing token'}
              </span>
              <input
                type="text"
                value={token}
                onChange={(e) => setToken(e.target.value.toUpperCase())}
                placeholder="A1B2C3"
                className="rounded-2xl bg-m3-surface-low px-4 py-3 font-mono text-xs uppercase tracking-wider text-m3-on-surface placeholder:text-m3-on-surface-variant/70 focus:bg-m3-surface-container focus:outline-none"
              />
            </label>
          </div>

          {bridgeError && (
            <p className="rounded-2xl bg-m3-surface-container px-4 py-3 text-xs text-m3-on-surface">
              {bridgeError}
            </p>
          )}

          {showMixedContentHint && (
            <div className="flex items-start gap-2.5 rounded-2xl bg-m3-surface-low px-4 py-3 text-xs text-m3-on-surface-variant">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-m3-primary" />
              <p className="leading-relaxed">
                {isBn
                  ? 'এই অ্যাপটি HTTPS-এ চলছে। মোবাইল ব্রাউজার অনেক সময় HTTPS থেকে সরাসরি লোকাল http:// ঠিকানা ব্লক করে। সরাসরি কানেক্ট করতে আপনার পিসিতে Tailscale/HTTPS ব্যবহার করুন অথবা একই Wi-Fi-এ ব্রিজটি HTTPS প্রক্সির পেছনে চালান।'
                  : 'Because this page is served over HTTPS, mobile browsers may block plain http:// LAN requests (mixed content). For seamless phone-to-PC access, expose port 1765 over HTTPS (e.g., Tailscale Serve or Caddy) or access this UI on localhost.'}
              </p>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <span className="text-xs text-m3-on-surface-variant">
              {bridgeConnected
                ? isBn
                  ? 'লাইভ মোড চালু: পিং, রিং, লক, ক্লিপবোর্ড, URL ও ফাইল সরাসরি পিসিতে যাবে।'
                  : 'Live mode active: Ping, Ring, Lock, Clipboard, URLs, Files, and SMS talk to kdeconnect-cli.'
                : isBn
                  ? 'সংযুক্ত না থাকা পর্যন্ত লোকাল প্রিভিউ মোড চালু থাকবে।'
                  : 'Local preview mode stays active until a PC bridge connects.'}
            </span>

            <button
              type="submit"
              disabled={connecting || !isValidBridgeUrl(url)}
              className="inline-flex min-h-[42px] items-center gap-2 rounded-full bg-m3-primary px-6 py-2.5 text-sm font-medium text-m3-on-primary hover:opacity-92 disabled:opacity-50 cursor-pointer whitespace-nowrap"
            >
              {connecting ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Plug className="h-4 w-4" />
              )}
              <span>{bridgeConnected ? (isBn ? 'পুনরায় যুক্ত করুন' : 'Reconnect') : isBn ? 'পিসিতে যুক্ত করুন' : 'Test & connect'}</span>
            </button>
          </div>
        </form>
      </section>

      {/* 3-Step Old PC Setup Guide */}
      <section className="rounded-[28px] bg-m3-surface p-6">
        <h3 className="text-base font-semibold text-m3-on-surface">
          {isBn ? 'পিসিতে সেটআপ (মাত্র ৩ ধাপ)' : 'Quick setup on your PC (3 steps)'}
        </h3>
        <p className="mt-1 text-sm text-m3-on-surface-variant">
          {isBn
            ? 'এটি Node.js বিল্ট-ইন মডিউল ব্যবহার করে—কোনো অতিরিক্ত প্যাকেজ ইনস্টল করতে হবে না।'
            : 'Uses only built-in Node.js modules—no npm install needed. Works with older KDE Connect versions on Linux, macOS, and Windows.'}
        </p>

        <div className="mt-5 flex flex-col gap-4">
          <div className="flex flex-col gap-3 rounded-2xl bg-m3-surface-low p-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-sm font-medium text-m3-on-surface">
                1. {isBn ? 'ব্রিজ স্ক্রিপ্টটি ডাউনলোড করুন' : 'Download the bridge script'}
              </p>
              <p className="mt-0.5 text-xs text-m3-on-surface-variant">
                {isBn
                  ? 'kdeconnect-bridge.mjs ফাইলটি আপনার পিসির যেকোনো ফোল্ডারে রাখুন।'
                  : 'Save kdeconnect-bridge.mjs to any folder on the PC running KDE Connect.'}
              </p>
            </div>
            <a
              href="/kdeconnect-bridge.mjs"
              download="kdeconnect-bridge.mjs"
              className="inline-flex min-h-[40px] shrink-0 items-center justify-center gap-2 rounded-full bg-m3-primary-container px-4 py-2 text-xs font-medium text-m3-on-primary-container hover:opacity-90 whitespace-nowrap"
            >
              <Download className="h-3.5 w-3.5" />
              <span>kdeconnect-bridge.mjs</span>
            </a>
          </div>

          <div className="flex flex-col gap-3 rounded-2xl bg-m3-surface-low p-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0">
              <p className="text-sm font-medium text-m3-on-surface">
                2. {isBn ? 'পিসির টার্মিনালে চালু করুন' : 'Run it in your PC terminal'}
              </p>
              <p className="mt-1 font-mono text-xs text-m3-on-surface-variant break-all">
                {RUN_CMD}
              </p>
            </div>
            <button
              type="button"
              onClick={handleCopyCmd}
              className="inline-flex min-h-[40px] shrink-0 items-center justify-center gap-2 rounded-full bg-m3-surface-container px-4 py-2 text-xs font-medium text-m3-on-surface hover:bg-m3-surface-high cursor-pointer whitespace-nowrap"
            >
              {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
              <span>{copied ? (isBn ? 'কপি হয়েছে' : 'Copied') : isBn ? 'কপি' : 'Copy'}</span>
            </button>
          </div>

          <div className="rounded-2xl bg-m3-surface-low p-4">
            <p className="text-sm font-medium text-m3-on-surface">
              3. {isBn ? 'দেখানো Phone URL এবং Token উপরে বসান' : 'Paste the printed Phone URL and Token above'}
            </p>
            <p className="mt-0.5 text-xs text-m3-on-surface-variant">
              {isBn
                ? 'সংযুক্ত হওয়ার সাথে সাথে পিসির KDE Connect-এর সব পেয়ার করা ডিভাইস এবং ক্লিপবোর্ড লাইভ সিংক হবে।'
                : 'Once connected, your real KDE Connect devices and clipboard auto-sync stream live into this app.'}
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
