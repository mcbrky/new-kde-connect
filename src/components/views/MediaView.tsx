import {
  Bluetooth,
  Headphones,
  Mic,
  MicOff,
  Pause,
  Play,
  Repeat,
  Repeat1,
  Shuffle,
  SkipBack,
  SkipForward,
  Speaker,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type { MediaTrack, VolumeSink } from '../../types';
import type { Translations } from '../../i18n';
import { formatDuration } from '../../data/initialState';
import { M3SegmentedControl } from '../M3Controls';

interface MediaViewProps {
  tracks: MediaTrack[];
  activeTrackId: string;
  onSelectTrack: (id: string) => void;
  onTogglePlay: () => void;
  onPrevTrack: () => void;
  onNextTrack: () => void;
  onSeek: (sec: number) => void;
  onToggleShuffle: () => void;
  onCycleRepeat: () => void;
  onTrackVolume: (vol: number) => void;
  sinks: VolumeSink[];
  onSinkVolume: (id: string, volume: number) => void;
  onToggleSinkMute: (id: string) => void;
  onSetDefaultSink: (id: string) => void;
  t: Translations;
}

export function MediaView({
  tracks,
  activeTrackId,
  onSelectTrack,
  onTogglePlay,
  onPrevTrack,
  onNextTrack,
  onSeek,
  onToggleShuffle,
  onCycleRepeat,
  onTrackVolume,
  sinks,
  onSinkVolume,
  onToggleSinkMute,
  onSetDefaultSink,
  t,
}: MediaViewProps) {
  const track = tracks.find((tr) => tr.id === activeTrackId) ?? tracks[0];

  const sinkIcon = (kind: VolumeSink['kind'], muted: boolean) => {
    if (kind === 'mic') return muted ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />;
    if (muted) return <VolumeX className="h-4 w-4" />;
    if (kind === 'headphones') return <Headphones className="h-4 w-4" />;
    if (kind === 'bluetooth') return <Bluetooth className="h-4 w-4" />;
    return <Speaker className="h-4 w-4" />;
  };

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-6">
      {/* Player Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <span className="text-sm font-medium text-m3-on-surface-variant">{t.media.players}</span>
        <M3SegmentedControl
          layoutId="mediaPlayer"
          value={track.id}
          onChange={onSelectTrack}
          options={tracks.map((tr) => ({ value: tr.id, label: tr.player }))}
        />
      </div>

      {/* Main MPRIS Player Card */}
      <section className="grid grid-cols-1 gap-6 rounded-[28px] bg-m3-surface p-6 md:grid-cols-[220px_1fr] md:items-center md:p-7">
        <div className="mx-auto aspect-square w-full max-w-[220px] overflow-hidden rounded-[24px] bg-m3-surface-container shadow-sm">
          <img
            src={track.coverUrl}
            alt={`${track.title} album art`}
            referrerPolicy="no-referrer"
            className={`h-full w-full object-cover transition-transform duration-500 ${
              track.playing ? 'scale-[1.03]' : 'scale-100'
            }`}
          />
        </div>

        <div className="flex flex-col gap-5">
          <div>
            <p className="text-xs text-m3-on-surface-variant">{track.player}</p>
            <h2 className="mt-1 text-2xl font-semibold tracking-tight text-m3-on-surface">
              {track.title}
            </h2>
            <p className="mt-1 text-sm text-m3-on-surface-variant">
              {track.artist} · {track.album}
            </p>
          </div>

          {/* Seek Bar */}
          <div>
            <input
              type="range"
              min={0}
              max={track.durationSec}
              value={track.positionSec}
              onChange={(e) => onSeek(Number(e.target.value))}
              aria-label="Seek playback position"
              className="m3-slider w-full"
            />
            <div className="mt-1.5 flex justify-between text-xs text-m3-on-surface-variant tabular">
              <span>{formatDuration(track.positionSec)}</span>
              <span>{formatDuration(track.durationSec)}</span>
            </div>
          </div>

          {/* Playback Buttons */}
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onToggleShuffle}
                aria-label="Toggle shuffle"
                className={`flex h-10 w-10 items-center justify-center rounded-full transition-colors cursor-pointer ${
                  track.shuffle
                    ? 'bg-m3-primary-container text-m3-on-primary-container'
                    : 'text-m3-on-surface-variant hover:bg-m3-surface-container'
                }`}
              >
                <Shuffle className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={onPrevTrack}
                aria-label="Previous track"
                className="flex h-11 w-11 items-center justify-center rounded-full bg-m3-surface-container text-m3-on-surface hover:bg-m3-surface-high cursor-pointer"
              >
                <SkipBack className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={onTogglePlay}
                aria-label={track.playing ? 'Pause' : 'Play'}
                className="flex h-14 w-14 items-center justify-center rounded-full bg-m3-primary text-m3-on-primary shadow-sm hover:opacity-92 transition-opacity cursor-pointer"
              >
                {track.playing ? (
                  <Pause className="h-6 w-6" />
                ) : (
                  <Play className="h-6 w-6 translate-x-[1px]" />
                )}
              </button>
              <button
                type="button"
                onClick={onNextTrack}
                aria-label="Next track"
                className="flex h-11 w-11 items-center justify-center rounded-full bg-m3-surface-container text-m3-on-surface hover:bg-m3-surface-high cursor-pointer"
              >
                <SkipForward className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={onCycleRepeat}
                aria-label="Cycle repeat mode"
                className={`flex h-10 w-10 items-center justify-center rounded-full transition-colors cursor-pointer ${
                  track.repeat !== 'off'
                    ? 'bg-m3-primary-container text-m3-on-primary-container'
                    : 'text-m3-on-surface-variant hover:bg-m3-surface-container'
                }`}
              >
                {track.repeat === 'one' ? (
                  <Repeat1 className="h-4 w-4" />
                ) : (
                  <Repeat className="h-4 w-4" />
                )}
              </button>
            </div>

            <div className="flex w-full items-center gap-2.5 sm:w-44">
              <Volume2 className="h-4 w-4 shrink-0 text-m3-on-surface-variant" />
              <input
                type="range"
                min={0}
                max={100}
                value={track.volume}
                onChange={(e) => onTrackVolume(Number(e.target.value))}
                aria-label="Player volume"
                className="m3-slider flex-1"
              />
              <span className="w-8 text-right text-xs text-m3-on-surface-variant tabular">
                {track.volume}%
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* System Audio Sinks */}
      <section className="rounded-[28px] bg-m3-surface p-6">
        <h3 className="mb-4 text-base font-semibold text-m3-on-surface">
          {t.media.systemAudio}
        </h3>
        <div className="flex flex-col divide-y divide-m3-outline-variant/60">
          {sinks.map((sink) => (
            <div key={sink.id} className="flex flex-col gap-3 py-4 first:pt-1 last:pb-1 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex min-w-0 items-center gap-3.5 sm:w-64">
                <button
                  type="button"
                  onClick={() => onToggleSinkMute(sink.id)}
                  aria-label={sink.muted ? t.media.unmute : t.media.mute}
                  className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl transition-colors cursor-pointer ${
                    sink.muted
                      ? 'bg-m3-surface-high text-m3-on-surface-variant'
                      : 'bg-m3-primary-container text-m3-on-primary-container'
                  }`}
                >
                  {sinkIcon(sink.kind, sink.muted)}
                </button>
                <div className="min-w-0 flex-1">
                  <button
                    type="button"
                    onClick={() => sink.kind !== 'mic' && onSetDefaultSink(sink.id)}
                    className="truncate text-left text-sm font-medium text-m3-on-surface hover:underline cursor-pointer disabled:no-underline"
                    disabled={sink.kind === 'mic'}
                  >
                    {sink.name}
                  </button>
                  <p className="truncate text-xs text-m3-on-surface-variant">
                    {sink.description}
                    {sink.isDefault && sink.kind !== 'mic' ? ` · ${t.media.defaultOutput}` : ''}
                  </p>
                </div>
              </div>

              <div className="flex flex-1 items-center gap-3 sm:max-w-sm">
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={sink.muted ? 0 : sink.volume}
                  onChange={(e) => onSinkVolume(sink.id, Number(e.target.value))}
                  aria-label={`${sink.name} volume`}
                  className="m3-slider flex-1"
                />
                <span className="w-10 text-right text-xs font-medium text-m3-on-surface-variant tabular">
                  {sink.muted ? '0%' : `${sink.volume}%`}
                </span>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
