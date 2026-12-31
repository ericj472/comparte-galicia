import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState, type FormEvent } from "react";
import { AccountGate } from "@/components/account-gate";
import { Button, fieldClass } from "@/components/button";
import { MunicipalitySelect } from "@/components/municipality-select";
import { MAX_SEATS } from "@/lib/config";
import { todayMadrid } from "@/lib/dates";
import { createRide, getProfile } from "@/lib/rides.functions";
import { notifyRidePublished } from "@/lib/notifications";
import { useCurrentUser } from "@/lib/auth/use-current-user";

export const Route = createFileRoute("/publicar")({
  component: PublicarPage,
});

type FormState = {
  origin: string;
  destination: string;
  departureDate: string;
  departureTime: string;
  seatsTotal: string;
  driverName: string;
  driverPhone: string;
  carInfo: string;
  notes: string;
};

function PublicarPage() {
  return (
    <AccountGate redirect="/publicar">
      <PublishForm />
    </AccountGate>
  );
}

function PublishForm() {
  const navigate = useNavigate();
  const user = useCurrentUser();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [form, setForm] = useState<FormState>({
    origin: "Navia de Suarna",
    destination: "Lugo",
    departureDate: todayMadrid(),
    departureTime: "08:00",
    seatsTotal: "3",
    driverName: "",
    driverPhone: "",
    carInfo: "",
    notes: "",
  });

  useEffect(() => {
    if (!user?.id) return;
    let cancelled = false;
    getProfile()
      .then((profile) => {
        if (cancelled) return;
        setForm((current) => ({
          ...current,
          driverName: current.driverName || profile?.displayName || user.displayName || "",
          driverPhone: current.driverPhone || profile?.phone || "",
        }));
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [user?.id, user?.displayName]);

  function set<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const result = await createRide({
        data: { ...form, seatsTotal: Number(form.seatsTotal) },
      });
      if (!result.ok) {
        setError(result.error);
        setLoading(false);
        return;
      }
      notifyRidePublished();
      await navigate({ to: "/viaje/$id", params: { id: String(result.data.id) } });
    } catch {
      setError("No se ha podido publicar. Comprueba la sesión e inténtalo otra vez.");
      setLoading(false);
    }
  }

  return (
    <main className="mx-auto max-w-xl space-y-4">
      <div>
        <h1 className="font-display text-4xl font-semibold">Publicar viaje</h1>
        <p className="mt-2 text-sm text-muted">
          Publicar es gratis. El teléfono solo lo ven quienes reservan plaza, y queda guardado en tu cuenta para la
          próxima vez.
        </p>
      </div>
      <form onSubmit={onSubmit} className="space-y-4 rounded-card border border-line bg-surface p-4">
        <MunicipalitySelect label="Origen" value={form.origin} onChange={(value) => set("origin", value)} />
        <MunicipalitySelect label="Destino" value={form.destination} onChange={(value) => set("destination", value)} />
        <div className="grid grid-cols-2 gap-3">
          <label className="block text-sm font-medium">
            Fecha
            <input
              type="date"
              className={`${fieldClass} h-12`}
              min={todayMadrid()}
              value={form.departureDate}
              onChange={(event) => set("departureDate", event.target.value)}
              required
            />
          </label>
          <label className="block text-sm font-medium">
            Hora
            <input
              type="time"
              className={`${fieldClass} h-12`}
              value={form.departureTime}
              onChange={(event) => set("departureTime", event.target.value)}
              required
            />
          </label>
        </div>
        <label className="block text-sm font-medium">
          Plazas libres
          <select
            className={`${fieldClass} h-12`}
            value={form.seatsTotal}
            onChange={(event) => set("seatsTotal", event.target.value)}
          >
            {Array.from({ length: MAX_SEATS }, (_, index) => index + 1).map((n) => (
              <option key={n} value={n}>
                {n}
              </option>
            ))}
          </select>
        </label>
        <label className="block text-sm font-medium">
          Tu nombre
          <input
            className={`${fieldClass} h-12`}
            value={form.driverName}
            onChange={(event) => set("driverName", event.target.value)}
            maxLength={60}
            placeholder="Marta"
            required
          />
        </label>
        <label className="block text-sm font-medium">
          Tu teléfono
          <input
            type="tel"
            inputMode="tel"
            className={`${fieldClass} h-12`}
            value={form.driverPhone}
            onChange={(event) => set("driverPhone", event.target.value)}
            placeholder="600 123 456"
            required
          />
        </label>
        <label className="block text-sm font-medium">
          Coche (opcional)
          <input
            className={`${fieldClass} h-12`}
            value={form.carInfo}
            onChange={(event) => set("carInfo", event.target.value)}
            maxLength={80}
            placeholder="Seat Ibiza blanco"
          />
        </label>
        <label className="block text-sm font-medium">
          Notas (opcional)
          <textarea
            className={`${fieldClass} py-3`}
            value={form.notes}
            onChange={(event) => set("notes", event.target.value)}
            maxLength={300}
            rows={3}
            placeholder="Punto de recogida, equipaje…"
          />
        </label>
        {error && <p className="rounded-xl bg-clay-soft p-3 text-sm font-medium text-clay">{error}</p>}
        <Button type="submit" full disabled={loading}>
          {loading ? "Publicando…" : "Publicar viaje"}
        </Button>
      </form>
    </main>
  );
}
