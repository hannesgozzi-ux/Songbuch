import * as DocumentPicker from 'expo-document-picker';
import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';

export async function pickJson(): Promise<string | null> {
  const r = await DocumentPicker.getDocumentAsync({ type: ['application/json', 'text/plain'], copyToCacheDirectory: true });
  return r.canceled ? null : new File(r.assets[0].uri).text();
}

export async function shareJson(name: string, text: string) {
  const f = new File(Paths.cache, name);
  if (f.exists) f.delete();
  f.create();
  f.writeSync(text);
  await Sharing.shareAsync(f.uri, { mimeType: 'application/json', UTI: 'public.json' });
}
