import { MAX_SEATS } from "@/lib/config";
import { nowMadrid } from "@/lib/dates";
import { GALICIA_MUNICIPALITIES } from "@/lib/galicia";

export type Result<T> = { ok: true; data: T } | { ok: false; error: string };

const MUNICIPALITY_SET = new Set(GALICIA_MUNICIPALITIES);

export function cleanText(value: unknown, max: number): string {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

/** Teléfono español de 9 dígitos (móvil o fijo). */
export function normalizePhone(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const digits = value.replace(/[\s.-]/g, "");
  return /^[6789]\d{8}$/.test(digits) ? digits : null;
}

export function isGaliciaMunicipality(value: string): boolean {
  return MUNICIPALITY_SET.has(value);
}

export type RideInput = {
  origin: string;
  destination: string;
  departureDate: string;
  departureTime: string;
  seatsTotal: number;
  driverName: string;
  driverPhone: string;
  carInfo: string;
  notes: string;
};

export function parseRideInput(body: Record<string, unknown>): Result<RideInput> {
  const origin = cleanText(body.origin, 80);
  const destination = cleanText(body.destination, 80);
  const departureDate = cleanText(body.departureDate, 10);
  const departureTime = cleanText(body.departureTime, 5);
  const seatsTotal = Number(body.seatsTotal);
  const driverName = cleanText(body.driverName, 60);
  const driverPhone = normalizePhone(body.driverPhone);
  const carInfo = cleanText(body.carInfo, 80);
  const notes = cleanText(body.notes, 300);
  const now = nowMadrid();

  if (!isGaliciaMunicipality(origin) || !isGaliciaMunicipality(destination)) {
    return { ok: false, error: "Origen y destino deben ser municipios de Galicia" };
  }
  if (origin === destination) {
    return { ok: false, error: "El origen y el destino no pueden ser el mismo" };
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(departureDate) || departureDate < now.date) {
    return { ok: false, error: "La fecha no es válida" };
  }
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(departureTime)) {
    return { ok: false, error: "La hora no es válida" };
  }
  if (departureDate === now.date && departureTime <= now.time) {
    return { ok: false, error: "Esa hora ya ha pasado" };
  }
  if (!Number.isInteger(seatsTotal) || seatsTotal < 1 || seatsTotal > MAX_SEATS) {
    return { ok: false, error: `Las plazas deben estar entre 1 y ${MAX_SEATS}` };
  }
  if (driverName.length < 2) {
    return { ok: false, error: "Escribe tu nombre" };
  }
  if (!driverPhone) {
    return { ok: false, error: "Teléfono no válido (9 dígitos)" };
  }

  return {
    ok: true,
    data: {
      origin,
      destination,
      departureDate,
      departureTime,
      seatsTotal,
      driverName,
      driverPhone,
      carInfo,
      notes,
    },
  };
}

export type BookingInput = {
  rideId: number;
  passengerName: string;
  passengerPhone: string;
  seats: number;
};

export function parseBookingInput(body: Record<string, unknown>): Result<BookingInput> {
  const rideId = Number(body.rideId);
  const passengerName = cleanText(body.passengerName, 60);
  const passengerPhone = normalizePhone(body.passengerPhone);
  const seats = Number(body.seats);

  if (!Number.isInteger(rideId) || rideId < 1) {
    return { ok: false, error: "Viaje no válido" };
  }
  if (passengerName.length < 2) {
    return { ok: false, error: "Escribe tu nombre" };
  }
  if (!passengerPhone) {
    return { ok: false, error: "Teléfono no válido (9 dígitos)" };
  }
  if (!Number.isInteger(seats) || seats < 1 || seats > MAX_SEATS) {
    return { ok: false, error: "Número de plazas no válido" };
  }

  return { ok: true, data: { rideId, passengerName, passengerPhone, seats } };
}

export type SearchInput = {
  origin: string;
  destination: string;
  date: string;
};

export const EMPTY_SEARCH: SearchInput = { origin: "", destination: "", date: "" };

export function parseSearchInput(body: Record<string, unknown> | null | undefined): SearchInput {
  const origin = cleanText(body?.origin, 80);
  const destination = cleanText(body?.destination, 80);
  const date = cleanText(body?.date, 10);
  return {
    origin: isGaliciaMunicipality(origin) ? origin : "",
    destination: isGaliciaMunicipality(destination) ? destination : "",
    date: /^\d{4}-\d{2}-\d{2}$/.test(date) ? date : "",
  };
}
