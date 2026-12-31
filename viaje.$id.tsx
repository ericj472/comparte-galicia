import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState, type FormEvent } from "react";
import { AccountGate } from "@/components/account-gate";
import { Button, fieldClass } from "@/components/button";
import { FEE_LABEL, MAX_SEATS } from "@/lib/config";
import { formatRideDate, isUpcoming } from "@/lib/dates";
import { formatPhone } from "@/lib/format";
import { notifyBookingCreated } from "@/lib/notifications";
import {
  cancelRide,
  createBooking,
  getProfile,
  getRide,
  setBookingPayment,
  type PassengerBooking,
  type RideDetail,
} from "@/lib/rides.functions";
import { useCurrentUser } from "@/lib/auth/use-current-user";
import { EMPTY_SEARCH } from "@/lib/validation";

export const Route = createFileRoute("/viaje/$id")({
  component: ViajePage,
});

function ViajePage() {
  const { id } = Route.useParams();
  return (
    <AccountGate redirect={`/viaje/${id}`}>
      <RideView id={Number(id)} />
    </AccountGate>
  );
}

function RideView({ id }: { id: number }) {
  const navigate = useNavigate();
  const user = useCurrentUser();
  const [ride, setRide] = useState<RideDetail | null | undefined>(undefined);
  const [error, setError] = useState<string | null>(null);
  const [confirmCancel, setConfirmCancel] = useState(false);

  async function reload() {
    const next = await getRide({ data: { id } });
    setRide(next);
  }

  useEffect(() => {
    if (!user?.id || !Number.isInteger(id) || id < 1) return;
    let cancelled = false;
    getRide({ data: { id } })
      .then((next) => {
        if (!cancelled) setRide(next);
      })
      .catch(() => {
        if (!cancelled) setError("No se ha podido abrir el viaje.");
      });
    return () => {
      cancelled = true;
    };
  }, [user?.id, id]);

  if (!Number.isInteger(id) || id < 1 || ride === null) {
    return (
      <main className="mx-auto max-w-xl space-y-3">
        <h1 className="font-display text-3xl font-semibold">Viaje no encontrado</h1>
        <Link to="/" search={EMPTY_SEARCH} className="text-sm font-semibold text-pine">
          Volver a buscar
        </Link>
      </main>
    );
  }

  if (!ride) {
    return error ? (
      <p className="rounded-xl bg-clay-soft p-3 text-sm font-medium text-clay">{error}</p>
    ) : (
      <div className="h-48 animate-pulse rounded-card bg-line" aria-hidden="true" />
    );
  }

  const open = isUpcoming(ride.departureDate, ride.departureTime);

  return (
    <main className="mx-auto max-w-xl space-y-4">
      <Link to="/" search={EMPTY_SEARCH} className="text-sm font-semibold text-pine">
        Volver a viajes
      </Link>
      <section className="rounded-card border border-line bg-surface p-5">
        <p className="text-sm capitalize text-muted">
          {formatRideDate(ride.departureDate)} · {ride.departureTime}
        </p>
        <h1 className="mt-2 font-display text-3xl font-semibold">
          {ride.origin} <span className="text-pine">→</span> {ride.destination}
        </h1>
        <dl className="mt-4 space-y-3 text-sm">
          <Row label="Conductor" value={ride.driverName} />
          {ride.carInfo && <Row label="Coche" value={ride.carInfo} />}
          <Row label="Plazas libres" value={`${ride.seatsFree} de ${ride.seatsTotal}`} />
          <Row label="Precio del viaje" value="Gratis" />
          {ride.driverPhone && <Row label="Teléfono" value={formatPhone(ride.driverPhone)} />}
        </dl>
        {!ride.driverPhone && !ride.isMine && (
          <p className="mt-4 text-sm text-muted">El teléfono del conductor aparece cuando reservas.</p>
        )}
        {ride.notes && <p className="mt-4 rounded-xl bg-bg p-3 text-sm">{ride.notes}</p>}
      </section>

      {ride.isMine ? (
        <DriverPanel
          ride={ride}
          open={open}
          confirmCancel={confirmCancel}
          onAskCancel={() => setConfirmCancel(true)}
          onAbortCancel={() => setConfirmCancel(false)}
          onChanged={reload}
          onCancelled={() => void navigate({ to: "/mis-viajes" })}
        />
      ) : !open ? (
        <p className="rounded-card bg-bg p-4 text-center text-sm font-medium text-muted">Este viaje ya ha pasado.</p>
      ) : ride.myBookingId ? (
        <Link
          to="/reserva/$id"
          params={{ id: String(ride.myBookingId) }}
          className="flex h-12 items-center justify-center rounded-full bg-pine text-sm font-semibold text-foam"
        >
          Ver tu reserva
        </Link>
      ) : ride.seatsFree <= 0 ? (
        <p className="rounded-card bg-clay-soft p-4 text-center text-sm font-medium text-clay">
          Viaje completo. No quedan plazas.
        </p>
      ) : (
        <BookingForm rideId={ride.id} seatsFree={ride.seatsFree} />
      )}
    </main>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-4 border-t border-line pt-3">
      <dt className="text-muted">{label}</dt>
      <dd className="text-right font-semibold">{value}</dd>
    </div>
  );
}

function DriverPanel({
  ride,
  open,
  confirmCancel,
  onAskCancel,
  onAbortCancel,
  onChanged,
  onCancelled,
}: {
  ride: RideDetail;
  open: boolean;
  confirmCancel: boolean;
  onAskCancel: () => void;
  onAbortCancel: () => void;
  onChanged: () => Promise<void>;
  onCancelled: () => void;
}) {
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function toggle(booking: PassengerBooking) {
    setBusy(true);
    setError(null);
    const next = booking.paymentStatus === "pagado" ? "pendiente" : "pagado";
    const result = await setBookingPayment({ data: { id: booking.id, paymentStatus: next } });
    if (!result.ok) setError(result.error);
    await onChanged();
    setBusy(false);
  }

  async function remove() {
    setBusy(true);
    const result = await cancelRide({ data: { id: ride.id } });
    if (!result.ok) {
      setError(result.error);
      setBusy(false);
      return;
    }
    onCancelled();
  }

  return (
    <section className="space-y-3 rounded-card border border-line bg-surface p-5">
      <h2 className="font-display text-2xl font-semibold">Reservas de tu viaje</h2>
      {ride.bookings?.length === 0 && <p className="text-sm text-muted">Todavía no hay pasajeros.</p>}
      {ride.bookings?.map((booking) => (
        <article key={booking.id} className="rounded-xl bg-bg p-3 text-sm">
          <p className="font-semibold">
            {booking.passengerName} · {booking.seats} {booking.seats === 1 ? "plaza" : "plazas"}
          </p>
          <a className="font-semibold text-pine" href={`tel:${booking.passengerPhone}`}>
            {formatPhone(booking.passengerPhone)}
          </a>
          <p className="mt-1 text-muted">
            {booking.paymentStatus === "pagado" ? `Tarifa pagada (${FEE_LABEL})` : `Tarifa pendiente (${FEE_LABEL})`}
          </p>
          <Button className="mt-3" variant="surface" full disabled={busy} onClick={() => void toggle(booking)}>
            {booking.paymentStatus === "pagado" ? "Marcar como pendiente" : "Marcar como pagado"}
          </Button>
        </article>
      ))}
      {error && <p className="rounded-xl bg-clay-soft p-3 text-sm font-medium text-clay">{error}</p>}
      {open &&
        (confirmCancel ? (
          <div className="space-y-2">
            <p className="text-sm text-muted">Se borrará el viaje y las reservas de los pasajeros.</p>
            <Button variant="clay" full disabled={busy} onClick={() => void remove()}>
              Confirmar cancelación
            </Button>
            <Button variant="quiet" full onClick={onAbortCancel}>
              Volver
            </Button>
          </div>
        ) : (
          <Button variant="quiet" full onClick={onAskCancel}>
            Cancelar viaje
          </Button>
        ))}
    </section>
  );
}

function BookingForm({ rideId, seatsFree }: { rideId: number; seatsFree: number }) {
  const navigate = useNavigate();
  const user = useCurrentUser();
  const maxSeats = Math.min(seatsFree, MAX_SEATS);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [seats, setSeats] = useState("1");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!user?.id) return;
    let cancelled = false;
    getProfile()
      .then((profile) => {
        if (cancelled || !profile) return;
        setName((current) => current || profile.displayName);
        setPhone((current) => current || profile.phone);
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [user?.id]);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const result = await createBooking({
        data: { rideId, passengerName: name, passengerPhone: phone, seats: Number(seats) },
      });
      if (!result.ok) {
        setError(result.error);
        setLoading(false);
        return;
      }
      notifyBookingCreated();
      await navigate({ to: "/reserva/$id", params: { id: String(result.data.id) } });
    } catch {
      setError("No se ha podido reservar.");
      setLoading(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4 rounded-card border border-line bg-surface p-5">
      <h2 className="font-display text-2xl font-semibold">Reservar plaza</h2>
      <label className="block text-sm font-medium">
        Tu nombre
        <input className={`${fieldClass} h-12`} value={name} onChange={(event) => setName(event.target.value)} required maxLength={60} />
      </label>
      <label className="block text-sm font-medium">
        Tu teléfono
        <input
          type="tel"
          inputMode="tel"
          className={`${fieldClass} h-12`}
          value={phone}
          onChange={(event) => setPhone(event.target.value)}
          placeholder="600 123 456"
          required
        />
      </label>
      <label className="block text-sm font-medium">
        Plazas
        <select className={`${fieldClass} h-12`} value={seats} onChange={(event) => setSeats(event.target.value)}>
          {Array.from({ length: maxSeats }, (_, index) => index + 1).map((n) => (
            <option key={n} value={n}>
              {n}
            </option>
          ))}
        </select>
      </label>
      <p className="rounded-xl bg-pine-soft p-3 text-sm text-pine-deep">
        El viaje es gratis entre usuarios. Por reservar pagas {FEE_LABEL} de servicio por Bizum. La reserva queda
        guardada en tu cuenta.
      </p>
      {error && <p className="rounded-xl bg-clay-soft p-3 text-sm font-medium text-clay">{error}</p>}
      <Button type="submit" full disabled={loading}>
        {loading ? "Reservando…" : "Reservar"}
      </Button>
    </form>
  );
}
