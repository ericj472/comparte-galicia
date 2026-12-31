import { createFileRoute } from "@tanstack/react-router";
import { json } from "@tanstack/react-start";
import { getSql } from "@/lib/db";

export const Route = createFileRoute("/api/admin/subscribe")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const body = await request.json();
        const subscription = body?.subscription;
        if (!subscription?.endpoint) {
          return json({ error: "Invalid" }, { status: 400 });
        }

        const sql = await getSql();
        await sql`
          INSERT INTO admin_push (endpoint, p256dh, auth)
          VALUES (${subscription.endpoint}, ${subscription.keys?.p256dh ?? ""}, ${subscription.keys?.auth ?? ""})
          ON CONFLICT (endpoint) DO UPDATE SET
            p256dh = EXCLUDED.p256dh,
            auth = EXCLUDED.auth
        `;

        return json({ ok: true });
      },
    },
  },
});
