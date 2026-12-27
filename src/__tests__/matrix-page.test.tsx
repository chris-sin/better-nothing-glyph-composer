import { act, render, renderHook } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import { useJob } from '@/matrix/hooks/use_job';
import type { JobContext } from '@/matrix/lib/media';
import MatrixPage from '@/matrix/matrix_page';
import { useAppStore } from '@/store';
import { createMockGlyphStore } from './test-utils';

vi.mock('@/lib/ffmpeg_service', () => ({
  default: { load: async () => {} },
  sanitizeFilename: (name: string) => name
}));

it.each(['NP3', 'NP4a_Pro'] as const)(
  'opening the %s editor leaves the timeline alone',
  (phone) => {
    const items = createMockGlyphStore(5, 2);
    useAppStore.setState({ items });
    render(<MatrixPage phone={phone} />);
    expect(useAppStore.getState().items).toEqual(items);
  }
);

it('a cancelled job reports neither progress nor its error', async () => {
  const { result } = renderHook(() => useJob());
  const onError = vi.fn();
  let context!: JobContext;
  let fail!: (error: Error) => void;
  let finished!: Promise<void>;

  act(() => {
    finished = result.current.run((given) => {
      context = given;
      return new Promise((_, reject) => (fail = reject));
    }, onError);
  });
  expect(result.current.progress).not.toBeNull();

  act(() => result.current.cancel());
  await act(async () => {
    context.report(50, 'Too late');
    fail(new Error('Too late'));
    await finished;
  });
  expect(result.current.progress).toBeNull();
  expect(onError).not.toHaveBeenCalled();
});
