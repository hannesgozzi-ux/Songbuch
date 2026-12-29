import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { pickJson, shareJson } from '../../files';
import { exportData, importData, useSongs } from '../../store';
import { C, F } from '../../theme';

const plural = (n: number, w: string) => `${n} ${w}${n === 1 ? '' : 's'}`;

export default function DataScreen() {
  const { top } = useSafeAreaInsets();
  const count = useSongs().length;
  const [status, setStatus] = useState<{ ok: boolean; text: string } | null>(null);

  const run = async (job: () => Promise<string | null>) => {
    try {
      const text = await job();
      setStatus(text ? { ok: true, text } : null);
    } catch (e) {
      setStatus({ ok: false, text: e instanceof SyntaxError ? 'Die Datei ist nicht lesbar.' : e instanceof Error ? e.message : 'Hat nicht geklappt.' });
    }
  };

  return (
    <ScrollView style={styles.fill} contentContainerStyle={[styles.content, { paddingTop: top + 20 }]}>
      <Text style={styles.title} accessibilityRole="header">DATEN</Text>
      <Text style={styles.text}>
        {plural(count, 'Song')} auf diesem Gerät. Alles funktioniert ohne Internet, nur Cover, YouTube und SoundCloud brauchen eine Verbindung.
      </Text>
      <Action
        icon="download"
        title="Songbuch-Datei laden"
        text="Holt Songs, Texte und Einstellungen aus einer Sicherung. Neuere Fassungen auf dem Gerät bleiben erhalten."
        onPress={() =>
          run(async () => {
            const json = await pickJson();
            if (json === null) return null;
            const r = importData(json);
            return r.added || r.updated ? `Übernommen: ${r.added} neu, ${r.updated} aktualisiert.` : 'Keine neueren Songs in der Datei.';
          })
        }
      />
      <Action
        icon="export-variant"
        title="Daten sichern"
        text="Speichert alles als Datei, zum Beispiel in iCloud oder Google Drive."
        onPress={() =>
          run(async () => {
            await shareJson(`songbuch-${new Date().toISOString().slice(0, 10)}.json`, exportData());
            return null;
          })
        }
      />
      {status && (
        <Text accessibilityLiveRegion="polite" style={[styles.status, { color: status.ok ? C.lamp : C.amp }]}>{status.text}</Text>
      )}
      <Text style={styles.credit}>
        Gitarrenklang: tonejs-instruments von Nicholas Brosowsky (CC BY 3.0). Notensatz: alphaTab (MPL 2.0) mit Bravura (OFL) und Sonivox.
      </Text>
    </ScrollView>
  );
}

function Action(p: { icon: 'download' | 'export-variant'; title: string; text: string; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" onPress={p.onPress} style={({ pressed }) => [styles.action, pressed && { borderColor: C.lamp }]}>
      <MaterialCommunityIcons name={p.icon} size={26} color={C.lamp} />
      <View style={{ flex: 1 }}>
        <Text style={styles.actionTitle}>{p.title}</Text>
        <Text style={styles.actionText}>{p.text}</Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, backgroundColor: C.bg },
  content: { paddingHorizontal: 16, paddingBottom: 32, gap: 14, width: '100%', maxWidth: 640, alignSelf: 'center' },
  title: { fontFamily: F.display, fontSize: 44, lineHeight: 56, color: C.amp },
  text: { fontFamily: F.text, fontSize: 17, lineHeight: 24, color: C.ink },
  action: { flexDirection: 'row', gap: 14, alignItems: 'center', padding: 16, borderRadius: 12, borderWidth: 1.5, borderColor: C.line, backgroundColor: C.panel },
  actionTitle: { fontFamily: F.textBold, fontSize: 18, color: C.ink },
  actionText: { fontFamily: F.text, fontSize: 15, lineHeight: 21, color: C.mute, marginTop: 2 },
  status: { fontFamily: F.textBold, fontSize: 16 },
  credit: { fontFamily: F.text, fontSize: 13, lineHeight: 19, color: C.mute, marginTop: 12 },
});
