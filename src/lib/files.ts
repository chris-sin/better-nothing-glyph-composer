/** Opens the browser's file picker. Resolves to undefined if the user cancels. */
export function pickFile(accept: string): Promise<File | undefined> {
  return new Promise((resolve) => {
    const input = document.createElement('input');
    const finish = (file?: File) => {
      input.remove();
      resolve(file);
    };
    input.type = 'file';
    input.accept = accept;
    input.hidden = true;
    input.onchange = () => finish(input.files?.[0]);
    input.oncancel = () => finish();
    // Outside the page the browser may clean it up, and then the picker never opens or answers.
    document.body.append(input);
    input.click();
  });
}
