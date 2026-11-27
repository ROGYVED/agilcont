revoke execute on function public.auditar_alteracao(), public.auditoria_encadear(), public.criar_perfil(),
  public.membros_proteger(), public.auditoria_imutavel(), public.bloquear_troca_escritorio(),
  public.tocar_atualizado_em() from authenticated, anon, public;
revoke execute on function public.auditoria_hash(text, uuid, bigint, timestamptz, uuid, text, text, text, uuid, jsonb)
  from authenticated, anon, public;
create index empresas_responsavel_idx on public.empresas (escritorio_id, responsavel_id);
create index estabelecimentos_empresa_escritorio_idx on public.estabelecimentos (empresa_id, escritorio_id);