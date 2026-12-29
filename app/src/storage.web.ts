const KEY = 'songbuch-app-v1';

export function readSaved(): string | null {
  return window.localStorage.getItem(KEY);
}

export function writeSaved(text: string) {
  window.localStorage.setItem(KEY, text);
}
