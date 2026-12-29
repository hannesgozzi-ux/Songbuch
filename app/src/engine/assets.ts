import { Asset } from 'expo-asset';
import { File } from 'expo-file-system';

import { ENGINE_ASSETS } from './asset-map';

export async function loadEngineAsset(path: string) {
  const entry = ENGINE_ASSETS[path];
  if (!entry) throw new Error(`Unbekannte Datei: ${path}`);
  const asset = await Asset.fromModule(entry.module).downloadAsync();
  const file = new File(asset.localUri ?? asset.uri);
  return { kind: entry.kind, data: entry.kind === 'text' ? await file.text() : await file.base64() };
}
