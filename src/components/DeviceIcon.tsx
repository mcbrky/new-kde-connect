import { Gamepad2, Laptop, Smartphone, Tablet } from 'lucide-react';
import type { DeviceType } from '../types';

export function DeviceIcon({
  type,
  className = 'h-5 w-5',
}: {
  type: DeviceType;
  className?: string;
}) {
  switch (type) {
    case 'phone':
      return <Smartphone className={className} />;
    case 'tablet':
      return <Tablet className={className} />;
    case 'laptop':
      return <Laptop className={className} />;
    case 'handheld':
      return <Gamepad2 className={className} />;
  }
}
