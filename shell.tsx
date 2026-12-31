import { Link, useRouterState } from "@tanstack/react-router";
import { CarFront, Plus, Search, Ticket, User } from "lucide-react";
import type { ReactNode } from "react";
import { AccountChip } from "@/components/account-chip";
import { APP_NAME, FEE_LABEL } from "@/lib/config";
import { EMPTY_SEARCH } from "@/lib/validation";
import { useCurrentUserState } from "@/lib/auth/use-current-user";

const NAV = [
  { to: "/", label: "Buscar", icon: Search },
  { to: "/publicar", label: "Publicar", icon: Plus },
  { to: "/mis-viajes", label: "Mis viajes", icon: Ticket },
] as const;

export function Shell({ children }: { children: ReactNode }) {
  const path = useRouterState({ select: (state) => state.location.pathname });
  const { user } = useCurrentUserState();

  return (
    <div className="min-h-screen bg-bg text-ink">
      <header className="sticky top-0 z-20 border-b border-line bg-surface/95 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-5xl items-center justify-between gap-3 px-4">
          <Link to="/" search={EMPTY_SEARCH} className="flex min-w-0 items-center gap-2">
            <span className="grid size-9 shrink-0 place-items-center rounded-full bg-pine text-foam">
              <CarFront className="size-4" aria-hidden="true" />
            </span>
            <span className="truncate font-display text-lg font-semibold tracking-tight">{APP_NAME}</span>
          </Link>
          <nav className="hidden items-center gap-1 sm:flex" aria-label="Principal">
            <Link
              to="/"
              search={EMPTY_SEARCH}
              className={navClass(path === "/")}
            >
              Buscar
            </Link>
            <Link to="/publicar" className={navClass(path.startsWith("/publicar"))}>
              Publicar
            </Link>
            <Link to="/mis-viajes" className={navClass(path.startsWith("/mis-viajes"))}>
              Mis viajes
            </Link>
          </nav>
          <AccountChip />
        </div>
      </header>

      <div className="mx-auto w-full max-w-5xl px-4 pt-6 pb-28 sm:pb-12">{children}</div>

      <footer className="mx-auto hidden max-w-5xl px-4 pb-10 text-sm text-muted sm:block">
        <p>Viajes gratis entre usuarios. Cada reserva incluye una tarifa de servicio de {FEE_LABEL}.</p>
      </footer>

      <nav className="fixed inset-x-0 bottom-0 z-20 border-t border-line bg-surface sm:hidden" aria-label="Principal">
        <ul className="mx-auto grid max-w-lg grid-cols-4">
          {NAV.map((item) => {
            const active = item.to === "/" ? path === "/" : path.startsWith(item.to);
            const Icon = item.icon;
            return (
              <li key={item.to}>
                <Link
                  to={item.to}
                  search={item.to === "/" ? EMPTY_SEARCH : undefined}
                  className={`flex h-16 flex-col items-center justify-center gap-1 text-xs font-semibold ${
                    active ? "text-pine" : "text-muted"
                  }`}
                >
                  <Icon className="size-5" aria-hidden="true" />
                  {item.label}
                </Link>
              </li>
            );
          })}
          <li>
            <Link
              to="/login"
              search={{ redirect: path }}
              className={`flex h-16 flex-col items-center justify-center gap-1 text-xs font-semibold ${
                path.startsWith("/login") ? "text-pine" : "text-muted"
              }`}
            >
              <User className="size-5" aria-hidden="true" />
              {user ? "Cuenta" : "Entrar"}
            </Link>
          </li>
        </ul>
      </nav>
    </div>
  );
}

function navClass(active: boolean) {
  return `inline-flex h-11 items-center rounded-full px-3 text-sm font-semibold ${
    active ? "bg-pine-soft text-pine-deep" : "text-muted hover:text-ink"
  }`;
}
