/** Elements that use the keyboard themselves, so shortcuts must leave their keys alone. */
const kInteractive =
  'input, textarea, select, [contenteditable], [role="dialog"], [role="menu"], [role="listbox"], [role="combobox"], [role="switch"], [role="slider"]';

export const isTyping = (target: EventTarget | null) =>
  target instanceof Element && target.closest(kInteractive) !== null;

const isMac = /Mac|iPhone|iPad/.test(navigator.userAgent);

/** Name of a shortcut as people know it on their computer, such as ⌘C or Ctrl+C. */
export const withModifier = (key: string) => (isMac ? `⌘${key}` : `Ctrl+${key}`);
