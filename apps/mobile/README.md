# Territorio Previene · App Móvil (Expo)

Aplicación móvil para ciudadanos y funcionarios de gestión del riesgo (Android e iOS).

## Variables de entorno (`apps/mobile/.env`)

```env
EXPO_PUBLIC_API_URL=http://<IP_LOCAL>:3000/api
EXPO_PUBLIC_USAR_MOCK=1
```

Cambiar `EXPO_PUBLIC_USAR_MOCK=0` para consumir la API real.

## Desarrollo local

```bash
pnpm --filter mobile start
pnpm --filter mobile lint
pnpm --filter mobile typecheck
```

## Build APK de desarrollo con notificaciones push (FCM)

1. Copiar `google-services.json` (entregado por privado desde Firebase) en `apps/mobile/google-services.json` *(archivo ignorado por git)*.
2. Iniciar sesión en EAS y compilar el APK:

```bash
eas login
pnpm --filter mobile build:dev:android
```

3. Instalar el APK en un dispositivo Android físico, abrir la app, activar alertas en la pestaña **Inicio** o **Alertas**, y probar el envío con `POST /api/alertas/simular`.
