import { useRouter } from "@tanstack/react-router";
import { EstadoErro } from "./Estados";
export function ErroRota() {
  const router = useRouter();
  return <EstadoErro onTentar={() => router.invalidate()} />;
}
