import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle
} from '@/components/ui/dialog';
import { useConfirmStore } from '@/lib/confirm';

export function ConfirmDialog() {
  const { question, answer } = useConfirmStore();
  return (
    <Dialog open={question !== null} onOpenChange={() => answer(false)}>
      {question && (
        <DialogContent showCloseButton={false} className="max-w-md">
          <DialogHeader>
            <DialogTitle>{question.title}</DialogTitle>
            <DialogDescription>{question.description}</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => answer(false)}>
              Keep editing
            </Button>
            <Button onClick={() => answer(true)}>{question.action}</Button>
          </DialogFooter>
        </DialogContent>
      )}
    </Dialog>
  );
}
