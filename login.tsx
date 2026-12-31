import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState, type FormEvent } from "react";
import { PanelSkeleton } from "@/components/account-gate";
import { Button, fieldClass } from "@/components/button";
import { GROK_PROVIDERS, authClient, authEnabled, signIn } from "@/lib/auth/client";
import { useCurrentUserState } from "@/lib/auth/use-current-user";
import { safeRedirect } from "@/lib/safe-redirect";

export const Route = createFileRoute("/login")({
  validateSearch: (search: Record<string, unknown>) => ({
    redirect: safeRedirect(search.redirect),
  }),
  component: LoginPage,
});

function LoginPage() {
  const { redirect } = Route.useSearch();
  const { user, isPending } = useCurrentUserState();
  const [mounted, setMounted] = useState(false);
  const [mode, setMode] = useState<"in" | "up">("in");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => setMounted(true), []);
  useEffect(() => {
    if (mounted && user) window.location.replace(redirect);
  }, [mounted, user, redirect]);

  if (!mounted || isPending || user) return <PanelSkeleton />;

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    setBusy(true);
    try {
      if (mode === "up") {
        const result = await authClient.signUp.email({
          name: name.trim(),
          email: email.trim(),
          password,
          callbackURL: redirect,
        });
        if (result.error) {
          setError(result.error.message ?? "No se ha podido crear la cuenta");
          setBusy(false);
          return;
        }
      } else {
        const result = await authClient.signIn.email({
          email: email.trim(),
          password,
          callbackURL: redirect,
        });
        if (result.error) {
          setError(result.error.message ?? "Correo o contraseña incorrectos");
          setBusy(false);
          return;
        }
      }
      window.location.assign(redirect);
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se ha podido iniciar sesión");
      setBusy(false);
    }
  }

  return (
    <main className="mx-auto grid max-w-md px-1 gap-6">
      <div>
        <h1 className="font-display text-4xl font-semibold">
          {mode === "up" ? "Crea tu cuenta" : "Entra en tu cuenta"}
        </h1>
        <p className="mt-2 text-sm text-muted">
          Así tus viajes y reservas se quedan guardados y solo tú puedes cambiarlos.
        </p>
      </div>

      {authEnabled ? (
        <>
          <form onSubmit={onSubmit} className="space-y-4 rounded-card border border-line bg-surface p-5">
            {mode === "up" && (
              <label className="block text-sm font-medium">
                Nombre
                <input
                  className={`${fieldClass} h-12`}
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  autoComplete="name"
                  minLength={2}
                  maxLength={60}
                  required
                />
              </label>
            )}
            <label className="block text-sm font-medium">
              Correo
              <input
                type="email"
                className={`${fieldClass} h-12`}
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                autoComplete="email"
                required
              />
            </label>
            <label className="block text-sm font-medium">
              Contraseña
              <input
                type="password"
                className={`${fieldClass} h-12`}
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                autoComplete={mode === "up" ? "new-password" : "current-password"}
                minLength={8}
                required
              />
            </label>
            {mode === "up" && <p className="text-xs text-muted">Mínimo 8 caracteres.</p>}
            {error && <p className="rounded-xl bg-clay-soft p-3 text-sm font-medium text-clay">{error}</p>}
            <Button type="submit" full disabled={busy}>
              {busy ? "Un momento…" : mode === "up" ? "Crear cuenta" : "Entrar"}
            </Button>
            <button
              type="button"
              className="w-full text-sm font-semibold text-pine"
              onClick={() => {
                setMode(mode === "up" ? "in" : "up");
                setError(null);
              }}
            >
              {mode === "up" ? "Ya tengo cuenta" : "Crear una cuenta nueva"}
            </button>
          </form>

          <div className="space-y-2">
            {GROK_PROVIDERS.map((provider) => (
              <Button
                key={provider.providerId}
                variant={provider.idp === "google" ? "primary" : "surface"}
                full
                onClick={() => {
                  setError(null);
                  void signIn(provider.providerId, { callbackURL: redirect }).catch((err: unknown) => {
                    setError(err instanceof Error ? err.message : "No se ha podido conectar");
                  });
                }}
              >
                Continuar con {provider.label}
              </Button>
            ))}
          </div>
        </>
      ) : (
        <p className="text-sm text-muted">El inicio de sesión no está disponible.</p>
      )}
    </main>
  );
}
