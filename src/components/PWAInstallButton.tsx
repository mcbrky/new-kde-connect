import { useState } from 'react';
import { Download, Smartphone } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';
import type { Language } from '../types';
import { ModalSheet } from './M3Controls';

interface PWAInstallButtonProps {
  language: Language;
  variant?: 'primary' | 'tonal' | 'compact';
  showFallbackHint?: boolean;
}

export function PWAInstallButton({
  language,
  variant = 'primary',
  showFallbackHint = false,
}: PWAInstallButtonProps) {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [guideOpen, setGuideOpen] = useState(false);

  if (isInstalled) {
    if (!showFallbackHint) return null;
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-m3-primary">
        <Smartphone className="h-3.5 w-3.5" />
        {language === 'bn' ? 'ফোনে ইনস্টল করা আছে' : 'Installed on this device'}
      </span>
    );
  }

  const label =
    language === 'bn' ? 'ফোনে ইনস্টল করুন' : isIOS ? 'Install on iPhone' : 'Install app';

  const baseClass =
    variant === 'compact'
      ? 'inline-flex h-9 items-center gap-1.5 rounded-full bg-m3-primary-container px-3 text-xs font-medium text-m3-on-primary-container hover:opacity-90 transition-opacity cursor-pointer whitespace-nowrap'
      : variant === 'tonal'
        ? 'inline-flex min-h-[42px] items-center gap-2 rounded-full bg-m3-primary-container px-5 py-2.5 text-sm font-medium text-m3-on-primary-container hover:opacity-90 transition-opacity cursor-pointer whitespace-nowrap'
        : 'inline-flex min-h-[42px] items-center gap-2 rounded-full bg-m3-primary px-5 py-2.5 text-sm font-medium text-m3-on-primary hover:opacity-92 transition-opacity cursor-pointer whitespace-nowrap';

  const handleClick = async () => {
    if (isInstallable) {
      await install();
    } else {
      setGuideOpen(true);
    }
  };

  if (!isInstallable && !isIOS && !showFallbackHint) {
    return null;
  }

  return (
    <>
      <button type="button" onClick={handleClick} className={baseClass}>
        <Download className="h-4 w-4 shrink-0" />
        <span>{label}</span>
      </button>

      <ModalSheet
        open={guideOpen}
        onClose={() => setGuideOpen(false)}
        title={language === 'bn' ? 'ফোনে ইনস্টল করার নিয়ম' : 'Install on your phone'}
        subtitle={
          language === 'bn'
            ? 'ব্রাউজার থেকেই হোম স্ক্রিনে অ্যাপটি যুক্ত করুন।'
            : 'Add this app directly to your home screen for a native fullscreen experience.'
        }
      >
        <div className="flex flex-col gap-4 text-sm text-m3-on-surface">
          {isIOS ? (
            <ol className="flex flex-col gap-3 rounded-2xl bg-m3-surface-low p-4">
              <li>
                1. {language === 'bn' ? 'Safari-এর নিচের ' : 'Tap the '}
                <strong>{language === 'bn' ? 'Share' : 'Share'}</strong>
                {language === 'bn' ? ' বাটনে ট্যাপ করুন।' : ' button in the Safari toolbar.'}
              </li>
              <li>
                2. {language === 'bn' ? 'নিচে স্ক্রল করে ' : 'Scroll down and choose '}
                <strong>
                  {language === 'bn' ? 'Add to Home Screen' : 'Add to Home Screen'}
                </strong>
                .
              </li>
              <li>
                3. {language === 'bn' ? 'উপরের ডানদিকে ' : 'Tap '}
                <strong>{language === 'bn' ? 'Add' : 'Add'}</strong>
                {language === 'bn' ? ' চাপুন।' : ' in the top corner.'}
              </li>
            </ol>
          ) : (
            <ol className="flex flex-col gap-3 rounded-2xl bg-m3-surface-low p-4">
              <li>
                1.{' '}
                {language === 'bn'
                  ? 'Android Chrome-এ এই লিংকটি খুলুন।'
                  : 'Open this app URL in Chrome, Edge, or Brave on your phone.'}
              </li>
              <li>
                2.{' '}
                {language === 'bn'
                  ? 'ব্রাউজারের মেনু (⋮) থেকে '
                  : 'Tap the browser menu (⋮) and select '}
                <strong>
                  {language === 'bn' ? 'Install app / Add to Home screen' : 'Install app'}
                </strong>
                .
              </li>
              <li>
                3.{' '}
                {language === 'bn'
                  ? 'ইনস্টল হলে হোম স্ক্রিন থেকে সরাসরি চালু করুন।'
                  : 'Launch it fullscreen directly from your home screen.'}
              </li>
            </ol>
          )}
          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => setGuideOpen(false)}
              className="rounded-full bg-m3-primary px-6 py-2.5 text-sm font-medium text-m3-on-primary cursor-pointer"
            >
              {language === 'bn' ? 'বুঝেছি' : 'Got it'}
            </button>
          </div>
        </div>
      </ModalSheet>
    </>
  );
}
