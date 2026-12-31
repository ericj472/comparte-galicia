import { Link } from "@tanstack/react-router";
import { EMPTY_SEARCH } from "@/lib/validation";

export function NotFound() {
  return (
    <main className="mx-auto max-w-md py-16 text-center">
      <p className="text-xs font-semibold tracking-widest text-pine uppercase">404</p>
      <h1 className="mt-2 font-display text-3xl font-semibold">Esta página no existe</h1>
      <p className="mt-2 text-sm text-muted">El viaje que buscas no está en el mapa.</p>
      <Link
        to="/"
        search={EMPTY_SEARCH}
        className="mt-6 inline-flex h-12 items-center rounded-full bg-pine px-5 text-sm font-semibold text-foam"
      >
        Volver a buscar
      </Link>
    </main>
  );
}
