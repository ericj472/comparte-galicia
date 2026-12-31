import { Link } from "@tanstack/react-router";
import { useEffect, useState, useSyncExternalStore } from "react";
import { authEnabled, signOut } from "@/lib/auth/client";
import { hasGateSessionMarker } from "@/lib/auth/gate-session-marker";
import { useCurrentUserState } from "@/lib/auth/use-current-user";

const subscribe = () => () => {};

export function AccountChip() {
  const { user, isPending } = useCurrentUserState();
  const [mounted, setMounted] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const gateSession = useSyncExternalStore(subscribe, hasGateSessionMarker, () => false);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted || isPending) {
    return <div className="h-11 w-24 animate-pulse rounded-full bg-line" aria-hidden="true" />;
  }

  if (!user) {
    return (
      <Link
        to="/login"
        search={{ redirect: "/" }}
        className="inline-flex h-11 items-center rounded-full bg-pine px-4 text-sm font-semibold text-foam"
      >
        Entrar
      </Link>
    );
  }

  const label = user.displayName ?? user.primaryEmail ?? "Cuenta";
  const initial = label.charAt(0).toUpperCase();

  return (
    <div className="flex items-center gap-2">
      <Link
        to="/login"
        search={{ redirect: "/" }}
        className="flex items-center gap-2 rounded-full hover:bg-line/50 px-1 py-1"
      >
        {user.profileImageUrl ? (
          <img src={user.profileImageUrl} alt="" className="size-9 rounded-full object-cover" />
        ) : (
          <span className="grid size-9 place-items-center rounded-full bg-pine-soft text-sm font-semibold text-pine-deep">
            {initial}
          </span>
        )}
        <span className="hidden max-w-32 truncate text-sm font-medium sm:inline">{label}</span>
      </Link>
      {authEnabled && !gateSession && (
        <button
          type="button"
          disabled={signingOut}
          onClick={() => {
            setSigningOut(true);
            void signOut().catch(() => setSigningOut(false));
          }}
          className="inline-flex h-11 items-center text-sm font-semibold text-muted underline-offset-4 hover:text-ink hover:underline disabled:cursor-wait"
        >
          {signingOut ? "Saliendo…" : "Salir"}
        </button>
      )}
    </div>
  );
}
