import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, expect, it, vi } from 'vitest';
import { Picker } from '@/components/ui/picker';

const options = [
  { value: 'one', label: 'Phone (1)' },
  { value: 'two', label: 'Phone (2)' },
  { value: 'pro', label: 'Phone (4a) Pro', detail: 'Glyph Matrix' }
];
const onChange = vi.fn();
const show = (value: string) => render(<Picker label="Phone" {...{ value, options, onChange }} />);
const names = () => screen.queryAllByRole('option').map((option) => option.ariaLabel);
const press = (key: string) => fireEvent.keyDown(screen.getByRole('combobox'), { key });

beforeEach(() => {
  onChange.mockClear();
});

it('goes to the next and the previous option, and round at the ends', () => {
  show('one');
  fireEvent.click(screen.getByRole('button', { name: 'Next phone' }));
  fireEvent.click(screen.getByRole('button', { name: 'Previous phone' }));
  const trigger = screen.getByRole('button', { name: 'Phone: Phone (1)' });
  fireEvent.keyDown(trigger, { key: 'ArrowRight' });
  expect(onChange.mock.calls).toEqual([['two'], ['pro'], ['two']]);
});

it('finds options by their name and detail, and picks one with the keyboard', () => {
  show('one');
  fireEvent.click(screen.getByRole('button', { name: 'Phone: Phone (1)' }));
  expect(names()).toHaveLength(3);
  expect(screen.getByRole('option', { selected: true }).ariaLabel).toBe('Phone (1)');

  const search = screen.getByRole('combobox', { name: 'Search phones' });
  fireEvent.change(search, { target: { value: 'matrix' } });
  expect(names()).toEqual(['Phone (4a) Pro']);
  fireEvent.change(search, { target: { value: 'zzqx' } });
  expect(screen.getByText('Nothing matches “zzqx”.')).toBeDefined();
  press('Enter');
  expect(onChange).not.toHaveBeenCalled();

  fireEvent.change(search, { target: { value: '' } });
  press('ArrowDown');
  press('Enter');
  expect(onChange).toHaveBeenCalledExactlyOnceWith('two');
  expect(names()).toEqual([]);
});

it('picking the same option again changes nothing', () => {
  show('two');
  fireEvent.click(screen.getByRole('button', { name: 'Phone: Phone (2)' }));
  fireEvent.click(screen.getByRole('option', { name: 'Phone (2)' }));
  expect(onChange).not.toHaveBeenCalled();
});
