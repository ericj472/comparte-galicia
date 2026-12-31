import { createFileRoute } from "@tanstack/react-router";
import { json } from "@tanstack/react-start";
import { getSql } from "@/lib/db";

export const Route = createFileRoute("/api/admin/pending")({
  server: {
    handlers: {
      GET: async () => {
        const sql = await getSql();
        const rows = await sql`
          select
            b.id,
            b.passenger_name as "passengerName",
            b.passenger_phone as "passengerPhone",
            b.seats,
            b.fee_cents as "feeCents",
            r.origin,
            r.destination,
            r.departure_date as "departureDate",
            r.departure_time as "departureTime",
            r.driver_name as "driverName"
          from bookings b
          join rides r on r.id = b.ride_id
          where b.payment_status = 'pendiente'
          order by r.departure_date asc, r.departure_time asc
          limit 100
        `;
        return json({ bookings: rows });
      },
    },
  },
});
