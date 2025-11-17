import {
  LayoutDashboard,
  Bot,
  Phone,
  Puzzle,
  Database,
  User,
  Wallet,
  LogOut,
  BarChart3,
} from "lucide-react";
import { Link, useLocation } from "wouter";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/components/ui/sidebar";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useQuery } from "@tanstack/react-query";
import type { Organization } from "@shared/schema";

const menuSections = [
  {
    label: "CREATE",
    items: [
      {
        title: "Agents",
        url: "/agents",
        icon: Bot,
      },
      {
        title: "Intégrations",
        url: "/integrations",
        icon: Puzzle,
      },
    ],
  },
  {
    label: "DEPLOY",
    items: [
      {
        title: "Numéros",
        url: "/numbers",
        icon: Phone,
      },
    ],
  },
  {
    label: "MONITOR",
    items: [
      {
        title: "Dashboard",
        url: "/",
        icon: LayoutDashboard,
      },
      {
        title: "Centre de données",
        url: "/data-center",
        icon: Database,
      },
    ],
  },
  {
    label: "ACCOUNT",
    items: [
      {
        title: "Compte",
        url: "/account",
        icon: User,
      },
      {
        title: "Balance",
        url: "/balance",
        icon: Wallet,
      },
    ],
  },
];

export function AppSidebar() {
  const [location] = useLocation();
  
  const { data: organization } = useQuery<Organization>({
    queryKey: ["/api/organization"],
  });

  return (
    <Sidebar>
      <SidebarHeader className="p-4 border-b border-sidebar-border">
        <div className="flex items-center gap-2">
          <div className="flex items-center justify-center w-8 h-8 rounded-md bg-primary">
            <Bot className="w-5 h-5 text-primary-foreground" />
          </div>
          <div className="flex flex-col">
            <span className="text-sm font-semibold text-sidebar-foreground">MGX Voice AI</span>
            <span className="text-xs text-muted-foreground">Agents vocaux</span>
          </div>
        </div>
      </SidebarHeader>

      <SidebarContent className="p-2">
        {menuSections.map((section) => (
          <SidebarGroup key={section.label}>
            <SidebarGroupLabel className="text-xs font-semibold text-muted-foreground px-2 mb-1">
              {section.label}
            </SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu>
                {section.items.map((item) => (
                  <SidebarMenuItem key={item.title}>
                    <SidebarMenuButton
                      asChild
                      isActive={location === item.url}
                      data-testid={`nav-${item.title.toLowerCase().replace(/\s+/g, '-')}`}
                    >
                      <Link href={item.url}>
                        <item.icon className="w-4 h-4" />
                        <span>{item.title}</span>
                      </Link>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                ))}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        ))}
      </SidebarContent>

      <SidebarFooter className="p-4 border-t border-sidebar-border">
        <div className="flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <span className="text-xs text-muted-foreground">Solde actuel</span>
            <Badge variant="secondary" className="font-mono text-xs" data-testid="sidebar-balance">
              {organization?.balance?.toFixed(2) ?? "0.00"} €
            </Badge>
          </div>
          <Button
            variant="ghost"
            size="sm"
            className="w-full justify-start"
            onClick={() => window.location.href = "/api/logout"}
            data-testid="button-logout"
          >
            <LogOut className="w-4 h-4" />
            <span>Déconnexion</span>
          </Button>
        </div>
      </SidebarFooter>
    </Sidebar>
  );
}
