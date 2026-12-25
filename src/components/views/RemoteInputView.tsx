import { useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ChevronLeft,
  ChevronRight,
  Keyboard,
  Maximize2,
  MonitorOff,
  MousePointer2,
  Presentation,
  Send,
} from 'lucide-react';
import type { Device } from '../../types';
import type { Translations } from '../../i18n';
import { M3_EASE, M3SegmentedControl, M3Switch } from '../M3Controls';

interface RemoteInputViewProps {
  activeDevice: Device;
  onEmitEvent: (label: string) => void;
  onMousepadAction?: (payload: {
    dx?: number;
    dy?: number;
    singleclick?: boolean;
    rightclick?: boolean;
    middleclick?: boolean;
    scroll?: boolean;
    key?: string;
    shortcut?: string;
  }) => void;
  onPresenterAction?: (payload: { dx?: number; dy?: number; stop?: boolean }) => void;
  t: Translations;
}

type RemoteTab = 'touchpad' | 'keyboard' | 'presenter';

const SHORTCUTS = [
  'Esc',
  'Tab',
  'Enter',
  'Backspace',
  'Space',
  'Ctrl+C',
  'Ctrl+V',
  'Ctrl+Z',
  'Alt+Tab',
  'Super',
  'Ctrl+Shift+Esc',
  'Mute',
];

export function RemoteInputView({
  activeDevice,
  onEmitEvent,
  onMousepadAction,
  onPresenterAction,
  t,
}: RemoteInputViewProps) {
  const [tab, setTab] = useState<RemoteTab>('touchpad');
  const [sensitivity, setSensitivity] = useState(65);
  const [tapToClick, setTapToClick] = useState(true);
  const [cursor, setCursor] = useState<{ x: number; y: number } | null>(null);
  const [ripple, setRipple] = useState<{ id: number; x: number; y: number } | null>(null);
  const [textDraft, setTextDraft] = useState('');
  const [slide, setSlide] = useState(1);
  const [blanked, setBlanked] = useState(false);
  const [presenting, setPresenting] = useState(false);
  const [laser, setLaser] = useState<{ x: number; y: number } | null>(null);
  const padRef = useRef<HTMLDivElement>(null);
  const lastPtrRef = useRef<{ x: number; y: number } | null>(null);
  const lastLaserRef = useRef<{ x: number; y: number } | null>(null);

  const handlePadMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = Math.max(0, Math.min(rect.width, e.clientX - rect.left));
    const y = Math.max(0, Math.min(rect.height, e.clientY - rect.top));
    setCursor({ x, y });
    if (lastPtrRef.current) {
      const mult = sensitivity / 45;
      const dx = (x - lastPtrRef.current.x) * mult;
      const dy = (y - lastPtrRef.current.y) * mult;
      if (Math.abs(dx) > 0.3 || Math.abs(dy) > 0.3) {
        onMousepadAction?.({ dx, dy });
      }
    }
    lastPtrRef.current = { x, y };
  };

  const handlePadClick = (e: React.PointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    lastPtrRef.current = { x, y };
    if (!tapToClick) return;
    setRipple({ id: Date.now(), x, y });
    onMousepadAction?.({ singleclick: true });
    onEmitEvent(`${t.remote.leftClick} click → ${activeDevice.name}`);
  };

  const handleSendText = (e: React.FormEvent) => {
    e.preventDefault();
    if (!textDraft.trim()) return;
    onMousepadAction?.({ key: textDraft });
    onEmitEvent(`Typed "${textDraft.trim().slice(0, 32)}" → ${activeDevice.name}`);
    setTextDraft('');
  };

  const handleLaserMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.buttons !== 1 && e.pointerType === 'mouse') return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = Math.max(0, Math.min(rect.width, e.clientX - rect.left));
    const y = Math.max(0, Math.min(rect.height, e.clientY - rect.top));
    setLaser({ x, y });
    if (lastLaserRef.current && rect.width > 0 && rect.height > 0) {
      onPresenterAction?.({
        dx: (x - lastLaserRef.current.x) / rect.width,
        dy: (y - lastLaserRef.current.y) / rect.height,
      });
    }
    lastLaserRef.current = { x, y };
  };

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <M3SegmentedControl<RemoteTab>
          layoutId="remoteTab"
          value={tab}
          onChange={setTab}
          options={[
            { value: 'touchpad', label: t.remote.tabTouchpad },
            { value: 'keyboard', label: t.remote.tabKeyboard },
            { value: 'presenter', label: t.remote.tabPresenter },
          ]}
        />
        <span className="text-xs text-m3-on-surface-variant">
          {activeDevice.name} · {activeDevice.reachable ? t.common.connected : t.common.offline}
        </span>
      </div>

      <AnimatePresence mode="wait">
        {tab === 'touchpad' && (
          <motion.section
            key="touchpad"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.18, ease: M3_EASE }}
            className="flex flex-col gap-5 rounded-[28px] bg-m3-surface p-6"
          >
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-[1fr_56px]">
              {/* Interactive Trackpad Surface */}
              <div
                ref={padRef}
                onPointerMove={handlePadMove}
                onPointerLeave={() => {
                  setCursor(null);
                  lastPtrRef.current = null;
                }}
                onPointerUp={() => {
                  lastPtrRef.current = null;
                }}
                onPointerDown={handlePadClick}
                className="relative flex h-[300px] sm:h-[360px] select-none touch-none items-center justify-center overflow-hidden rounded-[24px] bg-m3-surface-container cursor-crosshair"
              >
                <div className="pointer-events-none flex flex-col items-center gap-2 text-center text-m3-on-surface-variant/75 px-4">
                  <MousePointer2 className="h-6 w-6" />
                  <p className="text-xs">{t.remote.touchpadHint}</p>
                </div>

                {cursor && (
                  <span
                    className="pointer-events-none absolute h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-m3-primary bg-m3-primary/20"
                    style={{ left: cursor.x, top: cursor.y }}
                  />
                )}

                <AnimatePresence>
                  {ripple && (
                    <motion.span
                      key={ripple.id}
                      initial={{ scale: 0.2, opacity: 0.6 }}
                      animate={{ scale: 2.6, opacity: 0 }}
                      exit={{ opacity: 0 }}
                      transition={{ duration: 0.42, ease: 'easeOut' }}
                      className="pointer-events-none absolute h-12 w-12 -translate-x-1/2 -translate-y-1/2 rounded-full bg-m3-primary/35"
                      style={{ left: ripple.x, top: ripple.y }}
                    />
                  )}
                </AnimatePresence>
              </div>

              {/* Vertical Scroll Strip */}
              <div
                onWheel={(e) => {
                  const dir = e.deltaY > 0 ? 'down' : 'up';
                  onMousepadAction?.({ scroll: true, dy: e.deltaY > 0 ? -40 : 40 });
                  onEmitEvent(`Scroll ${dir} → ${activeDevice.name}`);
                }}
                onClick={() => {
                  onMousepadAction?.({ scroll: true, dy: -40 });
                  onEmitEvent(`Scroll step → ${activeDevice.name}`);
                }}
                className="flex h-12 sm:h-auto select-none flex-row sm:flex-col items-center justify-center gap-2 rounded-[20px] bg-m3-surface-container text-[11px] font-medium text-m3-on-surface-variant hover:bg-m3-surface-high transition-colors cursor-ns-resize"
              >
                <span className="sm:[writing-mode:vertical-rl] sm:rotate-180">
                  {t.remote.scrollStrip}
                </span>
              </div>
            </div>

            {/* Mouse Buttons */}
            <div className="grid grid-cols-3 gap-2.5">
              {[
                { label: t.remote.leftClick, payload: { singleclick: true } },
                { label: t.remote.middleClick, payload: { middleclick: true } },
                { label: t.remote.rightClick, payload: { rightclick: true } },
              ].map((btn) => (
                <button
                  key={btn.label}
                  type="button"
                  onClick={() => {
                    onMousepadAction?.(btn.payload);
                    onEmitEvent(`${btn.label} click → ${activeDevice.name}`);
                  }}
                  className="min-h-[48px] rounded-2xl bg-m3-surface-low text-sm font-medium text-m3-on-surface hover:bg-m3-surface-container active:scale-[0.98] transition-all cursor-pointer"
                >
                  {btn.label}
                </button>
              ))}
            </div>

            {/* Sensitivity & Tap-to-Click */}
            <div className="grid grid-cols-1 gap-5 border-t border-m3-outline-variant/60 pt-5 sm:grid-cols-2">
              <div className="flex flex-col gap-2">
                <div className="flex items-center justify-between text-sm">
                  <span className="font-medium text-m3-on-surface">{t.remote.sensitivity}</span>
                  <span className="text-xs text-m3-on-surface-variant tabular">{sensitivity}%</span>
                </div>
                <input
                  type="range"
                  min={15}
                  max={100}
                  value={sensitivity}
                  onChange={(e) => setSensitivity(Number(e.target.value))}
                  className="m3-slider w-full"
                />
              </div>

              <div className="flex items-center justify-between gap-4">
                <span className="text-sm font-medium text-m3-on-surface">{t.remote.tapToClick}</span>
                <M3Switch
                  checked={tapToClick}
                  onChange={setTapToClick}
                  label={t.remote.tapToClick}
                />
              </div>
            </div>
          </motion.section>
        )}

        {tab === 'keyboard' && (
          <motion.section
            key="keyboard"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.18, ease: M3_EASE }}
            className="flex flex-col gap-6 rounded-[28px] bg-m3-surface p-6"
          >
            <form onSubmit={handleSendText} className="flex flex-col gap-3">
              <div className="flex items-center gap-2 text-sm font-medium text-m3-on-surface">
                <Keyboard className="h-4 w-4 text-m3-primary" />
                <span>{t.remote.tabKeyboard}</span>
              </div>
              <textarea
                value={textDraft}
                onChange={(e) => setTextDraft(e.target.value)}
                rows={4}
                placeholder={t.remote.keyboardPlaceholder}
                className="w-full resize-none rounded-2xl bg-m3-surface-low px-4 py-3 text-sm text-m3-on-surface placeholder:text-m3-on-surface-variant/75 focus:bg-m3-surface-container focus:outline-none"
              />
              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={!textDraft.trim()}
                  className="inline-flex min-h-[42px] items-center gap-2 rounded-full bg-m3-primary px-6 py-2.5 text-sm font-medium text-m3-on-primary hover:opacity-92 disabled:opacity-45 cursor-pointer"
                >
                  <Send className="h-4 w-4" />
                  <span>{t.remote.sendText}</span>
                </button>
              </div>
            </form>

            <div className="border-t border-m3-outline-variant/60 pt-5">
              <h3 className="mb-3 text-sm font-medium text-m3-on-surface">
                {t.remote.specialKeys}
              </h3>
              <div className="grid grid-cols-3 gap-2 sm:grid-cols-4 md:grid-cols-6">
                {SHORTCUTS.map((key) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => {
                      onMousepadAction?.({ shortcut: key });
                      onEmitEvent(`Sent key [${key}] → ${activeDevice.name}`);
                    }}
                    className="min-h-[44px] rounded-2xl bg-m3-surface-low px-3 py-2 font-mono text-xs font-medium text-m3-on-surface hover:bg-m3-surface-container active:scale-[0.97] transition-all cursor-pointer whitespace-nowrap"
                  >
                    {key}
                  </button>
                ))}
              </div>
            </div>
          </motion.section>
        )}

        {tab === 'presenter' && (
          <motion.section
            key="presenter"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.18, ease: M3_EASE }}
            className="flex flex-col gap-5 rounded-[28px] bg-m3-surface p-6"
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <Presentation className="h-5 w-5 text-m3-primary" />
                <span className="text-base font-semibold text-m3-on-surface tabular">
                  {t.remote.presenterSlide} · {slide}
                </span>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setPresenting((p) => !p);
                    onMousepadAction?.({ shortcut: presenting ? 'Esc' : 'F5' });
                    onEmitEvent(
                      `${presenting ? 'Stopped' : 'Started'} slideshow → ${activeDevice.name}`
                    );
                  }}
                  className={`inline-flex min-h-[40px] items-center gap-2 rounded-full px-4 py-2 text-xs font-medium cursor-pointer ${
                    presenting
                      ? 'bg-m3-primary text-m3-on-primary'
                      : 'bg-m3-surface-container text-m3-on-surface'
                  }`}
                >
                  <Maximize2 className="h-3.5 w-3.5" />
                  <span>{t.remote.startShow}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setBlanked((b) => !b);
                    onMousepadAction?.({ key: 'b' });
                    onEmitEvent(`Toggled blank screen → ${activeDevice.name}`);
                  }}
                  className={`inline-flex min-h-[40px] items-center gap-2 rounded-full px-4 py-2 text-xs font-medium cursor-pointer ${
                    blanked
                      ? 'bg-m3-on-surface text-m3-surface'
                      : 'bg-m3-surface-container text-m3-on-surface'
                  }`}
                >
                  <MonitorOff className="h-3.5 w-3.5" />
                  <span>{t.remote.blackScreen}</span>
                </button>
              </div>
            </div>

            {/* Laser Pointer Pad */}
            <div
              onPointerMove={handleLaserMove}
              onPointerDown={handleLaserMove}
              onPointerUp={() => {
                setLaser(null);
                lastLaserRef.current = null;
                onPresenterAction?.({ stop: true });
              }}
              onPointerLeave={() => {
                setLaser(null);
                lastLaserRef.current = null;
                onPresenterAction?.({ stop: true });
              }}
              className="relative flex h-[220px] select-none touch-none items-center justify-center overflow-hidden rounded-[24px] bg-m3-surface-container cursor-crosshair"
            >
              <p className="pointer-events-none text-xs text-m3-on-surface-variant px-4 text-center">
                {t.remote.laserPadHint}
              </p>
              {laser && (
                <span
                  className="pointer-events-none absolute h-5 w-5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-red-500/90 shadow-[0_0_24px_8px_rgba(239,68,68,0.45)]"
                  style={{ left: laser.x, top: laser.y }}
                />
              )}
            </div>

            {/* Big Slide Controls */}
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => {
                  setSlide((s) => Math.max(1, s - 1));
                  onMousepadAction?.({ shortcut: 'Left' });
                  onEmitEvent(`Previous slide → ${activeDevice.name}`);
                }}
                className="flex min-h-[76px] items-center justify-center gap-2 rounded-3xl bg-m3-surface-low text-base font-medium text-m3-on-surface hover:bg-m3-surface-container active:scale-[0.98] transition-all cursor-pointer"
              >
                <ChevronLeft className="h-5 w-5" />
                <span>{t.remote.prevSlide}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setSlide((s) => s + 1);
                  onMousepadAction?.({ shortcut: 'Right' });
                  onEmitEvent(`Next slide → ${activeDevice.name}`);
                }}
                className="flex min-h-[76px] items-center justify-center gap-2 rounded-3xl bg-m3-primary-container text-base font-semibold text-m3-on-primary-container hover:opacity-92 active:scale-[0.98] transition-all cursor-pointer"
              >
                <span>{t.remote.nextSlide}</span>
                <ChevronRight className="h-5 w-5" />
              </button>
            </div>
          </motion.section>
        )}
      </AnimatePresence>
    </div>
  );
}
