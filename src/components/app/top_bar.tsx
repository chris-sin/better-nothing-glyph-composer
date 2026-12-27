import { Download } from 'lucide-react';
import type { ReactNode } from 'react';
import { Button } from '@/components/ui/button';
import type { DeviceId } from '@/lib/devices';
import { Brand } from './brand';
import { DeviceSwitcher } from './device_switcher';

type Props = {
  phone: DeviceId;
  onChangePhone: (phone: DeviceId) => void;
  menu: ReactNode;
  canExport: boolean;
  onExport: () => void;
};

export function TopBar({ phone, onChangePhone, menu, canExport, onExport }: Props) {
  return (
    <header className="sticky top-0 z-30 flex shrink-0 flex-wrap items-center justify-between gap-x-4 gap-y-2.5 border-b bg-background px-3 py-2.5 sm:px-6">
      <Brand />
      <div className="max-lg:order-3 max-lg:w-full">
        <DeviceSwitcher phone={phone} onChange={onChangePhone} />
      </div>
      <div className="flex shrink-0 items-center gap-2">
        {menu}
        <Button
          data-tour="export"
          variant="signal"
          size="sm"
          title={canExport ? 'Save as a ringtone' : 'Add a song first'}
          disabled={!canExport}
          onClick={onExport}
        >
          <Download /> Export<span className="max-sm:hidden"> .ogg</span>
        </Button>
      </div>
    </header>
  );
}
