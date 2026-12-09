// components/raise/capitalsInPlace.ts
//
// Turns what has just been typed into a box into CAPITAL LETTERS and returns it, WITHOUT the cursor jumping to the end: the box's own text is changed first, with the cursor put back where it was, so the controlled value that follows equals what the box already shows.
export function capitalsInPlace(input: HTMLInputElement): string {
  const { selectionStart, selectionEnd } = input;
  const upper = input.value.toUpperCase();
  if (upper !== input.value) {
    input.value = upper;
    if (selectionStart !== null && selectionEnd !== null) input.setSelectionRange(selectionStart, selectionEnd);
  }
  return upper;
}
