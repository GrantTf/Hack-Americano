-- Contrato · Esquema de base de datos (Neon: PostgreSQL + PostGIS)
-- Dueño: Gianca. Cambios solo vía docs/sdd/cambios/.
-- Las tablas marcadas [zip] se cargan desde los archivos del reto; las [nueva] las crea el proyecto.

CREATE EXTENSION IF NOT EXISTS postgis;

-- [zip] zonas_amenaza.geojson (14 zonas; polígonos de amenaza alta/media y cauces)
CREATE TABLE zonas_amenaza (
  id_zona            text PRIMARY KEY,           -- ZI-01, ZD-02, ZF-01
  nombre_zona        text NOT NULL,
  tipo_amenaza       text NOT NULL,              -- inundacion | deslizamiento | incendio_forestal
  fuente             text,
  localidad          text,
  barrios            text,
  umbral_lluvia_mm_h numeric,
  nivel_amenaza      text
);

-- Cada zona tiene varias geometrías (polígono alta, polígono media, cauce)
CREATE TABLE zonas_geometrias (
  id            serial PRIMARY KEY,
  id_zona       text NOT NULL REFERENCES zonas_amenaza(id_zona),
  elemento      text NOT NULL,                   -- zona | cauce
  nivel_amenaza text,
  geom          geometry(Geometry, 4326) NOT NULL
);
CREATE INDEX ON zonas_geometrias USING gist (geom);

-- [zip] inmuebles.csv, ya limpio (910 filas)
CREATE TABLE inmuebles (
  id_inmueble             text PRIMARY KEY,
  codigo_predial          text,
  direccion_aprox         text,
  barrio                  text NOT NULL,
  localidad               text,
  id_zona                 text REFERENCES zonas_amenaza(id_zona),
  tipo_amenaza            text,
  fuente_amenaza          text,
  nivel_amenaza           text,
  distancia_cauce_m       numeric,
  distancia_vegetacion_m  numeric,
  pendiente_terreno_pct   numeric,
  uso                     text,
  estrato                 int,
  tipo_ocupacion          text,
  material_predominante   text,
  num_pisos               int,
  anio_construccion_aprox int,
  estado_estructural      text,
  area_construida_m2      numeric,
  tiene_alcantarillado    boolean,
  tiene_muro_contencion   boolean,
  eventos_previos         int,
  fecha_ultimo_evento     date,
  num_hogares             int,
  num_personas            int,
  menores_5               int,
  adultos_mayores         int,
  personas_discapacidad   int,
  avaluo_catastral_cop    numeric,
  fecha_ultima_visita     date,
  geom                    geometry(Point, 4326) NOT NULL
);
CREATE INDEX ON inmuebles USING gist (geom);
CREATE INDEX ON inmuebles (id_zona);

-- [zip] hogares.csv · DATO PERSONAL (Ley 1581): solo rol funcionario
CREATE TABLE hogares (
  id_hogar                 text PRIMARY KEY,
  id_inmueble              text NOT NULL REFERENCES inmuebles(id_inmueble),
  num_personas             int,
  menores_5                int,
  adultos_mayores          int,
  personas_discapacidad    int,
  jefe_hogar_sexo          text,
  jefe_hogar_rango_edad    text,
  grupo_sisben             text,
  tenencia                 text,
  canal_contacto_preferido text,                 -- WhatsApp | Llamada | Visita presencial | SMS
  telefono_enmascarado     text,                 -- nunca se usa para envíos reales
  acepta_notificaciones    boolean NOT NULL DEFAULT false
);
CREATE INDEX ON hogares (id_inmueble);

-- [zip] eventos_historicos.csv
CREATE TABLE eventos_historicos (
  id_evento             text PRIMARY KEY,
  fecha                 date NOT NULL,
  tipo_evento           text,
  id_zona               text REFERENCES zonas_amenaza(id_zona),
  barrio                text,
  lluvia_mm_24h         numeric,
  viviendas_afectadas   int,
  viviendas_destruidas  int,
  personas_afectadas    int,
  personas_heridas      int,
  atendido_por          text,
  geom                  geometry(Point, 4326)
);

-- [zip] estaciones_lluvia.csv
CREATE TABLE estaciones_lluvia (
  id_estacion     text PRIMARY KEY,
  nombre          text,
  zonas_cubiertas text[] NOT NULL,               -- {ZI-04,ZI-05,...}
  geom            geometry(Point, 4326) NOT NULL
);

-- [zip] lluvia_horaria_sep2026.csv
CREATE TABLE lecturas_lluvia (
  id_estacion text NOT NULL REFERENCES estaciones_lluvia(id_estacion),
  fecha_hora  timestamp NOT NULL,
  lluvia_mm   numeric NOT NULL,
  PRIMARY KEY (id_estacion, fecha_hora)
);

-- [zip] costos_referencia.csv
CREATE TABLE costos_referencia (
  intervencion         text PRIMARY KEY,
  unidad               text NOT NULL,
  costo_referencia_cop numeric NOT NULL
);

-- [nueva] resultado del modelo (ver risk-model.md)
CREATE TABLE puntajes_riesgo (
  id_inmueble               text PRIMARY KEY REFERENCES inmuebles(id_inmueble),
  puntaje                   numeric(5,2) NOT NULL CHECK (puntaje BETWEEN 0 AND 100),
  nivel                     text NOT NULL CHECK (nivel IN ('bajo','medio','alto','critico')),
  factores                  jsonb NOT NULL,
  alerta_construccion_nueva boolean NOT NULL DEFAULT false,
  version_modelo            text NOT NULL,
  calculado_en              timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX ON puntajes_riesgo (puntaje DESC);

-- [nueva] plan de prevención por zona
CREATE TABLE planes_zona (
  id_plan             serial PRIMARY KEY,
  id_zona             text NOT NULL REFERENCES zonas_amenaza(id_zona),
  accion              text NOT NULL CHECK (accion IN ('mitigar','reubicar','vigilar','comunicar')),
  descripcion         text NOT NULL,
  orden_prioridad     int NOT NULL,
  intervencion        text REFERENCES costos_referencia(intervencion),
  cantidad            numeric,
  costo_estimado_cop  numeric,
  inmuebles_objetivo  int,
  meta_reduccion_pct  numeric,                   -- reducción esperada del riesgo de la zona
  indicador           text
);

-- [nueva] usuarios con login (ver roles-permisos.md). El anónimo no tiene fila.
CREATE TABLE usuarios (
  id_usuario            serial PRIMARY KEY,
  email                 text UNIQUE NOT NULL,
  password_hash         text NOT NULL,
  nombre                text,
  rol                   text NOT NULL CHECK (rol IN ('ciudadano','funcionario','admin')),
  id_hogar              text REFERENCES hogares(id_hogar),   -- solo ciudadanos vinculados por un admin
  zonas                 text[] NOT NULL DEFAULT '{}',        -- zonas de interés del ciudadano
  acepta_notificaciones boolean NOT NULL DEFAULT false,
  activo                boolean NOT NULL DEFAULT true,
  creado_en             timestamptz NOT NULL DEFAULT now(),
  CHECK (id_hogar IS NULL OR rol = 'ciudadano')
);

-- [nueva] celulares registrados para push
CREATE TABLE dispositivos_fcm (
  id_dispositivo serial PRIMARY KEY,
  token_fcm      text UNIQUE NOT NULL,
  plataforma     text CHECK (plataforma IN ('android','ios')),
  id_usuario     int REFERENCES usuarios(id_usuario),
  id_hogar       text REFERENCES hogares(id_hogar),
  zonas          text[] NOT NULL DEFAULT '{}',
  creado_en      timestamptz NOT NULL DEFAULT now()
);

-- [nueva] registro de todo lo enviado o simulado
CREATE TABLE notificaciones (
  id_notificacion serial PRIMARY KEY,
  tipo            text NOT NULL CHECK (tipo IN ('zona','hogar')),
  canal           text NOT NULL CHECK (canal IN ('push','whatsapp','sms','llamada','visita')),
  id_zona         text REFERENCES zonas_amenaza(id_zona),
  id_hogar        text REFERENCES hogares(id_hogar),
  motivo          text NOT NULL,                 -- ej. 'lluvia_sobre_umbral'
  titulo          text NOT NULL,
  mensaje         text NOT NULL,
  estado          text NOT NULL CHECK (estado IN ('enviada','simulada','fallida','bloqueada_sin_consentimiento')),
  creado_en       timestamptz NOT NULL DEFAULT now()
);

-- [nueva, bonus] visitas técnicas desde el celular
CREATE TABLE visitas_campo (
  id_visita     serial PRIMARY KEY,
  id_inmueble   text NOT NULL REFERENCES inmuebles(id_inmueble),
  id_usuario    int NOT NULL REFERENCES usuarios(id_usuario),
  fecha         timestamptz NOT NULL DEFAULT now(),
  estado_estructural_observado text,
  observaciones text,
  foto_url      text,
  geom          geometry(Point, 4326)
);

-- ---- Tablas que la API también crea sola si faltan (asegurarTabla). Mantener igual a docs/sdd/contracts/db.sql.
CREATE TABLE IF NOT EXISTS reportes_ciudadanos (
  id_reporte serial PRIMARY KEY,
  tipo_evento text NOT NULL CHECK (tipo_evento IN ('deslizamiento','inundacion','incendio_forestal')),
  descripcion text NOT NULL, lat double precision NOT NULL, lon double precision NOT NULL,
  precision_gps_m double precision, geom geometry(Point, 4326) NOT NULL,
  id_zona text REFERENCES zonas_amenaza(id_zona), celda_h3 text,
  foto_data_url text, foto_capturada_en timestamptz,
  id_usuario int REFERENCES usuarios(id_usuario), reportado_por text,
  estado text NOT NULL DEFAULT 'pendiente' CHECK (estado IN ('pendiente','en_revision','verificado','descartado')),
  severidad_ia text CHECK (severidad_ia IN ('bajo','medio','alto','critico')), analisis_ia text,
  creado_en timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_reportes_ciudadanos_geom ON reportes_ciudadanos USING gist (geom);
CREATE INDEX IF NOT EXISTS idx_reportes_ciudadanos_estado ON reportes_ciudadanos (estado, creado_en DESC);

-- [nueva 2026-12-10] "Mi hogar": el ciudadano escribe su dirección y un admin la confirma.
CREATE TABLE IF NOT EXISTS solicitudes_hogar (
  id_solicitud serial PRIMARY KEY,
  id_usuario   int NOT NULL REFERENCES usuarios(id_usuario),
  direccion    text NOT NULL CHECK (length(trim(direccion)) >= 5),
  barrio       text,
  codigo_predial text,
  estado       text NOT NULL DEFAULT 'pendiente' CHECK (estado IN ('pendiente','aprobada','rechazada')),
  id_hogar     text REFERENCES hogares(id_hogar),
  nota         text,
  creado_en    timestamptz NOT NULL DEFAULT now(),
  resuelto_en  timestamptz,
  CHECK (estado <> 'aprobada' OR id_hogar IS NOT NULL)
);
CREATE UNIQUE INDEX IF NOT EXISTS solicitudes_hogar_una_pendiente ON solicitudes_hogar (id_usuario) WHERE estado = 'pendiente';

-- Código de verificación por correo (registro y "olvidé mi contraseña").
-- Solo se guarda el hash del código; vence en 10 minutos y admite 5 intentos.
-- La API la crea sola si no existe (CodigosService).
CREATE TABLE IF NOT EXISTS codigos_verificacion (
  email       text NOT NULL,
  proposito   text NOT NULL CHECK (proposito IN ('registro','recuperar')),
  codigo_hash text NOT NULL,
  intentos    int  NOT NULL DEFAULT 0,
  vence_en    timestamptz NOT NULL,
  creado_en   timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (email, proposito)
);

-- [nueva 2026-12-10] Alertas automáticas por lluvia: el sistema las PROPONE y una persona (admin/funcionario)
-- decide si se envían o se descartan. Nada llega a los celulares sin esa aprobación.
CREATE TABLE IF NOT EXISTS alertas_propuestas (
  id_propuesta    serial PRIMARY KEY,
  id_zona         text NOT NULL REFERENCES zonas_amenaza(id_zona),
  motivo          text NOT NULL DEFAULT 'lluvia_sobre_umbral',
  titulo          text NOT NULL,
  mensaje         text NOT NULL,
  lluvia_mm       numeric,
  umbral_mm_h     numeric,
  estado          text NOT NULL DEFAULT 'pendiente' CHECK (estado IN ('pendiente','enviada','descartada')),
  id_notificacion int REFERENCES notificaciones(id_notificacion),
  resuelta_por    int REFERENCES usuarios(id_usuario),
  creado_en       timestamptz NOT NULL DEFAULT now(),
  resuelta_en     timestamptz
);
