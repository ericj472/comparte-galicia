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
      {/* Form and Google button continue in full file */}
    </main>
  );
}
