"use client";

import { useState } from "react";
import type { Rol, UsuarioAdmin } from "@territorio/shared";
import { actualizarUsuarioAction, crearUsuarioAction } from "@/app/actions";

export function AdminUsuariosCliente({
  usuariosIniciales,
}: {
  usuariosIniciales: UsuarioAdmin[];
}) {
  const [usuarios, setUsuarios] = useState<UsuarioAdmin[]>(usuariosIniciales);
  const [filtroRol, setFiltroRol] = useState<string>("");
  const [mensaje, setMensaje] = useState<string | null>(null);

  const [nombre, setNombre] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [rolNuevo, setRolNuevo] = useState<"funcionario" | "admin">("funcionario");
  const [creando, setCreando] = useState(false);

  const [hogaresDraft, setHogaresDraft] = useState<Record<number, string>>(() =>
    Object.fromEntries(usuariosIniciales.map((u) => [u.id, u.id_hogar ?? ""]))
  );

  const visibles = filtroRol ? usuarios.filter((u) => u.rol === filtroRol) : usuarios;

  async function handleCrear(e: React.FormEvent) {
    e.preventDefault();
    setCreando(true);
    setMensaje(null);
    try {
      const creado = await crearUsuarioAction({
        nombre,
        email,
        password,
        rol: rolNuevo,
      });
      const conDatos: UsuarioAdmin = {
        ...creado,
        id: creado.id || Date.now(),
        nombre,
        email,
        rol: rolNuevo,
        activo: true,
      };
      setUsuarios((prev) => [conDatos, ...prev]);
      setNombre("");
      setEmail("");
      setPassword("");
      setMensaje(`Cuenta ${rolNuevo} creada para ${email}.`);
    } catch (err) {
      setMensaje(err instanceof Error ? err.message : "No fue posible crear el usuario.");
    } finally {
      setCreando(false);
    }
  }

  async function handleActualizar(
    id: number,
    cambios: { rol?: Rol; activo?: boolean; id_hogar?: string | null }
  ) {
    setMensaje(null);
    try {
      await actualizarUsuarioAction(id, cambios);
      setUsuarios((prev) =>
        prev.map((u) => (u.id === id ? { ...u, ...cambios } : u))
      );
      setMensaje("Usuario actualizado correctamente.");
    } catch (err) {
      setMensaje(err instanceof Error ? err.message : "Error al actualizar usuario.");
    }
  }

  return (
    <div className="space-y-8">
      <section className="rounded-lg border border-marca-grisClaro bg-marca-blanco p-6 shadow-sm">
        <h2 className="text-xl font-extrabold text-marca-azul">
          Crear cuenta de funcionario o administrador
        </h2>

        <form onSubmit={handleCrear} className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-5">
          <input
            type="text"
            required
            value={nombre}
            onChange={(e) => setNombre(e.target.value)}
            placeholder="Nombre completo"
            className="rounded-md border border-marca-grisClaro px-3 py-2 text-sm text-marca-azul"
          />
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="correo@alcaldia.gov.co"
            className="rounded-md border border-marca-grisClaro px-3 py-2 text-sm text-marca-azul"
          />
          <input
            type="password"
            required
            minLength={6}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Contraseña inicial"
            className="rounded-md border border-marca-grisClaro px-3 py-2 text-sm text-marca-azul"
          />
          <select
            value={rolNuevo}
            onChange={(e) => setRolNuevo(e.target.value as "funcionario" | "admin")}
            className="rounded-md border border-marca-grisClaro bg-marca-blanco px-3 py-2 text-sm font-semibold text-marca-azul"
          >
            <option value="funcionario">Funcionario</option>
            <option value="admin">Administrador</option>
          </select>
          <button
            type="submit"
            disabled={creando}
            className="rounded-md bg-marca-azul px-4 py-2 text-sm font-semibold text-marca-blanco hover:opacity-95 disabled:opacity-60"
          >
            {creando ? "Creando..." : "Crear usuario"}
          </button>
        </form>
      </section>

      {mensaje && (
        <div className="rounded-md border border-riesgo-bajo bg-riesgo-bajo/10 px-4 py-3 text-sm font-bold text-riesgo-bajo">
          {mensaje}
        </div>
      )}

      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-xl font-extrabold text-marca-azul">
            Usuarios registrados ({visibles.length})
          </h2>
          <select
            value={filtroRol}
            onChange={(e) => setFiltroRol(e.target.value)}
            aria-label="Filtrar por rol"
            className="rounded-md border border-marca-grisClaro bg-marca-blanco px-3 py-2 text-sm font-semibold text-marca-azul"
          >
            <option value="">Todos los roles</option>
            <option value="admin">Admin</option>
            <option value="funcionario">Funcionario</option>
            <option value="ciudadano">Ciudadano</option>
          </select>
        </div>

        <div className="overflow-x-auto rounded-lg border border-marca-grisClaro bg-marca-blanco shadow-sm">
          <table className="min-w-full divide-y divide-marca-grisClaro text-left text-sm">
            <thead className="bg-marca-azul text-marca-blanco">
              <tr>
                <th className="px-4 py-3 font-bold">Usuario</th>
                <th className="px-4 py-3 font-bold">Rol</th>
                <th className="px-4 py-3 font-bold">Vincular hogar (ciudadano)</th>
                <th className="px-4 py-3 font-bold">Estado</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-marca-grisClaro/70">
              {visibles.map((u) => (
                <tr key={u.id} className={!u.activo ? "bg-marca-grisClaro/25 opacity-75" : ""}>
                  <td className="px-4 py-3">
                    <div className="font-bold text-marca-azul">{u.nombre ?? "Sin nombre"}</div>
                    <div className="text-xs text-marca-gris">{u.email}</div>
                  </td>

                  <td className="px-4 py-3">
                    <select
                      value={u.rol}
                      onChange={(e) =>
                        void handleActualizar(u.id, {
                          rol: e.target.value as Rol,
                          id_hogar: e.target.value === "ciudadano" ? u.id_hogar : null,
                        })
                      }
                      className="rounded-sm border border-marca-grisClaro bg-marca-blanco px-2.5 py-1 text-sm font-semibold text-marca-azul"
                    >
                      <option value="ciudadano">ciudadano</option>
                      <option value="funcionario">funcionario</option>
                      <option value="admin">admin</option>
                    </select>
                  </td>

                  <td className="px-4 py-3">
                    {u.rol === "ciudadano" ? (
                      <div className="flex items-center gap-2">
                        <input
                          type="text"
                          value={hogaresDraft[u.id] ?? ""}
                          onChange={(e) =>
                            setHogaresDraft((prev) => ({
                              ...prev,
                              [u.id]: e.target.value,
                            }))
                          }
                          placeholder="Ej. HOG-00007"
                          className="w-32 rounded-sm border border-marca-grisClaro px-2 py-1 text-xs text-marca-azul"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            void handleActualizar(u.id, {
                              id_hogar: (hogaresDraft[u.id] ?? "").trim() || null,
                            })
                          }
                          className="rounded-sm bg-marca-azul px-2.5 py-1 text-xs font-semibold text-marca-blanco"
                        >
                          Vincular
                        </button>
                      </div>
                    ) : (
                      <span className="text-xs text-marca-gris">Solo aplica a ciudadanos</span>
                    )}
                  </td>

                  <td className="px-4 py-3">
                    <button
                      type="button"
                      onClick={() => void handleActualizar(u.id, { activo: !u.activo })}
                      className={`rounded-sm px-3 py-1 text-xs font-bold ${
                        u.activo
                          ? "bg-riesgo-bajo text-marca-blanco"
                          : "bg-marca-gris text-marca-blanco"
                      }`}
                    >
                      {u.activo ? "Activo · Desactivar" : "Inactivo · Activar"}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
