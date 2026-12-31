import { createFileRoute } from "@tanstack/react-router";
import { json } from "@tanstack/react-start";
import { getSql } from "@/lib/db";
import { verifyAdminToken } from "@/lib/admin-auth";

export const Route = createFileRoute("/api/admin/confirm")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const token = request.headers.get("x-admin-token");
        if (!verifyAdminToken(token)) {
          return json({ error: "No autorizado" }, { status: 401 });
        }

        const body = await request.json();
        const id = Number(body?.id);
        if (!Number.isInteger(id) || id < 1) {
          return json({ error: "ID inválido" }, { status: 400 });
        }

        const sql = await getSql();
        const rows = await sql`
          update bookings
          set payment_status = 'pagado'
          where id = ${id} and payment_status = 'pendiente'
          returning id
        `;

        if (rows.length === 0) {
          return json({ error: "No se ha podido confirmar" }, { status: 404 });
        }
        return json({ ok: true });
      },
    },
  },
});
