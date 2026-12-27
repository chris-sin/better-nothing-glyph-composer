/** Browsers can block storage. Then a tour just shows again next time. */
export function hasSeen(key: string): boolean {
  try {
    return localStorage.getItem(key) === 'true';
  } catch {
    return false;
  }
}

export function saveSeen(key: string) {
  try {
    localStorage.setItem(key, 'true');
  } catch {
    // Nothing to do.
  }
}
