import type { Row } from '@/lib/rows';
import { useAppStore } from '@/store';

/** Points out on the phone which light a row belongs to. */
export function useRowHover({ from, to }: Row) {
  const { setHoveredZones } = useAppStore.getState();
  return {
    onMouseEnter: () => setHoveredZones([from, to]),
    onMouseLeave: () => setHoveredZones(null)
  };
}
