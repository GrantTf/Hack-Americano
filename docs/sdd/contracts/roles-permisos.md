# Contrato · Usuarios, roles y permisos

Dueño: Gianca (módulo `apps/api/src/usuarios/` y `auth/`, archivo caliente `packages/shared/src/permisos.ts`).
Lo consumen: Isa (web muestra u oculta según permisos), Sergio (app y `/mapa/*`).

## Roles

| Rol | Quién es | Cómo entra |
| --- | --- | --- |
| `anonimo` | Cualquier persona sin cuenta | Sin token |
| `ciudadano` | Residente que quiere alertas de su zona y, si está vinculado, ver la ficha de su propio hogar | Se registra en la app o la web (`POST /auth/registro`) |
| `funcionario` | Personal de gestión del riesgo de la alcaldía | Cuenta creada por un admin |
| `admin` | Administrador del sistema | Cuenta semilla |

Cada rol hereda los permisos del anterior: `anonimo` ⊂ `ciudadano` ⊂ `funcionario` ⊂ `admin`.

## Permisos

| Permiso | Qué permite | anonimo | ciudadano | funcionario | admin |
| --- | --- | :-: | :-: | :-: | :-: |
| `publico:leer` | `/publico/*`, `/zonas`, `/mapa/zonas`, `/mapa/publico`, `/mapa/estaciones` | ✔ | ✔ | ✔ | ✔ |
| `dispositivos:registrar` | `POST /dispositivos` (alertas de zona) | ✔ | ✔ | ✔ | ✔ |
| `mi_hogar:leer` | `GET /yo/hogar`: puntaje, nivel, explicación y qué hacer de **su propio** hogar | | ✔ | | |
| `mi_perfil:editar` | `PATCH /yo`: nombre, zonas de interés, consentimiento de notificaciones | | ✔ | ✔ | ✔ |
| `inmuebles:leer` | `/inmuebles`, `/inmuebles/:id` (incluye hogares), `/mapa/inmuebles` | | | ✔ | ✔ |
| `planes:leer` | `GET /planes/:id_zona` | | | ✔ | ✔ |
| `planes:editar` | `PUT /planes/:id_zona` | | | ✔ | ✔ |
| `notificaciones:enviar` | `POST /notificaciones/zona`, `POST /notificaciones/hogar` | | | ✔ | ✔ |
| `notificaciones:leer` | `GET /notificaciones` | | | ✔ | ✔ |
| `alertas:simular` | `POST /alertas/simular` | | | ✔ | ✔ |
| `visitas:registrar` | `POST /visitas` (bonus) | | | ✔ | ✔ |
| `usuarios:gestionar` | `/usuarios` (crear, listar, cambiar rol, desactivar) y vincular ciudadano con hogar | | | | ✔ |
| `zonas:configurar` | `PATCH /zonas/:id` (umbral de lluvia) | | | | ✔ |

> El ciudadano **no** tiene `inmuebles:leer`. Solo ve su propio hogar vía `/yo/hogar`, y únicamente si un
> admin lo vinculó a un `id_hogar` (en la vida real eso pasaría tras verificar identidad; en la demo lo
> hace la semilla). Nunca ve datos de otros hogares (Ley 1581).

## Código compartido (`packages/shared/src/permisos.ts`, hora 0)

```ts
export type Rol = 'anonimo' | 'ciudadano' | 'funcionario' | 'admin';
export type Permiso =
  | 'publico:leer' | 'dispositivos:registrar' | 'mi_hogar:leer' | 'mi_perfil:editar'
  | 'inmuebles:leer' | 'planes:leer' | 'planes:editar' | 'notificaciones:enviar'
  | 'notificaciones:leer' | 'alertas:simular' | 'visitas:registrar'
  | 'usuarios:gestionar' | 'zonas:configurar';

export const PERMISOS_POR_ROL: Record<Rol, Permiso[]> = { /* según la tabla de arriba */ };
export const puede = (rol: Rol, permiso: Permiso) => PERMISOS_POR_ROL[rol].includes(permiso);
```

- **API:** decorador `@Permisos('planes:editar')` + `PermisosGuard` en `auth/`. Los endpoints se protegen por permiso, no por rol, así cambiar la tabla no obliga a tocar controladores.
- **Web y app:** usan `puede(usuario.rol, '...')` para mostrar u ocultar botones y rutas. Es solo comodidad: la seguridad real está en la API.
- **JWT:** payload `{ sub: id_usuario, rol, id_hogar? }`, 8 h. El rol se lee de la base en cada login.

## Endpoints nuevos (Gianca)

| Método y ruta | Permiso | Qué hace |
| --- | --- | --- |
| `POST /auth/registro` | anónimo | body `{ email, password, nombre, zonas: string[], acepta_notificaciones }` → crea `ciudadano` y devuelve token |
| `GET /yo` | autenticado | perfil del usuario actual |
| `PATCH /yo` | `mi_perfil:editar` | nombre, zonas, consentimiento |
| `GET /yo/hogar` | `mi_hogar:leer` | `{ nivel, puntaje, explicacion, que_hacer: string[], zona }` de su hogar; 404 si no está vinculado |
| `GET /usuarios` | `usuarios:gestionar` | lista paginada, filtro por rol |
| `POST /usuarios` | `usuarios:gestionar` | crea funcionario o admin |
| `PATCH /usuarios/:id` | `usuarios:gestionar` | cambia rol, activa/desactiva, vincula `id_hogar` |

Las cuentas `funcionario` y `admin` no se pueden crear por `/auth/registro`.

## Usuarios semilla (`apps/api/prisma/seed.ts`)

Contraseña de todas las cuentas de demo: valor de `SEED_PASSWORD` en `.env` (nunca en el código).

| Email | Rol | Vinculado a | Para qué en la demo |
| --- | --- | --- | --- |
| `admin@territorio.demo` | admin | | Gestionar usuarios, cambiar umbrales |
| `riesgo@territorio.demo` | funcionario | | Panel principal, lista priorizada, enviar alertas |
| `planeacion@territorio.demo` | funcionario | | Editar planes por zona |
| `campo@territorio.demo` | funcionario | | App de campo, registrar visitas (bonus) |
| `ciudadana.esperanza@territorio.demo` | ciudadano | `HOG-00007` (ZI-01, inundación) | Ver su ficha y recibir alerta de lluvia |
| `ciudadano.altobonito@territorio.demo` | ciudadano | `HOG-00652` (ZD-01, deslizamiento) | Ver su ficha |
| `ciudadana.villalinda@territorio.demo` | ciudadano | `HOG-01110` (ZF-01, incendio) | Ver su ficha |
| `vecino@territorio.demo` | ciudadano | sin hogar, zona ZI-01 | Solo alertas de zona y datos públicos |

Los tres hogares vinculados tienen `acepta_notificaciones = true` y amenaza alta en el dataset.
