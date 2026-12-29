import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { useKeepAwake } from 'expo-keep-awake';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useRef } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { EngineView } from '../../engine/EngineView';
import type { EngineHandle } from '../../engine/protocol';
import { markOpened, useSongs } from '../../store';
import { C } from '../../theme';

export default function SongScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const isNew = id === 'new';
  const router = useRouter();
  const engine = useRef<EngineHandle>(null);
  const song = useSongs().find((s) => s.id === id);
  useKeepAwake();

  useEffect(() => {
    if (!isNew) markOpened(id);
  }, [id, isNew]);

  const close = () => (router.canGoBack() ? router.back() : router.replace('/'));

  return (
    <View style={styles.fill}>
      <Stack.Screen
        options={{
          title: isNew ? 'Neuer Song' : (song?.title ?? 'Song'),
          headerRight: () =>
            isNew ? null : (
              <View style={styles.actions}>
                <HeaderButton icon="tune-vertical" label="Stimmgerät" onPress={() => engine.current?.command('tuner')} />
                <HeaderButton icon="pencil" label="Song bearbeiten" onPress={() => engine.current?.command('edit')} />
              </View>
            ),
        }}
      />
      <EngineView key={id} ref={engine} hash={isNew ? 'new' : `song-${id}`} songId={isNew ? undefined : id} onHome={close} />
    </View>
  );
}

function HeaderButton(p: { icon: 'tune-vertical' | 'pencil'; label: string; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={p.label} hitSlop={8} style={styles.button} onPress={p.onPress}>
      <MaterialCommunityIcons name={p.icon} size={23} color={C.lamp} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, backgroundColor: C.bg },
  actions: { flexDirection: 'row', gap: 8 },
  button: { width: 36, height: 36, alignItems: 'center', justifyContent: 'center' },
});
