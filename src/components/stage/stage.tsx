import { Hash } from 'lucide-react';
import { changePhone } from '@/components/app/change_phone';
import { VariantSwitch } from '@/components/app/device_switcher';
import { PhoneView } from '@/components/phone/phone_view';
import { Button } from '@/components/ui/button';
import { getDevice, isMatrixPhone } from '@/lib/devices';
import { countBlocks, useAppStore } from '@/store';
import { StageFrame } from './stage_frame';

/** The phone, with the name of the song above it. */
export function Stage({ title }: { title: string }) {
  const phoneModel = useAppStore((state) => state.phoneModel);
  const blockCount = useAppStore((state) => countBlocks(state.items));
  const isZoneVisible = useAppStore((state) => state.settings.isZoneVisible);
  const { updateSettings } = useAppStore.getState();
  const { name, zoneCount, note } = getDevice(phoneModel);

  return (
    <StageFrame
      title={title}
      note={note}
      facts={[
        name.replace(' | 15 Zone', ''),
        `${zoneCount} zones`,
        `${blockCount} ${blockCount === 1 ? 'block' : 'blocks'}`
      ]}
      controls={
        <>
          <VariantSwitch phone={phoneModel} onChange={(id) => changePhone(id)} />
          <Button
            variant="outline"
            size="sm"
            title="Show the name of each light, as on the timeline"
            aria-pressed={isZoneVisible}
            onClick={() => updateSettings({ isZoneVisible: !isZoneVisible })}
          >
            <Hash /> Zone labels
          </Button>
        </>
      }
    >
      {!isMatrixPhone(phoneModel) && <PhoneView key={phoneModel} deviceId={phoneModel} />}
    </StageFrame>
  );
}
