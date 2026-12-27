import {
  TrianglesCenterlineDashedHorizontal,
  TrianglesCenterlineDashedVertical
} from 'lucide-react';
import type { ReactNode } from 'react';
import { CommandBar } from '@/components/transport/command_bar';
import LabeledSlider from '@/components/ui/labeled-slider';
import { Segmented } from '@/components/ui/segmented';
import type { DrawTools } from '../../hooks/use_draw_tools';
import { TOOLS } from './tools';

const SIZES = ['1', '2', '3', '5'] as const;

const Group = ({ label, children }: { label: string; children: ReactNode }) => (
  <div role="group" aria-label={label} className="flex flex-col gap-1.5">
    <span className="text-[11px] text-muted-foreground" aria-hidden>
      {label}
    </span>
    {children}
  </div>
);

/** What you draw with. */
export function BrushBar({ tools: { brush, updateBrush } }: { tools: DrawTools }) {
  const { tool, size, level, mirrorsColumns, mirrorsRows } = brush;
  const hasLevel = tool !== 'eraser' && tool !== 'move';
  const hasSize = tool !== 'fill' && tool !== 'move';

  return (
    <div className="flex shrink-0 flex-wrap items-start gap-x-6 gap-y-3 px-3 sm:px-6">
      <Group label="Tool">
        <CommandBar
          groups={[
            TOOLS.map(({ tool: value, label, Icon, key, hint }) => ({
              ...{ label, Icon, shortcut: key, detail: hint },
              isEnabled: true,
              isOn: tool === value,
              onClick: () => updateBrush({ tool: value })
            }))
          ]}
        />
      </Group>
      <Group label="Mirror">
        <CommandBar
          groups={[
            [
              {
                label: 'Mirror left and right',
                Icon: TrianglesCenterlineDashedVertical,
                shortcut: 'M',
                isEnabled: tool !== 'move',
                isOn: mirrorsColumns,
                onClick: () => updateBrush({ mirrorsColumns: !mirrorsColumns })
              },
              {
                label: 'Mirror top and bottom',
                Icon: TrianglesCenterlineDashedHorizontal,
                shortcut: 'Shift+M',
                isEnabled: tool !== 'move',
                isOn: mirrorsRows,
                onClick: () => updateBrush({ mirrorsRows: !mirrorsRows })
              }
            ]
          ]}
        />
      </Group>
      <Group label="Width">
        <Segmented
          label="Width"
          value={String(size) as (typeof SIZES)[number]}
          isDisabled={!hasSize}
          options={SIZES.map((value) => ({
            value,
            label: value,
            name: `${value} wide`,
            title: value === '1' ? 'One light' : `${value} lights`
          }))}
          onChange={(value) => updateBrush({ size: Number(value) })}
          className={hasSize ? undefined : 'opacity-45'}
        />
      </Group>
      <div className={hasLevel ? undefined : 'pointer-events-none opacity-45'}>
        <LabeledSlider
          label="Brightness"
          className="w-40 gap-2!"
          value={Math.round(level / 2.55)}
          {...{ initial: 100, min: 0, max: 100, step: 1 }}
          format={(value) => (value === 0 ? 'dark' : `${value}%`)}
          onChange={(value) => updateBrush({ level: Math.round(value * 2.55) })}
        />
      </div>
    </div>
  );
}
