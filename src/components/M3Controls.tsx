import React from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Check, X } from 'lucide-react';
import type { ToastMessage } from '../types';

export const M3_EASE = [0.2, 0, 0, 1] as const;
export const M3_SPRING = { type: 'spring' as const, stiffness: 460, damping: 36, mass: 0.9 };

interface M3SwitchProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label?: string;
  disabled?: boolean;
}

export function M3Switch({ checked, onChange, label, disabled }: M3SwitchProps) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={`relative inline-flex h-8 w-[52px] shrink-0 cursor-pointer items-center rounded-full border-2 p-0.5 transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 disabled:cursor-not-allowed disabled:opacity-50 ${
        checked
          ? 'border-m3-primary bg-m3-primary'
          : 'border-m3-outline bg-m3-surface-high'
      }`}
    >
      <motion.span
        layout
        transition={M3_SPRING}
        className={`flex items-center justify-center rounded-full shadow-sm transition-colors ${
          checked
            ? 'ml-auto h-6 w-6 bg-m3-on-primary text-m3-primary'
            : 'mr-auto h-4 w-4 translate-x-0.5 bg-m3-outline text-transparent'
        }`}
      >
        {checked && <Check className="h-3.5 w-3.5 stroke-[2.8]" />}
      </motion.span>
    </button>
  );
}

interface SegmentedOption<T extends string> {
  value: T;
  label: string;
}

interface M3SegmentedControlProps<T extends string> {
  options: SegmentedOption<T>[];
  value: T;
  onChange: (value: T) => void;
  layoutId: string;
  className?: string;
}

export function M3SegmentedControl<T extends string>({
  options,
  value,
  onChange,
  layoutId,
  className = '',
}: M3SegmentedControlProps<T>) {
  return (
    <div
      className={`inline-flex flex-wrap items-center gap-1 rounded-full bg-m3-surface-container p-1 ${className}`}
      role="tablist"
    >
      {options.map((opt) => {
        const active = opt.value === value;
        return (
          <button
            key={opt.value}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(opt.value)}
            className={`relative rounded-full px-3.5 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
              active
                ? 'text-m3-on-primary-container'
                : 'text-m3-on-surface-variant hover:text-m3-on-surface'
            }`}
          >
            {active && (
              <motion.span
                layoutId={layoutId}
                transition={M3_SPRING}
                className="absolute inset-0 rounded-full bg-m3-primary-container"
              />
            )}
            <span className="relative z-10">{opt.label}</span>
          </button>
        );
      })}
    </div>
  );
}

interface ModalSheetProps {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  maxWidthClass?: string;
}

export function ModalSheet({
  open,
  onClose,
  title,
  subtitle,
  children,
  maxWidthClass = 'max-w-lg',
}: ModalSheetProps) {
  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex items-end justify-center p-0 sm:items-center sm:p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            onClick={onClose}
            className="absolute inset-0 bg-black/45 backdrop-blur-[2px]"
          />
          <motion.div
            role="dialog"
            aria-modal="true"
            initial={{ opacity: 0, y: 28, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.97 }}
            transition={{ duration: 0.22, ease: M3_EASE }}
            className={`relative z-10 w-full ${maxWidthClass} max-h-[88vh] overflow-y-auto rounded-t-[28px] bg-m3-surface p-6 text-m3-on-surface shadow-2xl sm:rounded-[28px]`}
          >
            <div className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-m3-outline-variant sm:hidden" />
            <div className="mb-5 flex items-start justify-between gap-4">
              <div>
                <h2 className="text-lg font-semibold tracking-tight text-m3-on-surface">
                  {title}
                </h2>
                {subtitle && (
                  <p className="mt-1 text-sm text-m3-on-surface-variant">{subtitle}</p>
                )}
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-m3-on-surface-variant hover:bg-m3-surface-container hover:text-m3-on-surface transition-colors cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            {children}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}

interface ToastHostProps {
  toasts: ToastMessage[];
  onDismiss: (id: string) => void;
}

export function ToastHost({ toasts, onDismiss }: ToastHostProps) {
  return (
    <div
      className="pointer-events-none fixed bottom-20 left-4 right-4 z-50 flex flex-col items-end gap-2 lg:bottom-6 lg:left-auto lg:right-6"
      aria-live="polite"
    >
      <AnimatePresence mode="popLayout">
        {toasts.map((toast) => (
          <motion.div
            key={toast.id}
            layout
            initial={{ opacity: 0, y: 16, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.96 }}
            transition={{ duration: 0.2, ease: M3_EASE }}
            className="pointer-events-auto flex w-full max-w-sm items-center justify-between gap-3 rounded-2xl bg-m3-on-surface px-4 py-3 text-m3-surface shadow-lg"
          >
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium leading-snug">{toast.message}</p>
              {toast.detail && (
                <p className="mt-0.5 truncate text-xs opacity-75">{toast.detail}</p>
              )}
            </div>
            <div className="flex shrink-0 items-center gap-1">
              {toast.actionLabel && toast.onAction && (
                <button
                  type="button"
                  onClick={() => {
                    toast.onAction?.();
                    onDismiss(toast.id);
                  }}
                  className="rounded-full px-2.5 py-1 text-xs font-semibold text-m3-primary-container hover:opacity-90 cursor-pointer whitespace-nowrap"
                >
                  {toast.actionLabel}
                </button>
              )}
              <button
                type="button"
                onClick={() => onDismiss(toast.id)}
                aria-label="Dismiss notification"
                className="flex h-7 w-7 items-center justify-center rounded-full opacity-70 hover:opacity-100 cursor-pointer"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}
