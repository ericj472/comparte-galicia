import { createServerFn } from "@tanstack/react-start";
import { authMiddleware } from "@/lib/auth/middleware";
import { FEE_CENTS } from "@/lib/config";
import { nowMadrid } from "@/lib/dates";
import { notifyAdmin } from "@/lib/notify-admin";
import {
  parseBookingInput,
  parseRideInput,
  parseSearchInput,
  type Result,
  type SearchInput,
} from "@/lib/validation";

async function db() {
  const { getSql } = await import("@/lib/db");
  return getSql();
}

function num(value: unknown): number {
  const n = typeof value === "number" ? value : typeof value === "string" ? Number(value) : NaN;
  return Number.isFinite(n) ? n : 0;
}

function str(value: unknown): string {
  return typeof value === "string" ? value : value == null ? "" : String(value);
}

function opt(value: unknown): string | null {
  const text = str(value).trim();
  return text ? text : null;
}

function flag(value: unknown): boolean {
  return value === true || value === "t" || value === "true" || value === 1 || value === "1";
}

function payStatus(value: unknown): "pendiente" | "pagado" {
  return value === "pagado" ? "pagado" : "pendiente";
}

function isUniqueViolation(error: unknown): boolean {
  if (!error || typeof error !== "object") return false;
  const code = "code" in error ? String((error as { code?: unknown }).code) : "";
  if (code === "23505") return true;
  const message = error instanceof Error ? error.message : String(error);
  return /unique|duplicate key/i.test(message);
}

export type RideCard = {
  id: number;
  origin: string;
  destination: string;
  departureDate: string;
  departureTime: string;
  seatsFree: number;
  seatsTotal: number;
  driverName: string;
  carInfo: string | null;
  isMine: boolean;
};

export type PassengerBooking = {
  id: number;
  passengerName: string;
  passengerPhone: string;
  seats: number;
  feeCents: number;
  paymentStatus: "pendiente" | "pagado";
};

export type RideDetail = RideCard & {
  notes: string | null;
  driverPhone: string | null;
  myBookingId: number | null;
  bookings: PassengerBooking[] | null;
};

export type SavedProfile = {
  displayName: string;
  phone: string;
};

export type MyBooking = {
  id: number;
  rideId: number;
  origin: string;
  destination: string;
  departureDate: string;
  departureTime: string;
  seats: number;
  paymentStatus: "pendiente" | "pagado";
  driverName: string;
  driverPhone: string | null;
};

export type MyTrips = {
  rides: Array<RideCard & { notes: string | null }>;
  bookings: MyBooking[];
};

export type BookingView = {
  id: number;
  seats: number;
  passengerName: string;
  passengerPhone: string | null;
  feeCents: number;
  paymentStatus: "pendiente" | "pagado";
  origin: string;
  destination: string;
  departureDate: string;
  departureTime: string;
  driverName: string;
  driverPhone: string | null;
  carInfo: string | null;
  viewer: "passenger" | "driver";
};

function mapRide(row: Record<string, unknown>): RideCard {
  return {
    id: num(row.id),
    origin: str(row.origin),
    destination: str(row.destination),
    departureDate: str(row.departureDate),
    departureTime: str(row.departureTime),
    seatsFree: num(row.seatsFree),
    seatsTotal: num(row.seatsTotal),
    driverName: str(row.driverName),
    carInfo: opt(row.carInfo),
    isMine: flag(row.isMine),
  };
}

async function saveProfile(userId: string, displayName: string, phone: string) {
  const sql = await db();
  await sql`
    insert into profiles (user_id, display_name, phone)
    values (${userId}, ${displayName}, ${phone})
    on conflict (user_id) do update
      set display_name = excluded.display_name,
          phone = excluded.phone,
          updated_at = now()
  `;
}

export const getProfile = createServerFn({ method: "GET" })
  .middleware([authMiddleware])
  .handler(async ({ context }): Promise<SavedProfile | null> => {
    const sql = await db();
    const rows = await sql<{ displayName: string; phone: string }>`
      select display_name as "displayName", phone
      from profiles
      where user_id = ${context.userId}
    `;
    const row = rows[0];
    if (!row) return null;
    return { displayName: str(row.displayName), phone: str(row.phone) };
  });

export const searchRides = createServerFn({ method: "GET" })
  .middleware([authMiddleware])
  .validator((input: SearchInput): SearchInput => parseSearchInput(input))
  .handler(async ({ context, data }): Promise<RideCard[]> => {
    const now = nowMadrid();
    const sql = await db();
    const rows = await sql<Record<string, unknown>>`
      select
        id,
        origin,
        destination,
        departure_date as "departureDate",
        departure_time as "departureTime",
        seats_free as "seatsFree",
        seats_total as "seatsTotal",
        driver_name as "driverName",
        car_info as "carInfo",
        (driver_user_id = ${context.userId}) as "isMine"
      from rides
      where (
        departure_date > ${now.date}
        or (departure_date = ${now.date} and departure_time >= ${now.time})
      )
        and (${data.origin} = '' or origin = ${data.origin})
        and (${data.destination} = '' or destination = ${data.destination})
        and (${data.date} = '' or departure_date = ${data.date})
      order by departure_date asc, departure_time asc
      limit 100
    `;
    return rows.map(mapRide);
  });

export const getRide = createServerFn({ method: "GET" })
  .middleware([authMiddleware])
  .validator((input: { id: number }) => {
    const id = Number(input?.id);
    if (!Number.isInteger(id) || id < 1) throw new Error("Viaje no válido");
    return { id };
  })
  .handler(async ({ context, data }): Promise<RideDetail | null> => {
    const sql = await db();
    const rows = await sql<Record<string, unknown>>`
      select
        r.id,
        r.origin,
        r.destination,
        r.departure_date as "departureDate",
        r.departure_time as "departureTime",
        r.seats_free as "seatsFree",
        r.seats_total as "seatsTotal",
        r.driver_name as "driverName",
        r.driver_phone as "driverPhone",
        r.car_info as "carInfo",
        r.notes,
        (r.driver_user_id = ${context.userId}) as "isMine",
        b.id as "myBookingId"
      from rides r
      left join bookings b
        on b.ride_id = r.id and b.passenger_user_id = ${context.userId}
      where r.id = ${data.id}
      limit 1
    `;
    const row = rows[0];
    if (!row) return null;
    const ride = mapRide(row);
    const canSeePhone = ride.isMine || row.myBookingId != null;
    let bookings: PassengerBooking[] | null = null;
    if (ride.isMine) {
      const people = await sql<Record<string, unknown>>`
        select
          id,
          passenger_name as "passengerName",
          passenger_phone as "passengerPhone",
          seats,
          fee_cents as "feeCents",
          payment_status as "paymentStatus"
        from bookings
        where ride_id = ${data.id}
        order by id asc
      `;
      bookings = people.map((person) => ({
        id: num(person.id),
        passengerName: str(person.passengerName),
        passengerPhone: str(person.passengerPhone),
        seats: num(person.seats),
        feeCents: num(person.feeCents),
        paymentStatus: payStatus(person.paymentStatus),
      }));
    }
    return {
      ...ride,
      notes: opt(row.notes),
      driverPhone: canSeePhone ? str(row.driverPhone) : null,
      myBookingId: row.myBookingId == null ? null : num(row.myBookingId),
      bookings,
    };
  });

export const createRide = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .validator((input: Record<string, unknown>) => input ?? {})
  .handler(async ({ context, data }): Promise<Result<{ id: number }>> => {
    const parsed = parseRideInput(data);
    if (!parsed.ok) return parsed;
    const ride = parsed.data;
    const sql = await db();
    const rows = await sql<{ id: number }>`
      insert into rides (
        driver_user_id, origin, destination, departure_date, departure_time,
        seats_total, seats_free, driver_name, driver_phone, car_info, notes
      ) values (
        ${context.userId},
        ${ride.origin},
        ${ride.destination},
        ${ride.departureDate},
        ${ride.departureTime},
        ${ride.seatsTotal},
        ${ride.seatsTotal},
        ${ride.driverName},
        ${ride.driverPhone},
        ${ride.carInfo || null},
        ${ride.notes || null}
      )
      returning id
    `;
    await saveProfile(context.userId, ride.driverName, ride.driverPhone);
    return { ok: true, data: { id: num(rows[0]?.id) } };
  });

export const createBooking = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .validator((input: Record<string, unknown>) => input ?? {})
  .handler(async ({ context, data }): Promise<Result<{ id: number }>> => {
    const parsed = parseBookingInput(data);
    if (!parsed.ok) return parsed;
    const booking = parsed.data;
    const now = nowMadrid();
    const sql = await db();
    const updated = await sql<{ id: number }>`
      update rides
      set seats_free = seats_free - ${booking.seats}
      where id = ${booking.rideId}
        and driver_user_id <> ${context.userId}
        and seats_free >= ${booking.seats}
        and (
          departure_date > ${now.date}
          or (departure_date = ${now.date} and departure_time >= ${now.time})
        )
      returning id
    `;
    if (updated.length === 0) {
      const existing = await sql<{ kind: string }>`
        select case
          when driver_user_id = ${context.userId} then 'own'
          when seats_free < ${booking.seats} then 'full'
          else 'closed'
        end as kind
        from rides
        where id = ${booking.rideId}
      `;
      const kind = existing[0]?.kind;
      if (!existing[0]) return { ok: false, error: "Ese viaje ya no existe" };
      if (kind === "own") return { ok: false, error: "No puedes reservar tu propio viaje" };
      if (kind === "full") return { ok: false, error: "Ya no quedan plazas suficientes" };
      return { ok: false, error: "Este viaje ya no admite reservas" };
    }
    try {
      const created = await sql<{ id: number }>`
        insert into bookings (
          ride_id, passenger_user_id, passenger_name, passenger_phone, seats, fee_cents, payment_status
        ) values (
          ${booking.rideId},
          ${context.userId},
          ${booking.passengerName},
          ${booking.passengerPhone},
          ${booking.seats},
          ${FEE_CENTS},
          'pendiente'
        )
        returning id
      `;
      const bookingId = num(created[0]?.id);
      await saveProfile(context.userId, booking.passengerName, booking.passengerPhone);

      // Notificar solo al admin
      void notifyAdmin(
        "Nueva reserva",
        `${booking.passengerName} ha reservado (${booking.seats} plaza/s). Concepto: RESERVA ${bookingId}`,
        "/admin"
      );

      return { ok: true, data: { id: bookingId } };
    } catch (error) {
      await sql`
        update rides
        set seats_free = least(seats_total, seats_free + ${booking.seats})
        where id = ${booking.rideId}
      `;
      if (isUniqueViolation(error)) {
        return { ok: false, error: "Ya tienes una reserva en este viaje" };
      }
      throw error;
    }
  });

export const getBooking = createServerFn({ method: "GET" })
  .middleware([authMiddleware])
  .validator((input: { id: number }) => {
    const id = Number(input?.id);
    if (!Number.isInteger(id) || id < 1) throw new Error("Reserva no válida");
    return { id };
  })
  .handler(async ({ context, data }): Promise<BookingView | null> => {
    const sql = await db();
    const rows = await sql<Record<string, unknown>>`
      select
        b.id,
        b.seats,
        b.passenger_name as "passengerName",
        b.passenger_phone as "passengerPhone",
        b.fee_cents as "feeCents",
        b.payment_status as "paymentStatus",
        b.passenger_user_id as "passengerUserId",
        r.origin,
        r.destination,
        r.departure_date as "departureDate",
        r.departure_time as "departureTime",
        r.driver_name as "driverName",
        r.driver_phone as "driverPhone",
        r.car_info as "carInfo",
        r.driver_user_id as "driverUserId"
      from bookings b
      join rides r on r.id = b.ride_id
      where b.id = ${data.id}
        and (b.passenger_user_id = ${context.userId} or r.driver_user_id = ${context.userId})
      limit 1
    `;
    const row = rows[0];
    if (!row) return null;
    const viewer = str(row.passengerUserId) === context.userId ? "passenger" : "driver";
    return {
      id: num(row.id),
      seats: num(row.seats),
      passengerName: str(row.passengerName),
      passengerPhone: viewer === "driver" ? str(row.passengerPhone) : null,
      feeCents: num(row.feeCents),
      paymentStatus: payStatus(row.paymentStatus),
      origin: str(row.origin),
      destination: str(row.destination),
      departureDate: str(row.departureDate),
      departureTime: str(row.departureTime),
      driverName: str(row.driverName),
      driverPhone: viewer === "passenger" ? str(row.driverPhone) : null,
      carInfo: opt(row.carInfo),
      viewer,
    };
  });

export const getMyTrips = createServerFn({ method: "GET" })
  .middleware([authMiddleware])
  .handler(async ({ context }): Promise<MyTrips> => {
    const sql = await db();
    const rides = await sql<Record<string, unknown>>`
      select
        id,
        origin,
        destination,
        departure_date as "departureDate",
        departure_time as "departureTime",
        seats_free as "seatsFree",
        seats_total as "seatsTotal",
        driver_name as "driverName",
        car_info as "carInfo",
        notes,
        true as "isMine"
      from rides
      where driver_user_id = ${context.userId}
      order by departure_date asc, departure_time asc
      limit 100
    `;
    const bookings = await sql<Record<string, unknown>>`
      select
        b.id,
        b.ride_id as "rideId",
        b.seats,
        b.payment_status as "paymentStatus",
        r.origin,
        r.destination,
        r.departure_date as "departureDate",
        r.departure_time as "departureTime",
        r.driver_name as "driverName",
        r.driver_phone as "driverPhone"
      from bookings b
      join rides r on r.id = b.ride_id
      where b.passenger_user_id = ${context.userId}
      order by r.departure_date asc, r.departure_time asc
      limit 100
    `;
    return {
      rides: rides.map((row) => ({ ...mapRide(row), notes: opt(row.notes) })),
      bookings: bookings.map((row) => ({
        id: num(row.id),
        rideId: num(row.rideId),
        origin: str(row.origin),
        destination: str(row.destination),
        departureDate: str(row.departureDate),
        departureTime: str(row.departureTime),
        seats: num(row.seats),
        paymentStatus: payStatus(row.paymentStatus),
        driverName: str(row.driverName),
        driverPhone: str(row.driverPhone) || null,
      })),
    };
  });

export const setBookingPayment = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .validator((input: { id: number; paymentStatus: "pendiente" | "pagado" }): {
    id: number;
    paymentStatus: "pendiente" | "pagado";
  } => {
    const id = Number(input?.id);
    const paymentStatus = input?.paymentStatus === "pagado" ? "pagado" : "pendiente";
    if (!Number.isInteger(id) || id < 1) throw new Error("Reserva no válida");
    return { id, paymentStatus };
  })
  .handler(async ({ context, data }): Promise<Result<{ paymentStatus: "pendiente" | "pagado" }>> => {
    const sql = await db();
    const rows = await sql<{ id: number }>`
      update bookings
      set payment_status = ${data.paymentStatus}
      where id = ${data.id}
        and passenger_user_id = ${context.userId}
      returning id
    `;
    if (rows.length === 0) return { ok: false, error: "No puedes cambiar esta reserva" };
    return { ok: true, data: { paymentStatus: data.paymentStatus } };
  });

export const cancelBooking = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .validator((input: { id: number }) => {
    const id = Number(input?.id);
    if (!Number.isInteger(id) || id < 1) throw new Error("Reserva no válida");
    return { id };
  })
  .handler(async ({ context, data }): Promise<Result<{ rideId: number }>> => {
    const sql = await db();
    const removed = await sql<{ rideId: number; seats: number }>`
      delete from bookings
      where id = ${data.id}
        and passenger_user_id = ${context.userId}
        and payment_status <> 'pagado'
      returning ride_id as "rideId", seats
    `;
    const row = removed[0];
    if (!row) {
      return { ok: false, error: "No se puede cancelar esta reserva" };
    }
    await sql`
      update rides
      set seats_free = least(seats_total, seats_free + ${num(row.seats)})
      where id = ${num(row.rideId)}
    `;
    return { ok: true, data: { rideId: num(row.rideId) } };
  });

export const cancelRide = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .validator((input: { id: number }) => {
    const id = Number(input?.id);
    if (!Number.isInteger(id) || id < 1) throw new Error("Viaje no válido");
    return { id };
  })
  .handler(async ({ context, data }): Promise<Result<{ id: number }>> => {
    const sql = await db();
    const rows = await sql<{ id: number }>`
      delete from rides
      where id = ${data.id} and driver_user_id = ${context.userId}
      returning id
    `;
    if (rows.length === 0) return { ok: false, error: "No puedes cancelar este viaje" };
    return { ok: true, data: { id: data.id } };
  });
