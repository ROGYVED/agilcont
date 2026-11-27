import { useQueryClient } from "@tanstack/react-query";
import { useNavigate, useRouter } from "@tanstack/react-router";
import { qSessao } from "@/contexts/papel";
import { destinoDaSessao } from "@/services";

/** Recarrega a sessão e leva o usuário à próxima etapa de acesso (2FA, primeiro acesso ou Painel). */
export function useSeguirAcesso() {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const router = useRouter();
  return async (voltarPara?: string) => {
    await queryClient.invalidateQueries({ queryKey: ["sessao"] });
    const sessao = await queryClient.fetchQuery({ ...qSessao, staleTime: 0 });
    const destino = destinoDaSessao(sessao);
    if (voltarPara?.startsWith("/convite/") && destino !== "/login/2fa") {
      router.history.push(voltarPara);
      return sessao;
    }
    await navigate({ to: destino ?? "/painel" });
    return sessao;
  };
}

/** Aceita apenas caminhos internos simples. */
export const caminhoSeguro = (v: unknown) =>
  typeof v === "string" && /^\/[a-zA-Z0-9/_-]*$/.test(v) ? v : undefined;
