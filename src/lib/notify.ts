import { toast } from 'sonner';

const ok = { label: 'Ok', onClick: () => {} };
/** Repeating an error updates the message on screen instead of stacking another. */
export const showError = (message: string, description: string, duration = 2500) =>
  toast.error(message, { id: message, description, duration, action: ok });

export const showInfo = (message: string, description: string, duration?: number) =>
  toast.success(message, { description, duration, action: ok });
