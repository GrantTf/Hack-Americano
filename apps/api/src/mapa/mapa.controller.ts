import { Controller } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';

// Dueño: Sergio. /mapa/* y /zonas (GeoJSON EPSG:4326). Usa PrismaService + $queryRaw para PostGIS.
@ApiTags('mapa')
@Controller()
export class MapaController {}
