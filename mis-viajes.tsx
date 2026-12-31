import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { AccountGate } from "@/components/account-gate";
import { FEE_LABEL } from "@/lib/config";
import { formatRideDate, isUpcoming } from "@/lib/dates";
import { getMyTrips, type MyTrips } from "@/lib/rides.functions";
import { useCurrentUser } from "@/lib/auth/use-current-user";

export const Route = createFileRoute("/mis-viajes")({
  component: MisViajesPage,
});

function MisViajesPage() {
  return (
    <AccountGate redirect="/mis-viajes">
      <MyTripsView />
    </AccountGate>
  );
}

function MyTripsView() {
  const user = useCurrentUser();
  const [data, setData] = useState<MyTrips | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!user?.id) return;
    let cancelled = false;
    getMyTrips()
      .then((next) => {
        if (!cancelled) setData(next);
      })
      .catch(() => {
        if (!cancelled) setError("No se han podido cargar tus viajes.");
      });
    return () => {
      cancelled = true;
    };
  }, [user?.id]);

  return (
    <main className="space-y-8">
      <header>
        <h1 className="font-display text-4xl font-semibold">Mis viajes</h1>
        <p className="mt-2 max-w-xl text-sm text-muted">
          Lo que publicas y lo que reservas se guarda con tu cuenta. El teléfono de contacto solo se comparte entre
          conductor y pasajero.
        </p>
      </header>
      {error && <p className="rounded-xl bg-clay-soft p-3 text-sm font-medium text-clay">{error}</p>}
      {!data && !error && <div className="h-40 animate-pulse rounded-card bg-line" aria-hidden="true" />}
      {data && (
        <>
          <section className="space-y-3">
            <div className="flex items-end justify-between gap-3">
              <h2 className="font-display text-2xl font-semibold">Publicados por ti</h2>
              <Link to="/publicar" className="text-sm font-semibold text-pine">
                Nuevo
              </Link>
            </div>
            {data.rides.length === 0 && (
              <p className="rounded-card border border-dashed border-line bg-surface p-5 text-sm text-muted">
                Aún no has publicado ningún viaje.
              </p>
            )}
            {data.rides.map((ride) => {
              const open = isUpcoming(ride.departureDate, ride.departureTime);
              return (
                <Link
                  key={ride.id}
                  to="/viaje/$id"
                  params={{ id: String(ride.id) }}
                  className="block rounded-card border border-line bg-surface p-4"
                >
                  <p className="text-sm capitalize text-muted">
                    {formatRideDate(ride.departureDate)} · {ride.departureTime}
                    {!open ? " · Pasado" : ""}
                  </p>
                  <p className="mt-1 font-display text-2xl font-semibold">
                    {ride.origin} <span className="text-pine">→</span> {ride.destination}
                  </p>
                  <p className="mt-1 text-sm text-muted">
                    {ride.seatsFree} de {ride.seatsTotal} plazas libres
                  </p>
                </Link>
              );
            })}
          </section>
          <section className="space-y-3">
            <h2 className="font-display text-2xl font-semibold">Tus reservas</h2>
            {data.bookings.length === 0 && (
              <p className="rounded-card border border-dashed border-line bg-surface p-5 text-sm text-muted">
                Cuando reserves una plaza, aparecerá aquí.
              </p>
            )}
            {data.bookings.map((booking) => (
              <Link
                key={booking.id}
                to="/reserva/$id"
                params={{ id: String(booking.id) }}
                className="block rounded-card border border-line bg-surface p-4"
              >
                <div className="flex items-center justify-between gap-3 text-sm">
                  <span className="capitalize text-muted">
                    {formatRideDate(booking.departureDate)} · {booking.departureTime}
                  </span>
                  <span
                    className={`rounded-full px-2 py-1 text-xs font-semibold ${
                      booking.paymentStatus === "pagado" ? "bg-pine-soft text-pine-deep" : "bg-clay-soft text-clay"
                    }`}
                  >
                    {booking.paymentStatus === "pagado" ? "Pagado" : `Pendiente ${FEE_LABEL}`}
                  </span>
                </div>
                <p className="mt-1 font-display text-2xl font-semibold">
                  {booking.origin} <span className="text-pine">→</span> {booking.destination}
                </p>
                <p className="mt-1 text-sm text-muted">
                  Conduce {booking.driverName} · {booking.seats} {booking.seats === 1 ? "plaza" : "plazas"}
                </p>
              </Link>
            ))}
          </section>
        </>
      )}
    </main>
  );
}
