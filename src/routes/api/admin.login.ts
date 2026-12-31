import { createFileRoute } from "@tanstack/react-router";
import { json } from "@tanstack/react-start";
import crypto from "crypto";

export const Route = createFileRoute("/api/admin/login")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const body = await request.json();
        const password = String(body?.password ?? "");
        const expected = process.env.ADMIN_PASSWORD;

        if (!expected || password !== expected) {
          return json({ ok: false }, { status: 401 });
        }

        // Token válido 8 horas
        const token = crypto.randomBytes(32).toString("hex");
        const expires = Date.now() + 8 * 60 * 60 * 1000;

        // Guardamos el token en memoria simple (en producción real usarías Redis o DB)
        // Por simplicidad lo devolvemos y el cliente lo guarda en sessionStorage
        return json({
          ok: true,
          token,
          expires,
        });
      },
    },
  },
});
