import { obtenerApi } from "@/lib/api";
import { RegistroForm } from "./RegistroForm";

export default async function RegistroPage() {
  const zonas = await obtenerApi().zonas();
  return <RegistroForm zonas={zonas} />;
}
