import { Link } from "@tanstack/react-router";
import { useEffect, useState, type ReactNode } from "react";
import { SignInGate } from "@/lib/auth/gates";
import { useCurrentUserState } from "@/lib/auth/use-current-user";

export function AccountGate({
  children,
  redirect,
}: {
  children: ReactNode;
  redirect: string;
}) {
  const { isPending } = useCurrentUserState();
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  if (!mounted || isPending) return <PanelSkeleton />;

  return (
    <SignInGate
      fallback={
        <section className="rounded-card border border-line bg-surface p-6">
          <h2 className="font-display text-2xl font-semibold">Entra para guardar tus datos</h2>
          <p className="mt-2 text-sm text-muted">
            Los viajes, las reservas y tu teléfono quedan ligados a tu cuenta. Sin sesión no se publican ni se
            reservan plazas.
          </p>
          <Link
            to="/login"
            search={{ redirect }}
            className="mt-5 inline-flex h-12 items-center rounded-full bg-pine px-5 text-sm font-semibold text-foam"
          >
            Iniciar sesión
          </Link>
        </section>
      }
    >
      {children}
    </SignInGate>
  );
}

export function PanelSkeleton() {
  return (
    <div className="space-y-3" aria-hidden="true">
      <div className="h-28 animate-pulse rounded-card bg-line" />
      <div className="h-28 animate-pulse rounded-card bg-line" />
    </div>
  );
}
