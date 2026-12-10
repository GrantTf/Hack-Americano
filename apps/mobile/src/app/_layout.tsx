import React, { useEffect } from 'react';
import {
  NunitoSans_300Light,
  NunitoSans_400Regular,
  NunitoSans_600SemiBold,
  NunitoSans_700Bold,
  NunitoSans_800ExtraBold,
  NunitoSans_900Black,
  useFonts,
} from '@expo-google-fonts/nunito-sans';
import { router, Stack } from 'expo-router';
import * as Notifications from 'expo-notifications';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { SesionProvider } from '@/context/SesionContext';
import { asegurarCanalPush } from '@/services/notificaciones';
import { tema } from '@/tema';

SplashScreen.preventAutoHideAsync().catch(() => {});

export default function RootLayout() {
  const [fuentesCargadas, errorFuentes] = useFonts({
    NunitoSans_300Light,
    NunitoSans_400Regular,
    NunitoSans_600SemiBold,
    NunitoSans_700Bold,
    NunitoSans_800ExtraBold,
    NunitoSans_900Black,
  });

  useEffect(() => {
    asegurarCanalPush().catch(() => {});
    const sub = Notifications.addNotificationResponseReceivedListener(() => {
      router.push('/alertas');
    });
    return () => sub.remove();
  }, []);

  useEffect(() => {
    if (fuentesCargadas || errorFuentes) {
      SplashScreen.hideAsync().catch(() => {});
    }
  }, [fuentesCargadas, errorFuentes]);

  if (!fuentesCargadas && !errorFuentes) {
    return null;
  }

  return (
    <SesionProvider>
      <StatusBar style="light" />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: tema.marca.blanco },
        }}
      >
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="reportar" />
      </Stack>
    </SesionProvider>
  );
}
