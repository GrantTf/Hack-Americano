import { redirect } from "next/navigation";

// Los reportes con foto y GPS se hacen desde la app móvil. La web solo los revisa (admin).
export default function ReportarPage() {
  redirect("/");
}
