import { useSyncExternalStore } from 'react';
import { Alert } from 'react-native';

import seedJson from '../assets/data/seed.json';
import { readSaved, writeSaved } from './storage';

export type Doc = Record<string, unknown>;
export type Song = Doc & {
  id: string;
  title: string;
  artist?: string;
  key?: string;
  bpm?: number | string;
  cover?: string;
  updated?: number;
};

export const COLLECTIONS = ['songs', 'gear', 'presets', 'progress', 'scores'] as const;
export type Collection = (typeof COLLECTIONS)[number];
type Db = Record<Collection, Record<string, Doc>>;
type Overlay = Record<Collection, Record<string, Doc | null>>;

/** Nur Änderungen gegenüber den Startdaten werden gespeichert; null = gelöscht. */
type Saved = { docs: Overlay; ls: Record<string, string>; opened: Record<string, number> };

const seed = seedJson as unknown as Db;
const stamp = (d?: Doc | null) => Number(d?.updated ?? 0) || 0;
const emptyOverlay = (): Overlay => ({ songs: {}, gear: {}, presets: {}, progress: {}, scores: {} });

function load(): Saved {
  const fresh = { docs: emptyOverlay(), ls: {}, opened: {} };
  try {
    const text = readSaved();
    if (!text) return fresh;
    const s = JSON.parse(text) as Partial<Saved>;
    return { docs: { ...fresh.docs, ...s.docs }, ls: s.ls ?? {}, opened: s.opened ?? {} };
  } catch (e) {
    console.warn('Gespeicherte Daten nicht lesbar', e);
    return fresh;
  }
}

function merge(saved: Saved): Db {
  const out = {} as Db;
  for (const c of COLLECTIONS) {
    const docs: Record<string, Doc> = { ...seed[c] };
    for (const [id, d] of Object.entries(saved.docs[c])) {
      if (d === null) delete docs[id];
      // Eigene Fassung gewinnt, außer die App bringt eine neuere mit
      else if (!docs[id] || stamp(d) >= stamp(docs[id])) docs[id] = d;
    }
    out[c] = docs;
  }
  return out;
}

const saved = load();
let db = merge(saved);
let songs = listSongs();
const listeners = new Set<() => void>();
let timer: ReturnType<typeof setTimeout> | null = null;

function listSongs(): (Song & { opened: number })[] {
  return Object.entries(db.songs).map(([id, d]) => ({ ...(d as Song), id, opened: saved.opened[id] ?? 0 }));
}

export function flush() {
  if (!timer) return;
  clearTimeout(timer);
  timer = null;
  try {
    writeSaved(JSON.stringify(saved));
  } catch (e) {
    console.warn(e);
    Alert.alert('Nicht gespeichert', 'Der Speicher ist nicht erreichbar oder voll.');
  }
}

function persist() {
  if (timer) clearTimeout(timer);
  timer = setTimeout(flush, 250);
}

function changed() {
  db = merge(saved);
  songs = listSongs();
  listeners.forEach((l) => l());
  persist();
}

export const isCollection = (c: unknown): c is Collection => COLLECTIONS.includes(c as Collection);

export function setDoc(col: Collection, id: string, data: Doc) {
  saved.docs[col][id] = data;
  changed();
}

export function deleteDoc(col: Collection, id: string) {
  if (seed[col][id]) saved.docs[col][id] = null;
  else delete saved.docs[col][id];
  changed();
}

export function setSetting(key: string, value: string | null) {
  if (value === null) delete saved.ls[key];
  else saved.ls[key] = value;
  persist();
}

export function markOpened(id: string) {
  saved.opened[id] = Date.now();
  changed();
}

/** Startzustand für die Song-Engine: alles außer den anderen Songs. */
export function bootData(songId?: string) {
  const one = songId ? db.songs[songId] : undefined;
  return {
    db: { ...db, songs: songId && one ? { [songId]: one } : {} },
    ls: saved.ls,
  };
}

export function exportData(): string {
  return JSON.stringify({ exported: Date.now(), ...db });
}

/** Übernimmt Dokumente, die neu sind oder nicht älter als die vorhandenen. */
export function importData(text: string): { added: number; updated: number } {
  const file = JSON.parse(text) as Partial<Db>;
  if (!file || typeof file.songs !== 'object' || file.songs === null) throw new Error('Das ist keine Songbuch-Datei.');
  const res = { added: 0, updated: 0 };
  for (const c of COLLECTIONS) {
    for (const [id, d] of Object.entries(file[c] ?? {})) {
      if (!d || typeof d !== 'object' || !/^[\w-]+$/.test(id)) continue;
      if (c === 'songs' && typeof d.title !== 'string') continue;
      const have = db[c][id];
      if (have && (stamp(d) < stamp(have) || JSON.stringify(d) === JSON.stringify(have))) continue;
      saved.docs[c][id] = d;
      if (c === 'songs') have ? res.updated++ : res.added++;
    }
  }
  changed();
  return res;
}

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => {
    listeners.delete(l);
  };
};

export const useSongs = () => useSyncExternalStore(subscribe, () => songs, () => songs);
