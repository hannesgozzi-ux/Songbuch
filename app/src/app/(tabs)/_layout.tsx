import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { Tabs } from 'expo-router';
import type { ComponentProps } from 'react';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { C, F } from '../../theme';

type IconName = ComponentProps<typeof MaterialCommunityIcons>['name'];
const TABS: { name: string; title: string; icon: IconName }[] = [
  { name: 'index', title: 'Setlist', icon: 'playlist-music' },
  { name: 'tuner', title: 'Stimmen', icon: 'tune-vertical' },
  { name: 'caged', title: 'CAGED', icon: 'guitar-electric' },
  { name: 'gear', title: 'Equipment', icon: 'amplifier' },
  { name: 'data', title: 'Daten', icon: 'folder-music-outline' },
];

export default function TabsLayout() {
  const { bottom } = useSafeAreaInsets();
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarStyle: { height: 58 + bottom, paddingTop: 4, backgroundColor: '#0d0b0e', borderTopColor: C.line },
        tabBarActiveTintColor: C.amp,
        tabBarInactiveTintColor: C.mute,
        tabBarLabelStyle: { fontFamily: F.label, fontSize: 12, lineHeight: 15 },
        sceneStyle: { backgroundColor: C.bg },
      }}>
      {TABS.map((t) => (
        <Tabs.Screen
          key={t.name}
          name={t.name}
          options={{
            title: t.title,
            tabBarIcon: ({ color }) => <MaterialCommunityIcons name={t.icon} color={color as string} size={24} />,
          }}
        />
      ))}
    </Tabs>
  );
}
