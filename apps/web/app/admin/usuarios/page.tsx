import { obtenerApi } from "@/lib/api";
import { obtenerTokenServidor } from "@/lib/sesion";
import { AdminUsuariosCliente } from "./AdminUsuariosCliente";
import { SolicitudesHogar } from "./SolicitudesHogar";

export default async function AdminUsuariosPage() {
  const token = await obtenerTokenServidor();
  const api = obtenerApi(token);
  const [pagina, solicitudes] = await Promise.all([
    api.usuarios({ por_pagina: 100 }),
    api.solicitudesHogar("pendiente").catch(() => []),
  ]);

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6">
      <header className="space-y-1">
        <h1 className="text-3xl font-black text-marca-azul">Administración de usuarios</h1>
        <p className="text-base text-marca-gris">
          Crea cuentas de funcionarios, gestiona roles y vincula ciudadanos verificados con su
          código de hogar.
        </p>
      </header>

      <SolicitudesHogar iniciales={solicitudes} />

      <AdminUsuariosCliente usuariosIniciales={pagina.datos} />
    </div>
  );
}
