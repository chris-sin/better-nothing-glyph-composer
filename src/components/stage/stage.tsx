import { Hash, PanelTop, PictureInPicture2 } from 'lucide-react';
import { VariantSwitch } from '@/components/app/device_switcher';
import { PhoneView } from '@/components/phone/phone_view';
import { Button } from '@/components/ui/button';
import { getDevice } from '@/lib/devices';
import { cn } from '@/lib/utils';
import { countBlocks, useAppStore } from '@/store';
import { FloatingPhone } from './floating_phone';

/** How the phone is shown: its version, its labels, and whether it floats. */
function ViewControls() {
  const { isZoneVisible, isPhoneFloating } = useAppStore((state) => state.settings);
  const { updateSettings } = useAppStore.getState();
  return (
    <div className={cn('flex flex-wrap items-center gap-2', !isPhoneFloating && 'lg:justify-end')}>
      <VariantSwitch />
      <div className="flex gap-2">
        <Button
          variant="outline"
          size="sm"
          title="Show the name of each light, as on the timeline"
          aria-pressed={isZoneVisible}
          onClick={() => updateSettings({ isZoneVisible: !isZoneVisible })}
        >
          <Hash /> Zone labels
        </Button>
        <Button
          variant="outline"
          size="sm"
          title={
            isPhoneFloating
              ? 'Put the phone back above the timeline'
              : 'Show the phone in a small window, so that the timeline gets all the space'
          }
          onClick={() => updateSettings({ isPhoneFloating: !isPhoneFloating })}
        >
          {isPhoneFloating ? <PanelTop /> : <PictureInPicture2 />}
          {isPhoneFloating ? 'Dock' : 'Float'}
        </Button>
      </div>
    </div>
  );
}

/** The phone, with the name of the song above it. */
export function Stage({ title }: { title: string }) {
  const phoneModel = useAppStore((state) => state.phoneModel);
  const blockCount = useAppStore((state) => countBlocks(state.items));
  const isFloating = useAppStore((state) => state.settings.isPhoneFloating);
  const { updateSettings } = useAppStore.getState();
  const { name, zoneCount, note } = getDevice(phoneModel);
  const facts = [
    name.replace(' | 15 Zone', ''),
    `${zoneCount} zones`,
    `${blockCount} ${blockCount === 1 ? 'block' : 'blocks'}`
  ];
  const phone = phoneModel !== 'NP3' && <PhoneView key={phoneModel} deviceId={phoneModel} />;

  return (
    <>
      <section
        className={cn(
          'relative flex flex-col gap-3 px-4 py-3 sm:px-6',
          isFloating
            ? 'shrink-0'
            : 'min-h-0 flex-1 bg-radial from-white/3 to-transparent to-60% max-lg:h-[52dvh] max-lg:flex-none'
        )}
      >
        {/* Lies over the phone on large screens, so taps must go through the space in between. */}
        <div
          className={cn(
            'pointer-events-none z-10 flex flex-wrap items-center justify-between gap-x-6 gap-y-2 *:pointer-events-auto',
            !isFloating && 'lg:absolute lg:inset-x-6 lg:top-4 lg:items-start'
          )}
        >
          <div className={cn('min-w-0 max-w-full', !isFloating && 'lg:max-w-[30%]')}>
            <p className="truncate text-lg font-semibold tracking-tight" title={title}>
              {title}
            </p>
            <p className="font-mono text-[11px] text-muted-foreground">{facts.join(' · ')}</p>
            {note && <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">{note}</p>}
          </div>
          <div className={cn(!isFloating && 'lg:max-w-[34%]')}>
            <ViewControls />
          </div>
        </div>
        {!isFloating && <div className="min-h-0 flex-1">{phone}</div>}
      </section>
      {isFloating && (
        <FloatingPhone onDock={() => updateSettings({ isPhoneFloating: false })}>
          {phone}
        </FloatingPhone>
      )}
    </>
  );
}
