import { Loader2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { InstallSteps } from '@/components/rail/install_steps';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle
} from '@/components/ui/dialog';
import ffmpegService from '@/lib/ffmpeg_service';

/** Shows the progress of an export, and then how to get the ringtone onto the phone. */
export function ExportDialog({ isSaving, onClose }: { isSaving: boolean; onClose: () => void }) {
  const [isHidden, setIsHidden] = useState(false);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    if (!isSaving) return;
    const timer = setInterval(() => setProgress(ffmpegService.getSaveProgress()), 300);
    return () => clearInterval(timer);
  }, [isSaving]);

  return (
    <Dialog
      open={!isSaving || !isHidden}
      onOpenChange={() => (isSaving ? setIsHidden(true) : onClose())}
    >
      <DialogContent className="max-w-md" showCloseButton={false}>
        <DialogHeader>
          <DialogTitle>{isSaving ? `Saving (${progress}%)` : 'Your ringtone is ready'}</DialogTitle>
          <DialogDescription>
            {isSaving
              ? 'Keep this page open until the download starts. You can go on editing.'
              : 'It is in your downloads. To use it on your phone:'}
          </DialogDescription>
        </DialogHeader>
        {isSaving ? <Loader2 className="mx-auto my-6 size-7 animate-spin" /> : <InstallSteps />}
        <DialogFooter>
          {isSaving ? (
            <Button variant="outline" onClick={() => setIsHidden(true)}>
              Hide
            </Button>
          ) : (
            <Button onClick={onClose}>Done</Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
