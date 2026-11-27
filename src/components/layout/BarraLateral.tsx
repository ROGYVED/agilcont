import { Link, useRouterState } from "@tanstack/react-router";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from "@/components/ui/sidebar";
import { Logo } from "@/components/agil";
import { itensMenu, ativo } from "./navegacao";

export function BarraLateral() {
  const { state } = useSidebar();
  const recolhida = state === "collapsed";
  const caminho = useRouterState({ select: (r) => r.location.pathname });
  return (
    <Sidebar collapsible="icon">
      <SidebarHeader className="h-16 justify-center px-3">
        <Link to="/painel" aria-label="ÁgilConte — Painel">
          <Logo compacto={recolhida} />
        </Link>
      </SidebarHeader>
      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupContent>
            <SidebarMenu className="gap-1">
              {itensMenu.map((item) => (
                <SidebarMenuItem key={item.url}>
                  <SidebarMenuButton
                    asChild
                    isActive={ativo(caminho, item.url)}
                    tooltip={item.titulo}
                    className="h-10 data-[active=true]:font-semibold"
                  >
                    <Link to={item.url}>
                      <item.icone strokeWidth={1.75} />
                      <span>{item.titulo}</span>
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
      {!recolhida && (
        <SidebarFooter>
          <p className="px-2 pb-2 text-xs text-muted-foreground">
            Diagnósticos e regras em demonstração
          </p>
        </SidebarFooter>
      )}
    </Sidebar>
  );
}
