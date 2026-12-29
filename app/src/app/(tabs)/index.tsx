import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useSongs, type Song } from '../../store';
import { C, F } from '../../theme';

type Item = Song & { opened: number };
const SORTS: { key: string; label: string; cmp: (a: Item, b: Item) => number }[] = [
  { key: 'played', label: 'Zuletzt', cmp: (a, b) => b.opened - a.opened || (b.updated ?? 0) - (a.updated ?? 0) },
  { key: 'title', label: 'A bis Z', cmp: (a, b) => a.title.localeCompare(b.title, 'de') },
  { key: 'artist', label: 'Band', cmp: (a, b) => (a.artist ?? '').localeCompare(b.artist ?? '', 'de') || a.title.localeCompare(b.title, 'de') },
];
const TILES = [C.amp, '#2a2128', C.lamp, '#3b5a6b'];

export default function SetlistScreen() {
  const songs = useSongs();
  const router = useRouter();
  const { top } = useSafeAreaInsets();
  const [query, setQuery] = useState('');
  const [sort, setSort] = useState(0);

  const list = useMemo(() => {
    const q = query.trim().toLowerCase();
    return songs.filter((s) => `${s.title} ${s.artist ?? ''}`.toLowerCase().includes(q)).sort(SORTS[sort].cmp);
  }, [songs, query, sort]);

  return (
    <FlatList
      style={styles.fill}
      contentContainerStyle={[styles.content, { paddingTop: top + 20 }]}
      data={list}
      keyExtractor={(s) => s.id}
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode="on-drag"
      ListHeaderComponent={
        <View style={styles.header}>
          <View style={styles.titleRow}>
            <Text style={styles.title} accessibilityRole="header">SONGBUCH</Text>
            <Pressable accessibilityRole="button" accessibilityLabel="Neuer Song" style={styles.add} onPress={() => router.push('/song/new')}>
              <MaterialCommunityIcons name="plus" size={26} color="#fff" />
            </Pressable>
          </View>
          <Tape size={20}>{songs.length === 1 ? '1 Song auf der Setlist' : `${songs.length} Songs auf der Setlist`}</Tape>
          <TextInput
            style={styles.search}
            value={query}
            onChangeText={setQuery}
            placeholder="Song oder Band suchen"
            placeholderTextColor={C.mute}
            accessibilityLabel="Suchen"
            autoCorrect={false}
            clearButtonMode="while-editing"
            returnKeyType="search"
          />
          <View style={styles.sorts}>
            {SORTS.map((s, i) => (
              <Pressable key={s.key} accessibilityRole="button" accessibilityState={{ selected: i === sort }} hitSlop={6} onPress={() => setSort(i)} style={[styles.sort, i === sort && styles.sortOn]}>
                <Text style={[styles.sortText, i === sort && styles.sortTextOn]}>{s.label}</Text>
              </Pressable>
            ))}
          </View>
        </View>
      }
      ListEmptyComponent={<Text style={styles.empty}>{songs.length ? 'Kein Song passt zur Suche.' : 'Noch keine Songs. Leg oben rechts mit dem Plus los.'}</Text>}
      renderItem={({ item, index }) => <Row song={item} no={index + 1} onPress={() => router.push(`/song/${item.id}`)} />}
    />
  );
}

function Row({ song, no, onPress }: { song: Item; no: number; onPress: () => void }) {
  const info = [song.key, song.bpm ? `${song.bpm} BPM` : null].filter(Boolean).join(' · ');
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${song.title}${song.artist ? `, ${song.artist}` : ''}`}
      onPress={onPress}
      style={({ pressed }) => [styles.row, pressed && styles.rowPressed]}>
      <Text style={styles.no}>{String(no).padStart(2, '0')}</Text>
      <Cover song={song} />
      <View style={styles.info}>
        <Tape size={20}>{song.title}</Tape>
        {!!song.artist && <Text style={styles.artist} numberOfLines={1}>{song.artist.toUpperCase()}</Text>}
        {!!info && <Text style={styles.badge} numberOfLines={1}>{info}</Text>}
      </View>
    </Pressable>
  );
}

function Cover({ song }: { song: Item }) {
  const [failed, setFailed] = useState(false);
  if (song.cover && !failed)
    return <Image source={song.cover} style={styles.cover} contentFit="cover" cachePolicy="disk" onError={() => setFailed(true)} accessible={false} />;
  const n = [...song.id].reduce((a, c) => a + c.charCodeAt(0), 0) % TILES.length;
  return (
    <View style={[styles.cover, styles.tile, { backgroundColor: TILES[n] }]}>
      <Text style={[styles.tileText, TILES[n] === C.lamp && { color: C.tapeInk }]}>{song.title.charAt(0).toUpperCase()}</Text>
    </View>
  );
}

function Tape({ children, size }: { children: string; size: number }) {
  return (
    <View style={styles.tape}>
      <Text style={[styles.tapeText, { fontSize: size, lineHeight: size * 1.2 }]} numberOfLines={1}>{children}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, backgroundColor: C.bg },
  content: { paddingHorizontal: 16, paddingBottom: 32, width: '100%', maxWidth: 820, alignSelf: 'center' },
  header: { paddingBottom: 14 },
  titleRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  title: { fontFamily: F.display, fontSize: 60, lineHeight: 76, color: C.amp },
  add: { width: 46, height: 46, borderRadius: 10, backgroundColor: C.amp, alignItems: 'center', justifyContent: 'center' },
  search: { marginTop: 18, height: 46, borderRadius: 23, borderWidth: 1.5, borderColor: C.line, backgroundColor: '#0c0a0d', color: C.ink, paddingHorizontal: 18, fontFamily: F.text, fontSize: 17 },
  sorts: { flexDirection: 'row', gap: 8, marginTop: 12 },
  sort: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 8, borderWidth: 1.5, borderColor: C.line },
  sortOn: { borderColor: C.lamp },
  sortText: { fontFamily: F.label, fontSize: 15, color: C.mute },
  sortTextOn: { color: C.lamp },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10, borderRadius: 10 },
  rowPressed: { backgroundColor: 'rgba(255,190,100,0.08)' },
  no: { fontFamily: F.display, fontSize: 28, lineHeight: 38, color: C.lamp, width: 36, textAlign: 'right' },
  cover: { width: 64, height: 64, borderRadius: 4, backgroundColor: C.panel },
  tile: { alignItems: 'center', justifyContent: 'center' },
  tileText: { fontFamily: F.display, fontSize: 32, lineHeight: 44, color: '#fff' },
  info: { flex: 1, alignItems: 'flex-start', gap: 4 },
  tape: { backgroundColor: C.tape, paddingHorizontal: 9, paddingVertical: 1, transform: [{ rotate: '-1deg' }], maxWidth: '100%', alignSelf: 'flex-start' },
  tapeText: { fontFamily: F.tape, color: C.tapeInk },
  artist: { fontFamily: F.label, fontSize: 14, letterSpacing: 0.4, color: C.ink, opacity: 0.85 },
  badge: { fontFamily: F.label, fontSize: 13, color: C.lamp },
  empty: { fontFamily: F.text, fontSize: 16, color: C.mute, textAlign: 'center', padding: 28 },
});
