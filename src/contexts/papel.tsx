import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import type { Papel } from "@/mocks/tipos";
import { carregarSessao, type Sessao } from "@/services/banco";

export const rotulosPapel: Record<Papel, string> = {
  administrador: "Administrador",
  contador: "Contador responsável",
  analista: "Analista",
  leitura: "Somente leitura",
};

/** Regras de permissão por papel — fonte única, alimentada pelo papel real do banco. */
export function permissoesDe(papel: Papel) {
  const responsavel = papel === "administrador" || papel === "contador";
  return {
    podeAprovar: responsavel,
    verNaoDeclarado: responsavel,
    verRegularizacao: responsavel,
    verAuditoria: responsavel,
    podeEditar: papel !== "leitura",
    podeExcluirEmpresa: papel === "administrador",
    gerenciarMembros: papel === "administrador",
  };
}

export const qSessao = queryOptions({
  queryKey: ["sessao"],
  queryFn: carregarSessao,
  staleTime: 60_000,
});

/** Sessão real (usuário, escritório atual, papel, nível aal). Só dentro de `_sistema`. */
export function useSessao(): Sessao & { atual: NonNullable<Sessao["atual"]> } {
  const { data } = useSuspenseQuery(qSessao);
  if (!data?.atual) throw new Error("Sessão sem escritório");
  return data as Sessao & { atual: NonNullable<Sessao["atual"]> };
}

export function usePapel() {
  const s = useSessao();
  const papel = s.atual.papel;
  return { papel, permissoes: permissoesDe(papel) };
}
