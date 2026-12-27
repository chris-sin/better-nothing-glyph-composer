import { confirm } from '@/lib/confirm';
import {
  type DeviceId,
  getDevice,
  hasSameZones,
  isMatrixPhone,
  type MatrixDeviceId
} from '@/lib/devices';
import { showInfo } from '@/lib/notify';
import { countBlocks, switchPhone, useAppStore } from '@/store';

/** Where the editor of each matrix phone is. */
export const kMatrixPaths: Record<MatrixDeviceId, string> = { NP3: '/np3', NP4a_Pro: '/np4a-pro' };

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

/** Changes the phone of the timeline. Matrix phones have their own page, opened with `leaveTo`. */
export async function changePhone(id: DeviceId, leaveTo?: (path: string) => void) {
  if (!(await canDiscardBlocks(id))) return;
  if (isMatrixPhone(id)) return leaveTo?.(kMatrixPaths[id]);
  switchPhone(id);
  showRowTip(id);
}
