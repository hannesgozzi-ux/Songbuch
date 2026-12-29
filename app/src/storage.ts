import { File, Paths } from 'expo-file-system';

const file = () => new File(Paths.document, 'songbuch.json');

export function readSaved(): string | null {
  const f = file();
  return f.exists ? f.textSync() : null;
}

export function writeSaved(text: string) {
  const f = file();
  if (!f.exists) f.create();
  f.writeSync(text);
}
