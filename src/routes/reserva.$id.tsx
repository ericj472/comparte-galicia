import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { AccountGate } from "@/components/account-gate";
import { Button } from "@/components/button";
import { BIZUM_PHONE, FEE_LABEL } from "@/lib/config";
import { formatRideDate } from "@/lib/dates";
import { formatEuros, formatPhone } from "@/lib/format";
import { cancelBooking, getBooking, type BookingView as BookingRecord } from "@/lib/rides.functions";
import { useCurrentUser } from "@/lib/auth/use-current-user";
import { EMPTY_SEARCH } from "@/lib/validation";

export const Route = createFileRoute("/reserva/$id")({
  component: ReservaPage,
});

function ReservaPage() {
  const { id } = Route.useParams();
  return (
    <AccountGate redirect={`/reserva/${id}`}>
      <BookingView id={Number(id)} />
    </AccountGate>
  );
}

function BookingView({ id }: { id: number }) {
  const navigate = useNavigate();
  const user = useCurrentUser();
  const [booking, setBooking] = useState<BookingRecord | null | undefined>(undefined);
  const [error, setError] = useState<string | null>(null);
  const [confirmCancel, setConfirmCancel] = useState(false);
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!user?.id || !Number.isInteger(id) || id < 1) return;
    let cancelled = false;
    getBooking({ data: { id } })
      .then((next) => {
        if (!cancelled) setBooking(next);
      })
      .catch(() => {
        if (!cancelled) setError("No se ha podido abrir la reserva.");
      });
    return () => {
      cancelled = true;
    };
  }, [user?.id, id]);

  if (!Number.isInteger(id) || id < 1 || booking === null) {
    return (
      <main className="mx-auto max-w-xl">
        <h1 className="font-display text-3xl font-semibold">Reserva no encontrada</h1>
        <Link to="/mis-viajes" className="mt-3 inline-block text-sm font-semibold text-pine">
          Ir a mis viajes
        </Link>
      </main>
    );
  }

  if (!booking) {
    return error ? (
      <p className="rounded-xl bg-clay-soft p-3 text-sm font-medium text-clay">{error}</p>
    ) : (
      <div className="h-48 animate-pulse rounded-card bg-line" aria-hidden="true" />
    );
  }

  const paid = booking.paymentStatus === "pagado";
  const concept = `RESERVA ${booking.id}`;

  async function copyAndOpenBizum() {
    const text = `Bizum a ${BIZUM_PHONE}\nImporte: ${FEE_LABEL}\nConcepto: ${concept}`;
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      // ignore
    }
    window.location.href = `bizum://pay?phone=${BIZUM_PHONE.replace(/\s/g, "")}&amount=${(booking!.feeCents / 100).toFixed(2)}&concept=${encodeURIComponent(concept)}`;
  }

  async function cancel() {
    setBusy(true);
    const result = await cancelBooking({ data: { id: booking!.id } });
    if (!result.ok) {
      setError(result.error);
      setBusy(false);
      return;
    }
    await navigate({ to: "/", search: EMPTY_SEARCH });
  }

  return (
    <main className="mx-auto max-w-xl space-y-4">
      <Link to="/mis-viajes" className="text-sm font-semibold text-pine">
        Volver a mis viajes
      </Link>
      <section className="rounded-card border border-line bg-surface p-5">
        <p className="text-xs font-semibold tracking-widest text-pine uppercase">
          {paid ? "Confirmada" : "Pendiente de pago"} · nº {booking.id}
        </p>
        <h1 className="mt-2 font-display text-3xl font-semibold">
          {booking.origin} <span className="text-pine">→</span> {booking.destination}
        </h1>
        <p className="mt-2 text-sm capitalize text-muted">
          {formatRideDate(booking.departureDate)} · {booking.departureTime}
        </p>
        <p className="mt-1 text-sm text-muted">
          {booking.seats} {booking.seats === 1 ? "plaza" : "plazas"} · {booking.passengerName}
        </p>
        {paid && booking.viewer === "passenger" && booking.driverPhone && (
          <a
            href={`tel:${booking.driverPhone}`}
            className="mt-4 flex h-12 items-center justify-center rounded-full bg-pine text-sm font-semibold text-foam"
          >
            Llamar a {booking.driverName} · {formatPhone(booking.driverPhone)}
          </a>
        )}
        {paid && booking.viewer === "driver" && booking.passengerPhone && (
          <a
            href={`tel:${booking.passengerPhone}`}
            className="mt-4 flex h-12 items-center justify-center rounded-full bg-pine text-sm font-semibold text-foam"
          >
            Llamar a {booking.passengerName} · {formatPhone(booking.passengerPhone)}
          </a>
        )}
        {!paid && (
          <p className="mt-4 text-sm text-muted text-center">
            El teléfono se muestra cuando se confirma el pago.
          </p>
        )}
        {booking.carInfo && <p className="mt-3 text-sm text-muted">{booking.carInfo}</p>}
      </section>

      {paid ? (
        <section className="rounded-card bg-pine-soft p-5 text-sm text-pine-deep">
          Tarifa de servicio pagada ({formatEuros(booking.feeCents)}). Buen viaje.
        </section>
      ) : booking.viewer === "passenger" ? (
        <section className="rounded-card bg-clay-soft p-5 space-y-4">
          <div>
            <p className="font-semibold text-base">Paga {FEE_LABEL} por Bizum</p>
            <p className="mt-1 text-sm text-muted">Es el único paso que falta para confirmar tu plaza.</p>
          </div>

          <div className="rounded-xl bg-white p-4 space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-muted">Teléfono</span>
              <strong>{BIZUM_PHONE}</strong>
            </div>
            <div className="flex justify-between">
              <span className="text-muted">Importe</span>
              <strong>{FEE_LABEL}</strong>
            </div>
            <div className="flex justify-between">
              <span className="text-muted">Concepto</span>
              <strong>{concept}</strong>
            </div>
          </div>

          <Button full onClick={() => void copyAndOpenBizum()}>
            {copied ? "Datos copiados" : "Abrir Bizum / Copiar datos"}
          </Button>

          <p className="text-xs text-muted text-center">
            Cuando se confirme el pago, esta página pasará a “Confirmada” automáticamente.
          </p>
        </section>
      ) : (
        <section className="rounded-card bg-clay-soft p-5 text-sm">
          El pasajero todavía no tiene marcada la tarifa de {FEE_LABEL}. Puedes actualizarla desde el viaje.
        </section>
      )}

      {booking.viewer === "passenger" && !paid &&
        (confirmCancel ? (
          <div className="space-y-2">
            <Button variant="clay" full disabled={busy} onClick={() => void cancel()}>
              Confirmar cancelación
            </Button>
            <Button variant="quiet" full onClick={() => setConfirmCancel(false)}>
              Volver
            </Button>
          </div>
        ) : (
          <Button variant="quiet" full onClick={() => setConfirmCancel(true)}>
            Cancelar reserva
          </Button>
        ))}
      {error && <p className="rounded-xl bg-clay-soft p-3 text-sm font-medium text-clay">{error}</p>}
    </main>
  );
}
