import * as DocumentPicker from 'expo-document-picker';

export async function pickJson(): Promise<string | null> {
  const r = await DocumentPicker.getDocumentAsync({ type: 'application/json' });
  return r.canceled ? null : (r.assets[0].file?.text() ?? null);
}

export async function shareJson(name: string, text: string) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
