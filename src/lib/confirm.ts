import { create } from 'zustand';

type Question = { title: string; description: string; action: string };

type ConfirmStore = {
  question: Question | null;
  answer: (isConfirmed: boolean) => void;
};

/** The question `ConfirmDialog` is showing. */
export const useConfirmStore = create<ConfirmStore>()(() => ({
  question: null,
  answer: () => {}
}));

/** Asks the user in a dialog. Resolves to true if they agree. */
export const confirm = (question: Question): Promise<boolean> =>
  new Promise((resolve) =>
    useConfirmStore.setState({
      question,
      answer: (isConfirmed) => {
        useConfirmStore.setState({ question: null });
        resolve(isConfirmed);
      }
    })
  );
