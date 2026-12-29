import { Anton_400Regular } from '@expo-google-fonts/anton';
import { Barlow_400Regular, Barlow_600SemiBold } from '@expo-google-fonts/barlow';
import { BarlowCondensed_700Bold } from '@expo-google-fonts/barlow-condensed';
import { CaveatBrush_400Regular } from '@expo-google-fonts/caveat-brush';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { AppState } from 'react-native';

import { flush } from '../store';
import { C, F } from '../theme';

SplashScreen.preventAutoHideAsync().catch(() => {});

export default function RootLayout() {
  const [loaded, error] = useFonts({
    Anton_400Regular,
    Barlow_400Regular,
    Barlow_600SemiBold,
    BarlowCondensed_700Bold,
    CaveatBrush_400Regular,
  });
  const ready = loaded || !!error;

  useEffect(() => {
    if (ready) SplashScreen.hideAsync().catch(() => {});
  }, [ready]);

  useEffect(() => {
    const sub = AppState.addEventListener('change', (s) => {
      if (s !== 'active') flush();
    });
    return () => sub.remove();
  }, []);

  if (!ready) return null;
  return (
    <>
      <StatusBar style="light" />
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: C.bg },
          headerTintColor: C.lamp,
          headerTitleStyle: { fontFamily: F.label, color: C.ink },
          headerShadowVisible: false,
          contentStyle: { backgroundColor: C.bg },
        }}>
        <Stack.Screen name="(tabs)" options={{ headerShown: false, title: 'Setlist' }} />
        <Stack.Screen name="song/[id]" options={{ headerBackButtonDisplayMode: 'minimal' }} />
      </Stack>
    </>
  );
}
