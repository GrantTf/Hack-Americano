import React from 'react';
import { Tabs } from 'expo-router';
import { type ColorValue, Image, Text, View } from 'react-native';
import { useSesion } from '@/context/SesionContext';
import { FUENTES, tema } from '@/tema';

function TabIcono({ simbolo, color }: { simbolo: string; color: ColorValue }) {
  return <Text style={{ color, fontSize: 18, fontFamily: FUENTES.bold }}>{simbolo}</Text>;
}

export default function TabsLayout() {
  const { tienePermiso } = useSesion();
  const puedeVerMiHogar = tienePermiso('mi_hogar:leer');

  return (
    <Tabs
      screenOptions={{
        headerStyle: { backgroundColor: tema.marca.azul },
        headerTintColor: tema.marca.blanco,
        headerTitle: 'Territorio Previene',
        headerLeft: () => (
          <View
            style={{
              marginLeft: 14,
              marginRight: 4,
              backgroundColor: tema.marca.blanco,
              borderRadius: 6,
              padding: 3,
            }}
          >
            <Image
              source={require('../../../assets/images/logo-ungrd.png')}
              style={{ width: 20, height: 30 }}
              resizeMode="contain"
              accessibilityLabel="UNGRD"
            />
          </View>
        ),
        headerTitleStyle: {
          fontFamily: FUENTES.bold,
          fontSize: 18,
          color: tema.marca.blanco,
        },
        tabBarStyle: {
          backgroundColor: tema.marca.azul,
          borderTopColor: tema.marca.amarillo,
          borderTopWidth: 2,
          height: 62,
          paddingBottom: 6,
          paddingTop: 4,
        },
        tabBarActiveTintColor: tema.marca.amarillo,
        tabBarInactiveTintColor: tema.marca.blanco,
        tabBarLabelStyle: {
          fontFamily: FUENTES.semibold,
          fontSize: 12,
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Inicio',
          tabBarIcon: ({ color }) => <TabIcono simbolo="◎" color={color} />,
        }}
      />
      <Tabs.Screen
        name="mapa"
        options={{
          title: 'Mapa',
          tabBarIcon: ({ color }) => <TabIcono simbolo="◈" color={color} />,
        }}
      />
      <Tabs.Screen
        name="alertas"
        options={{
          title: 'Alertas',
          tabBarIcon: ({ color }) => <TabIcono simbolo="▲" color={color} />,
        }}
      />
      <Tabs.Screen
        name="mi-hogar"
        options={{
          title: 'Mi hogar',
          href: puedeVerMiHogar ? '/mi-hogar' : null,
          tabBarIcon: ({ color }) => <TabIcono simbolo="⌂" color={color} />,
        }}
      />
      <Tabs.Screen
        name="cuenta"
        options={{
          title: 'Cuenta',
          tabBarIcon: ({ color }) => <TabIcono simbolo="●" color={color} />,
        }}
      />
    </Tabs>
  );
}
