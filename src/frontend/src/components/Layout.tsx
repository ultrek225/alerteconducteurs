import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/useAuth";
import { useMember } from "@/hooks/useMember";
import { cn } from "@/lib/utils";
import {
  MEMBER_STATUS_BADGE_VARIANT,
  MEMBER_STATUS_LABELS,
  MemberStatus,
} from "@/types";
import { Link, useRouterState } from "@tanstack/react-router";
import {
  Home,
  LayoutDashboard,
  Loader2,
  LogIn,
  LogOut,
  MessageSquare,
  Search,
  Shield,
} from "lucide-react";

type NavItem = {
  label: string;
  to: string;
  icon: typeof Home;
  show: boolean;
  ocid: string;
};

function useNavItems(): NavItem[] {
  const { isAdmin } = useAuth();
  const { status } = useMember();
  const isApproved = status === MemberStatus.approved;
  return [
    { label: "Accueil", to: "/", icon: Home, show: true, ocid: "nav.home" },
    {
      label: "Tableau de bord",
      to: "/tableau-de-bord",
      icon: LayoutDashboard,
      show: isApproved,
      ocid: "nav.dashboard",
    },
    {
      label: "Recherche",
      to: "/recherche",
      icon: Search,
      show: true,
      ocid: "nav.search",
    },
    {
      label: "Messages",
      to: "/messages",
      icon: MessageSquare,
      show: true,
      ocid: "nav.messages",
    },
    {
      label: "Admin",
      to: "/admin",
      icon: Shield,
      show: isAdmin,
      ocid: "nav.admin",
    },
  ].filter((item) => item.show);
}

function ConnectionStatus() {
  const { isAuthenticated, isInitializing, isLoggingIn, login, clear } =
    useAuth();
  const { status } = useMember();

  if (isInitializing || isLoggingIn) {
    return (
      <div className="flex items-center gap-2 text-muted-foreground text-sm">
        <Loader2 className="size-4 animate-spin" aria-hidden />
        <span className="hidden sm:inline">Connexion…</span>
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <Button
        size="sm"
        variant="outline"
        onClick={login}
        data-ocid="header.login_button"
      >
        <LogIn className="size-4" aria-hidden />
        <span className="hidden sm:inline">Se connecter</span>
      </Button>
    );
  }

  return (
    <div className="flex items-center gap-2">
      {status && (
        <Badge
          variant={MEMBER_STATUS_BADGE_VARIANT[status as MemberStatus]}
          className="hidden sm:inline-flex"
        >
          {MEMBER_STATUS_LABELS[status as MemberStatus]}
        </Badge>
      )}
      <Button
        size="sm"
        variant="ghost"
        onClick={clear}
        data-ocid="header.logout_button"
      >
        <LogOut className="size-4" aria-hidden />
        <span className="hidden sm:inline">Déconnexion</span>
      </Button>
    </div>
  );
}

function BottomNav({ items }: { items: NavItem[] }) {
  const router = useRouterState();
  const currentPath = router.location.pathname;

  return (
    <nav
      className="fixed bottom-0 inset-x-0 z-50 bg-card border-t shadow-elevated"
      aria-label="Navigation principale"
      data-ocid="nav.bottom"
    >
      <div className="mx-auto max-w-md flex items-stretch justify-around">
        {items.map((item) => {
          const active =
            item.to === "/"
              ? currentPath === "/"
              : currentPath === item.to ||
                currentPath.startsWith(`${item.to}/`);
          const Icon = item.icon;
          return (
            <Link
              key={item.to}
              to={item.to}
              className={cn(
                "flex flex-1 flex-col items-center justify-center gap-1 py-2.5 text-xs font-medium transition-smooth min-h-[44px]",
                active
                  ? "text-accent"
                  : "text-muted-foreground hover:text-foreground",
              )}
              data-ocid={item.ocid}
              aria-current={active ? "page" : undefined}
            >
              <Icon className="size-5" aria-hidden />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}

export function Layout({ children }: { children: React.ReactNode }) {
  const navItems = useNavItems();

  return (
    <div className="min-h-dvh flex flex-col bg-background">
      <header
        className="sticky top-0 z-40 bg-card border-b shadow-subtle"
        data-ocid="header"
      >
        <div className="mx-auto max-w-md flex items-center justify-between px-4 h-14">
          <Link
            to="/"
            className="flex items-center gap-2"
            data-ocid="header.logo"
          >
            <span className="flex size-8 items-center justify-center rounded-md gradient-primary text-primary-foreground font-display font-bold">
              S
            </span>
            <span className="font-display font-semibold text-foreground">
              Signal Bleu
            </span>
          </Link>
          <ConnectionStatus />
        </div>
      </header>

      <main
        className="flex-1 mx-auto w-full max-w-md px-4 pb-24 pt-4"
        data-ocid="main"
      >
        {children}
      </main>

      <BottomNav items={navItems} />

      <footer className="mx-auto max-w-md w-full px-4 py-4 text-center text-xs text-muted-foreground">
        © {new Date().getFullYear()}. Construit avec{" "}
        <a
          href={`https://caffeine.ai?utm_source=caffeine-footer&utm_medium=referral&utm_content=${encodeURIComponent(
            typeof window !== "undefined"
              ? window.location.hostname
              : "signal-bleu",
          )}`}
          className="underline hover:text-foreground transition-smooth"
          target="_blank"
          rel="noreferrer"
        >
          caffeine.ai
        </a>
      </footer>
    </div>
  );
}
