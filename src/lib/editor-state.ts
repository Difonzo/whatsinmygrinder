import { get, writable } from 'svelte/store';

export const unsavedChanges = writable(false);

export function confirmDiscardChanges(): boolean {
  return !get(unsavedChanges) || confirm('You have unsaved changes in the editor. Leave without saving?');
}
