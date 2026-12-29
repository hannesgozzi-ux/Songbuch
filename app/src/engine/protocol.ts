import * as Haptics from 'expo-haptics';
import { Platform } from 'react-native';

import { bootData, deleteDoc, isCollection, setDoc, setSetting, type Doc } from '../store';
import { loadEngineAsset } from './assets';
import html from './html';

export type EngineHandle = { command: (name: 'stop' | 'edit' | 'tuner') => void };
export type EngineProps = {
  /** Adresse in der Engine, z. B. song-ssha, gear, tuner, caged */
  hash: string;
  songId?: string;
  onHome?: () => void;
};

const safeJson = (v: unknown) =>
  JSON.stringify(v).replace(/</g, '\\u003c').replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029');

export function buildPage(hash: string, songId?: string) {
  const [a, b] = html.split('/*BOOT*/null');
  return a + safeJson({ ...bootData(songId), hash }) + b;
}

/** Verarbeitet eine Nachricht der Engine; `reply` schickt eine Antwort zurück. */
export async function handleMessage(raw: string, reply: (json: string) => void, onHome?: () => void) {
  let m: Record<string, unknown>;
  try {
    m = JSON.parse(raw);
  } catch {
    return;
  }
  const id = typeof m.id === 'string' && /^[\w-]+$/.test(m.id) ? m.id : null;
  switch (m.t) {
    case 'asset': {
      const path = String(m.path);
      try {
        reply(safeJson({ t: 'asset', path, ...(await loadEngineAsset(path)) }));
      } catch (e) {
        reply(safeJson({ t: 'asset', path, error: String(e) }));
      }
      break;
    }
    case 'set':
      if (id && isCollection(m.col) && m.data && typeof m.data === 'object') setDoc(m.col, id, m.data as Doc);
      break;
    case 'del':
      if (id && isCollection(m.col)) deleteDoc(m.col, id);
      break;
    case 'ls':
      if (typeof m.k === 'string') setSetting(m.k, typeof m.v === 'string' ? m.v : null);
      break;
    case 'tap':
      if (Platform.OS !== 'web') Haptics.selectionAsync().catch(() => {});
      break;
    case 'home':
      onHome?.();
      break;
  }
}
