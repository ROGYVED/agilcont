## Banco de dados

- O banco é um projeto Supabase próprio, montado manualmente com os scripts de `banco/` (ver README).
- Mudanças de esquema: crie um novo arquivo numerado em `banco/` (e a migração equivalente em `drizzle/migrations/`), nunca edite um script já aplicado.
- Toda tabela de negócio tem `escritorio_id`, RLS forçado e teste em `banco/03_teste_seguranca.sql`.
- O front usa só a chave pública do Supabase; nenhuma chave secreta no código do navegador.

## Project rules (ÁgilConte)

- Screens read data only through `src/services/` (never import `src/mocks/` from routes) — lets the mock be swapped for a real backend without touching screens.
- App pages live under the pathless `_sistema` layout (sidebar, top bar, mobile bottom nav); access pages (`login.*`, `esqueci-senha`, `convite.$token`) render `LayoutAcesso` — keeps the shell mounted across navigation.
- Every 3D scene goes through `Cena3D` (lazy import, gradient while loading, static SVG under prefers-reduced-motion, `simples` mode on mobile/weak devices) — guarantees the fallback rules in one place.
- Session and role come from the database (`carregarSessao()` in `src/services/banco.ts`); `permissoesDe()` in `src/contexts/papel.tsx` is the single source for who sees approve/undeclared-revenue/edit/audit controls.
- Real data goes through `src/services/banco.ts`; `src/services/index.ts` still serves demo data for diagnósticos, regras, relatório and assistente (marked with `FaixaDemonstracao`).
- Access redirects (login, 2FA, primeiro acesso) live in `destinoAcesso()` in `src/lib/acesso.ts`.
