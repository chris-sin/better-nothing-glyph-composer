import { useLocation } from 'wouter';
import { Segmented } from '@/components/ui/segmented';
import { confirm } from '@/lib/confirm';
import { type DeviceId, getDevice, hasSameZones } from '@/lib/devices';
import { showInfo } from '@/lib/notify';
import { countBlocks, switchPhone, useAppStore } from '@/store';

/** Blocks belong to the lights of one phone, so they can't be taken along to another. */
async function canDiscardBlocks(next: DeviceId): Promise<boolean> {
  const { items, phoneModel } = useAppStore.getState();
  const count = countBlocks(items);
  if (count === 0 || hasSameZones(next, phoneModel)) return true;
  return confirm({
    title: `Switch to ${getDevice(next).name}?`,
    description: `Your ${count} ${count === 1 ? 'block was' : 'blocks were'} made for ${getDevice(phoneModel).name} and will be removed. Export the project first to keep them.`,
    action: 'Remove and switch'
  });
}

let hasSeenRowTip = false;

/** Few people would guess that 33 rows can be made fewer. */
function showRowTip(id: DeviceId) {
  if (id !== 'NP2' || hasSeenRowTip) return;
  hasSeenRowTip = true;
  showInfo('Too many rows?', 'Click the arrow beside 4 or 10 to edit that light as one row.', 4000);
}

type Variant = { value: DeviceId; label: string; title?: string };

/** Every phone in the bar, with the versions to choose from once it is picked. */
const kPhones: { short: string; title?: string; variants: Variant[] }[] = [
  {
    short: '(1)',
    variants: [
      { value: 'NP1', label: '5 zones', title: 'The five lights, as in the official app' },
      { value: 'NP1_15', label: '15 zones', title: 'Splits the ring and the bottom bar' }
    ]
  },
  { short: '(2)', variants: [{ value: 'NP2', label: '(2)' }] },
  {
    short: '(2a)',
    title: 'And Phone (2a) Plus',
    variants: [
      { value: 'NP2a', label: '(2a)' },
      { value: 'NP2a_Plus', label: '(2a) Plus' }
    ]
  },
  { short: '(3a)', title: 'And Phone (3a) Pro', variants: [{ value: 'NP3a', label: '(3a)' }] },
  {
    short: '(4a)',
    variants: [
      { value: 'NP4a', label: '6 lights', title: 'The white lights' },
      { value: 'NP4a_7', label: '+ red light', title: 'Also uses the red recording light' }
    ]
  },
  { short: '(4b)', variants: [{ value: 'NP4b', label: '(4b)' }] },
  {
    short: '(3)',
    title: 'Opens the Glyph Matrix editor',
    variants: [{ value: 'NP3', label: '(3)' }]
  }
];

const usePhone = () => {
  const phoneModel = useAppStore((state) => state.phoneModel);
  const { variants } = kPhones.find((phone) =>
    phone.variants.some(({ value }) => value === phoneModel)
  )!;
  return { phoneModel, variants };
};

export function DeviceSwitcher({ onLeave }: { onLeave: () => void }) {
  const { variants } = usePhone();
  const [, setLocation] = useLocation();

  const change = async (id: DeviceId) => {
    if (!(await canDiscardBlocks(id))) return;
    if (id !== 'NP3') {
      switchPhone(id);
      return showRowTip(id);
    }
    onLeave();
    setLocation('/np3');
  };

  return (
    <div className="flex items-center gap-2.5">
      <span className="text-[13px] font-medium max-sm:hidden" aria-hidden>
        Phone
      </span>
      <Segmented
        label="Phone"
        value={variants[0].value}
        options={kPhones.map(({ short, title, variants }) => ({
          value: variants[0].value,
          label: short,
          name: `Phone ${short}`,
          title
        }))}
        onChange={change}
        className="max-lg:flex-1"
      />
    </div>
  );
}

/** For phones that come in two versions, or that can be used in two ways. */
export function VariantSwitch() {
  const { phoneModel, variants } = usePhone();
  if (variants.length < 2) return null;
  return (
    <Segmented
      label="Version"
      value={phoneModel}
      options={variants}
      onChange={async (id: DeviceId) => {
        if (await canDiscardBlocks(id)) switchPhone(id);
      }}
    />
  );
}
