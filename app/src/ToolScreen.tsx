import { useFocusEffect } from 'expo-router';
import { useCallback, useRef } from 'react';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { EngineView } from './engine/EngineView';
import type { EngineHandle } from './engine/protocol';
import { C } from './theme';

/** Tab mit einem Werkzeug aus der Engine; Töne und Mikrofon stoppen beim Verlassen. */
export function ToolScreen({ hash }: { hash: string }) {
  const engine = useRef<EngineHandle>(null);
  const { top } = useSafeAreaInsets();
  useFocusEffect(useCallback(() => () => engine.current?.command('stop'), []));
  return (
    <View style={[styles.fill, { paddingTop: top }]}>
      <EngineView ref={engine} hash={hash} />
    </View>
  );
}

const styles = StyleSheet.create({ fill: { flex: 1, backgroundColor: C.bg } });
