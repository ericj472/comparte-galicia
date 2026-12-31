import { createFileRoute } from "@tanstack/react-router";
import { json } from "@tanstack/react-start";
import Stripe from "stripe";
import { getSql } from "@/lib/db";

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY ?? "", { apiVersion: "2024-11-20.acacia" });

export const Route = createFileRoute("/api/stripe/webhook")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const body = await request.text();
        const sig = request.headers.get("stripe-signature");
        const secret = process.env.STRIPE_WEBHOOK_SECRET;

        if (!sig || !secret) {
          return json({ error: "Missing signature" }, { status: 400 });
        }

        let event: Stripe.Event;
        try {
          event = stripe.webhooks.constructEvent(body, sig, secret);
        } catch {
          return json({ error: "Invalid signature" }, { status: 400 });
        }

        if (event.type === "checkout.session.completed") {
          const session = event.data.object as Stripe.Checkout.Session;
          const bookingId = Number(session.metadata?.bookingId);
          if (Number.isInteger(bookingId) && bookingId > 0) {
            const sql = await getSql();
            await sql`
              update bookings
              set payment_status = 'pagado'
              where id = ${bookingId} and payment_status = 'pendiente'
            `;
          }
        }

        return json({ received: true });
      },
    },
  },
});
