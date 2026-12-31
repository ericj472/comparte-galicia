import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Button } from "@/components/button";
import { FEE_LABEL } from "@/lib/config";
import { formatRideDate } from "@/lib/dates";
import { formatEuros } from "@/lib/format";

export const Route = createFileRoute("/admin")({
  component: AdminPage,
});

type PendingBooking = {
  id: number;
  passengerName: string;
  seats: number;
  feeCents: number;
  origin: string;
  destination: string;
  departureDate: string;
  departureTime: string;
  driverName: string;
};

function AdminPage() {
  const [password, setPassword] = useState("");
  const [authenticated, setAuthenticated] = useState(false);
  const [bookings, setBookings] = useState<PendingBooking[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function loadPending() {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/pending");
      if (!res.ok) throw new Error();
      const data = await res.json();
      setBookings(data.bookings ?? []);
    } catch {
      setError("No se han podido cargar las reservas");
    }
    setLoading(false);
  }

  useEffect(() => {
    if (authenticated) void loadPending();
  }, [authenticated]);

  async function confirm(id: number) {
    const res = await fetch("/api/admin/confirm", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id }),
    });
    if (res.ok) {
      setBookings((prev) => prev.filter((b) => b.id !== id));
    }
  }

  async function login() {
    setError(null);
    const res = await fetch("/api/admin/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ password }),
    });
    if (res.ok) {
      setAuthenticated(true);
    } else {
      setError("Contraseña incorrecta");
    }
  }

  if (!authenticated) {
    return (
      <main className="mx-auto max-w-md space-y-4 p-6">
        <h1 className="font-display text-3xl font-semibold">Administración</h1>
        <p className="text-sm text-muted">Introduce la contraseña de administrador</p>
        <input
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className="w-full rounded-xl border border-line px-4 py-3"
          placeholder="Contraseña"
          onKeyDown={(e) => e.key === "Enter" && void login()}
        />
        <Button full onClick={() => void login()}>
          Entrar
        </Button>
        {error && <p className="text-sm text-clay">{error}</p>}
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-2xl space-y-4 p-6">
      <h1 className="font-display text-3xl font-semibold">Reservas pendientes</h1>
      <p className="text-sm text-muted">Marca como pagadas las reservas cuyo Bizum te ha llegado.</p>

      {loading && <p>Cargando…</p>}
      {!loading && bookings.length === 0 && (
        <p className="text-sm text-muted">No hay reservas pendientes de pago.</p>
      )}

      <div className="space-y-3">
        {bookings.map((b) => (
          <section key={b.id} className="rounded-card border border-line bg-surface p-4">
            <p className="text-xs font-semibold text-pine uppercase">
              Reserva nº {b.id} · {FEE_LABEL}
            </p>
            <h2 className="mt-1 font-semibold">
              {b.origin} → {b.destination}
            </h2>
            <p className="text-sm text-muted">
              {formatRideDate(b.departureDate)} · {b.departureTime} · {b.seats} plaza(s)
            </p>
            <p className="text-sm">
              Pasajero: <strong>{b.passengerName}</strong> · Conductor: {b.driverName}
            </p>
            <p className="text-sm text-muted">Importe: {formatEuros(b.feeCents)}</p>
            <Button className="mt-3" onClick={() => void confirm(b.id)}>
              Marcar como pagado
            </Button>
          </section>
        ))}
      </div>
    </main>
  );
}
