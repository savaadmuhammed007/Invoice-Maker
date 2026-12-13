import {
  LayoutDashboard,
  FileText,
  FilePlus2,
  Building2,
  LogOut,
  Receipt,
  TrendingUp,
  ClipboardList,
  FileBadge2,
} from 'lucide-react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import { cn } from '@/lib/utils';
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarHeader,
  SidebarFooter,
  useSidebar,
} from '@/components/ui/sidebar';
import { useAuth } from '@/hooks/useAuth';
import { Button } from '@/components/ui/button';

const mainNavItems = [
  { title: 'Dashboard', url: '/dashboard', icon: LayoutDashboard, shortcut: 'G D' },
  { title: 'All Invoices', url: '/invoices', icon: FileText, shortcut: 'G I' },
  { title: 'Create Invoice', url: '/create-invoice', icon: FilePlus2, shortcut: 'C I' },
  { title: 'All Quotations', url: '/quotations', icon: ClipboardList, shortcut: 'G Q' },
  { title: 'Create Quotation', url: '/create-quotation', icon: FileBadge2, shortcut: 'C Q' },
  { title: 'Analytics', url: '/analytics', icon: TrendingUp, shortcut: 'G A' },
];

const settingsNavItems = [
  { title: 'Company Settings', url: '/settings', icon: Building2, shortcut: 'G S' },
];

export function AppSidebar() {
  const location = useLocation();
  const navigate = useNavigate();
  const { signOut } = useAuth();
  const { state } = useSidebar();
  const collapsed = state === 'collapsed';

  const handleSignOut = async () => {
    await signOut();
    navigate('/');
  };

  const isActive = (path: string) => location.pathname === path;

  return (
    <Sidebar collapsible="icon" className="border-r border-sidebar-border">
      <SidebarHeader className="p-4 border-b border-sidebar-border/60">
        <NavLink to="/dashboard" className="flex items-center gap-2.5 group">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary shadow-sm transition-transform duration-200 group-hover:scale-105 group-hover:-rotate-3">
            <Receipt className="h-4 w-4 text-primary-foreground" />
          </div>
          {!collapsed && (
            <div className="flex flex-col">
              <span className="text-base font-bold tracking-tight text-sidebar-foreground leading-none">
                InvoPilot
              </span>
              <span className="text-[10px] text-muted-foreground mt-0.5">
                Billing &amp; Quotes
              </span>
            </div>
          )}
        </NavLink>
      </SidebarHeader>

      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel>Workspace</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {mainNavItems.map((item) => (
                <SidebarMenuItem key={item.title}>
                  <SidebarMenuButton asChild tooltip={item.title}>
                    <NavLink
                      to={item.url}
                      className={cn(
                        'group flex items-center justify-between gap-2 rounded-lg px-3 py-2 transition-all duration-200',
                        isActive(item.url)
                          ? 'bg-sidebar-accent text-sidebar-accent-foreground font-medium shadow-sm'
                          : 'text-sidebar-foreground hover:bg-sidebar-accent/50 hover:translate-x-0.5'
                      )}
                    >
                      <span className="flex items-center gap-3 min-w-0">
                        <item.icon
                          className={cn(
                            'h-4 w-4 shrink-0 transition-transform duration-200 group-hover:scale-110',
                            isActive(item.url) && 'text-primary'
                          )}
                        />
                        {!collapsed && <span className="truncate">{item.title}</span>}
                      </span>
                      {!collapsed && (
                        <kbd className="hidden lg:inline-flex text-[10px] font-mono text-muted-foreground/70">
                          {item.shortcut}
                        </kbd>
                      )}
                    </NavLink>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        <SidebarGroup>
          <SidebarGroupLabel>Preferences</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {settingsNavItems.map((item) => (
                <SidebarMenuItem key={item.title}>
                  <SidebarMenuButton asChild tooltip={item.title}>
                    <NavLink
                      to={item.url}
                      className={cn(
                        'group flex items-center justify-between gap-2 rounded-lg px-3 py-2 transition-all duration-200',
                        isActive(item.url)
                          ? 'bg-sidebar-accent text-sidebar-accent-foreground font-medium shadow-sm'
                          : 'text-sidebar-foreground hover:bg-sidebar-accent/50 hover:translate-x-0.5'
                      )}
                    >
                      <span className="flex items-center gap-3 min-w-0">
                        <item.icon
                          className={cn(
                            'h-4 w-4 shrink-0 transition-transform duration-200 group-hover:scale-110',
                            isActive(item.url) && 'text-primary'
                          )}
                        />
                        {!collapsed && <span className="truncate">{item.title}</span>}
                      </span>
                      {!collapsed && (
                        <kbd className="hidden lg:inline-flex text-[10px] font-mono text-muted-foreground/70">
                          {item.shortcut}
                        </kbd>
                      )}
                    </NavLink>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>

      <SidebarFooter className="p-4 border-t border-sidebar-border/60">
        <Button
          variant="ghost"
          className={cn(
            'w-full justify-start gap-3 text-muted-foreground hover:text-foreground',
            collapsed && 'justify-center'
          )}
          onClick={handleSignOut}
        >
          <LogOut className="h-4 w-4" />
          {!collapsed && <span>Sign Out</span>}
        </Button>
      </SidebarFooter>
    </Sidebar>
  );
}
