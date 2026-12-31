import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { ArrowLeftRight, ArrowRight } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";
import { AccountGate } from "@/components/account-gate";
import { Button, fieldClass } from "@/components/button";
import { MunicipalitySelect } from "@/components/municipality-select";
import { FEE_LABEL } from "@/lib/config";
import { formatRideDate, todayMadrid } from "@/lib/dates";
import { searchRides, type RideCard } from "@/lib/rides.functions";
import { parseSearchInput, type SearchInput } from "@/lib/validation";

export const Route = createFileRoute("/")({
  validateSearch: (search: Record<string, unknown>): SearchInput => parseSearchInput(search),
  component: Home,
});

function Home() {
  const search = Route.useSearch();
  return (
    <div className="space-y-6">
      <header className="max-w-2xl">
        <p className="text-xs font-semibold tracking-widest text-pine uppercase">Galicia · coche compartido</p>
        <h1 className="mt-2 font-display text-4xl leading-tight font-semibold sm:text-5xl">
          De municipio a municipio, sin pagar el viaje
        </h1>
        <p className="mt-3 max-w-xl text-base text-muted">
          Publicas gratis. Quien reserva deja {FEE_LABEL} de servicio y el trayecto sigue siendo entre vecinos. Tu
          nombre, teléfono y plazas se guardan en tu cuenta.
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          <Link
            to="/"
            search={{ origin: "Navia de Suarna", destination: "Lugo", date: "" }}
            className="inline-flex h-11 items-center rounded-full border border-line bg-surface px-4 text-sm font-semibold"
          >
            Navia de Suarna
            <ArrowRight className="mx-1 size-4 text-pine" aria-hidden="true" />
            Lugo
          </Link>
          <Link
            to="/"
            search={{ origin: "Lugo", destination: "Navia de Suarna", date: "" }}
            className="inline-flex h-11 items-center rounded-full border border-line bg-surface px-4 text-sm font-semibold"
          >
            Lugo
            <ArrowRight className="mx-1 size-4 text-pine" aria-hidden="true" />
            Navia de Suarna
          </Link>
        </div>
      </header>

      <AccountGate redirect="/">
        <SearchBoard search={search} />
      </AccountGate>
    </div>
  );
}

function SearchBoard({ search }: { search: SearchInput }) {
  const navigate = useNavigate();
  const [origin, setOrigin] = useState(search.origin);
  const [destination, setDestination] = useState(search.destination);
  const [date, setDate] = useState(search.date);
  const [rides, setRides] = useState<RideCard[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setOrigin(search.origin);
    setDestination(search.destination);
    setDate(search.date);
  }, [search.origin, search.destination, search.date]);

  useEffect(() => {
    let cancelled = false;
    setError(null);
    searchRides({ data: search })
      .then((rows) => {
        if (!cancelled) setRides(rows);
      })
      .catch(() => {
        if (!cancelled) setError("No se han podido cargar los viajes. Entra de nuevo si la sesión ha caducado.");
      });
    return () => {
      cancelled = true;
    };
  }, [search.origin, search.destination, search.date]);

  function onSubmit(event: FormEvent) {
    event.preventDefault();
    void navigate({ to: "/", search: { origin, destination, date } });
  }

  return (
    <div className="grid items-start gap-6 lg:grid-cols-[18rem_1fr]">
      <form onSubmit={onSubmit} className="space-y-4 rounded-card border border-line bg-surface p-4 lg:sticky lg:top-24">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-xl font-semibold">Buscar viaje</h2>
          <button
            type="button"
            className="inline-flex h-11 items-center gap-1 text-sm font-semibold text-pine"
            onClick={() => {
              setOrigin(destination);
              setDestination(origin);
            }}
          >
            <ArrowLeftRight className="size-4" aria-hidden="true" />
            Invertir
          </button>
        </div>
        <MunicipalitySelect label="Origen" value={origin} onChange={setOrigin} allowAny anyLabel="Cualquier origen" />
        <MunicipalitySelect
          label="Destino"
          value={destination}
          onChange={setDestination}
          allowAny
          anyLabel="Cualquier destino"
        />
        <label className="block text-sm font-medium">
          Fecha
          <input
            type="date"
            className={`${fieldClass} h-12`}
            min={todayMadrid()}
            value={date}
            onChange={(event) => setDate(event.target.value)}
          />
        </label>
        <Button type="submit" full>
          Buscar viajes
        </Button>
      </form>

      <section className="space-y-3">
        <h2 className="font-display text-xl font-semibold">
          {rides === null ? "Cargando viajes" : rides.length > 0 ? `${rides.length} viajes` : "Ningún viaje con esos datos"}
        </h2>
        {error && <p className="rounded-xl bg-clay-soft p-3 text-sm font-medium text-clay">{error}</p>}
        {rides === null && !error && (
          <div className="h-32 animate-pulse rounded-card bg-line" aria-hidden="true" />
        )}
        {rides?.map((ride) => (
          <Link
            key={ride.id}
            to="/viaje/$id"
            params={{ id: String(ride.id) }}
            className="block rounded-card border border-line bg-surface p-4 transition-colors duration-200 hover:border-pine"
          >
            <div className="flex items-center justify-between gap-3 text-sm text-muted">
              <span className="capitalize">
                {formatRideDate(ride.departureDate)} · {ride.departureTime}
              </span>
              <span
                className={`rounded-full px-2 py-1 text-xs font-semibold ${
                  ride.seatsFree > 0 ? "bg-pine-soft text-pine-deep" : "bg-clay-soft text-clay"
                }`}
              >
                {ride.seatsFree > 0 ? `${ride.seatsFree} ${ride.seatsFree === 1 ? "plaza" : "plazas"}` : "Completo"}
              </span>
            </div>
            <p className="mt-2 font-display text-2xl font-semibold">
              {ride.origin} <span className="text-pine">→</span> {ride.destination}
            </p>
            <p className="mt-1 text-sm text-muted">
              Conduce {ride.driverName}
              {ride.carInfo ? ` · ${ride.carInfo}` : ""}
              {ride.isMine ? " · Tu viaje" : ""}
            </p>
            <p className="mt-3 text-sm font-semibold text-pine">Viaje gratis · Reserva {FEE_LABEL}</p>
          </Link>
        ))}
        {rides?.length === 0 && (
          <div className="rounded-card border border-dashed border-line bg-surface p-6 text-center">
            <p className="text-sm text-muted">Si vas a salir, publícalo. Queda guardado en tu cuenta.</p>
            <Link
              to="/publicar"
              className="mt-4 inline-flex h-12 items-center rounded-full bg-pine px-5 text-sm font-semibold text-foam"
            >
              Publicar un viaje
            </Link>
          </div>
        )}
      </section>
    </div>
  );
}
