import { Picker } from '@/components/ui/picker';
import { Segmented } from '@/components/ui/segmented';
import type { DeviceId } from '@/lib/devices';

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
  { short: '(3)', title: 'Glyph Matrix', variants: [{ value: 'NP3', label: '(3)' }] },
  { short: '(3a)', title: 'And Phone (3a) Pro', variants: [{ value: 'NP3a', label: '(3a)' }] },
  {
    short: '(4a)',
    variants: [
      { value: 'NP4a', label: '6 lights', title: 'The white lights' },
      { value: 'NP4a_7', label: '+ red light', title: 'Also uses the red recording light' }
    ]
  },
  {
    short: '(4a) Pro',
    title: 'Glyph Matrix',
    variants: [{ value: 'NP4a_Pro', label: '(4a) Pro' }]
  },
  { short: '(4b)', variants: [{ value: 'NP4b', label: '(4b)' }] }
];

const variantsOf = (phone: DeviceId) =>
  kPhones.find(({ variants }) => variants.some(({ value }) => value === phone))!.variants;

type Props = { phone: DeviceId; onChange: (phone: DeviceId) => void };

const kOptions = kPhones.map(({ short, title, variants }) => ({
  value: variants[0].value,
  label: short,
  name: `Phone ${short}`,
  title
}));
const kPickerOptions = kOptions.map(({ value, name, title }) => ({
  value,
  label: name,
  detail: title
}));

/** All phones side by side, or a list to open where there is no room for that. */
export function DeviceSwitcher({ phone, onChange }: Props) {
  const { value } = variantsOf(phone)[0];
  return (
    <div className="flex items-center gap-2.5">
      <span className="text-[13px] font-medium max-xl:hidden" aria-hidden>
        Phone
      </span>
      <Segmented
        label="Phone"
        value={value}
        options={kOptions}
        onChange={onChange}
        className="max-lg:flex-1 max-sm:hidden"
      />
      <Picker
        label="Phone"
        value={value}
        options={kPickerOptions}
        onChange={onChange}
        className="flex-1 sm:hidden"
      />
    </div>
  );
}

/** For phones that come in two versions, or that can be used in two ways. */
export function VariantSwitch({ phone, onChange }: Props) {
  const variants = variantsOf(phone);
  if (variants.length < 2) return null;
  return <Segmented label="Version" value={phone} options={variants} onChange={onChange} />;
}
