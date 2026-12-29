import { Asset } from 'expo-asset';

import { ENGINE_ASSETS } from './asset-map';

export async function loadEngineAsset(path: string) {
  const entry = ENGINE_ASSETS[path];
  if (!entry) throw new Error(`Unbekannte Datei: ${path}`);
  const res = await fetch(Asset.fromModule(entry.module).uri);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  if (entry.kind === 'text') return { kind: entry.kind, data: await res.text() };
  const bytes = new Uint8Array(await res.arrayBuffer());
  let s = '';
  for (let i = 0; i < bytes.length; i += 32768) s += String.fromCharCode(...bytes.subarray(i, i + 32768));
  return { kind: entry.kind, data: btoa(s) };
}
