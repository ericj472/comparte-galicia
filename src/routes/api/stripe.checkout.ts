import { createFileRoute } from "@tanstack/react-router";
import { json } from "@tanstack/react-start";
import Stripe from "stripe";
import { getSql } from "@/lib/db";
import { FEE_CENTS, FEE_LABEL } from "@/lib/config";

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY ?? "", { apiVersion: "2024-11-20.acacia" });

export const Route = createFileRoute("/api/stripe/checkout")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        if (!process.env.STRIPE_SECRET_KEY) {
          return json({ error: "Stripe no configurado" }, { status: 500 });
        }

        const body = await request.json();
        const bookingId = Number(body?.bookingId);
        if (!Number.isInteger(bookingId) || bookingId < 1) {
          return json({ error: "Reserva inválida" }, { status: 400 });
        }

        const sql = await getSql();
        const rows = await sql`
          select id, fee_cents, payment_status
          from bookings
          where id = ${bookingId}
          limit 1
        `;
        const booking = rows[0];
        if (!booking || booking.payment_status === "pagado") {
          return json({ error: "Reserva no encontrada o ya pagada" }, { status: 404 });
        }

        const session = await stripe.checkout.sessions.create({
          mode: "payment",
          payment_method_types: ["card"],
          line_items: [
            {
              price_data: {
                currency: "eur",
                product_data: {
                  name: `Tarifa de servicio · Reserva ${bookingId}`,
                  description: "ComparteGalicia",
                },
                unit_amount: booking.fee_cents || FEE_CENTS,
              },
              quantity: 1,
            },
          ],
          metadata: { bookingId: String(bookingId) },
          success_url: `${process.env.BETTER_AUTH_URL || "https://compartegalicia.vercel.app"}/reserva/${bookingId}?paid=1`,
          cancel_url: `${process.env.BETTER_AUTH_URL || "https://compartegalicia.vercel.app"}/reserva/${bookingId}`,
        });

        return json({ url: session.url });
      },
    },
  },
});
