import { createClient } from "npm:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

const ADMIN_USER_ID = "9c806a5f-812c-4a07-bbd5-c0dd1c5909ad";

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 200, headers: corsHeaders });
  }

  try {
    const authHeader = req.headers.get("Authorization") ?? "";
    const jwt = authHeader.replace(/^Bearer\s+/i, "").trim();
    if (!jwt) {
      return new Response(JSON.stringify({ error: "Sesión requerida." }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_ANON_KEY") ?? "",
      { global: { headers: { Authorization: `Bearer ${jwt}` } } },
    );

    const { data: userData, error: userError } = await supabase.auth.getUser(jwt);
    if (userError || !userData?.user || userData.user.id !== ADMIN_USER_ID) {
      return new Response(JSON.stringify({ error: "Solo el administrador puede usar CARWIN CONNECT." }), {
        status: 403,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const url = new URL(req.url);
    const isWrite = req.method === "POST" && url.pathname.endsWith("/write-price");
    const token = Deno.env.get("CARWIN_CONNECT_TOKEN");
    if (!token) {
      return new Response(
        JSON.stringify({ error: "pending_secret", message: "Integración pendiente de configuración: falta el secreto CARWIN_CONNECT_TOKEN." }),
        { status: 503, headers: { ...corsHeaders, "Content-Type": "application/json" } },
      );
    }

    if (isWrite) {
      const writeToken = Deno.env.get("CARWIN_CONNECT_WRITE_TOKEN");
      if (!writeToken) {
        return new Response(
          JSON.stringify({ error: "pending_secret", message: "Falta el secreto CARWIN_CONNECT_WRITE_TOKEN." }),
          { status: 503, headers: { ...corsHeaders, "Content-Type": "application/json" } },
        );
      }
      const body = await req.json().catch(() => null);
      const items = Array.isArray(body?.precios) ? body.precios : [];
      const clean = items
        .map((p: unknown) => p as { patente?: unknown; precio_anterior?: unknown; precio?: unknown })
        .filter((p) => typeof p.patente === "string" && p.patente.trim() !== ""
          && typeof p.precio === "number" && Number.isFinite(p.precio) && p.precio > 0)
        .map((p) => ({
          patente: (p.patente as string).trim().toUpperCase(),
          precio_anterior: typeof p.precio_anterior === "number" && Number.isFinite(p.precio_anterior) ? p.precio_anterior : undefined,
          precio: p.precio as number,
        }));
      if (!clean.length) {
        return new Response(JSON.stringify({ error: "No hay cambios de precio válidos para enviar." }), {
          status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      const resultados: { patente: string; ok: boolean; mensaje?: string }[] = [];
      for (const item of clean) {
        try {
          const upstream = await fetch("https://carwin-web-v11.onrender.com/api/connect/v2/price", {
            method: "POST",
            headers: {
              Authorization: `Bearer ${token}`,
              "X-Carwin-Write-Token": writeToken,
              "Content-Type": "application/json",
            },
            body: JSON.stringify(item),
          });
          const payload = await upstream.json().catch(() => null);
          if (!upstream.ok || payload?.ok === false) {
            resultados.push({ patente: item.patente, ok: false, mensaje: payload?.message ?? payload?.error ?? `La API de CARWIN.CL rechazó la escritura (${upstream.status}).` });
          } else {
            resultados.push({ patente: item.patente, ok: true });
          }
        } catch (_err) {
          resultados.push({ patente: item.patente, ok: false, mensaje: "Error de red al contactar CARWIN.CL." });
        }
      }
      const anyOk = resultados.some((r) => r.ok);
      const allOk = resultados.every((r) => r.ok);
      return new Response(JSON.stringify({ ok: anyOk, resultados, parcial: anyOk && !allOk }), {
        status: allOk ? 200 : anyOk ? 207 : 502,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const upstream = await fetch("https://carwin-web-v11.onrender.com/api/connect/v1/stock", {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!upstream.ok) {
      return new Response(
        JSON.stringify({ error: `La API de CARWIN.CL respondió ${upstream.status}.` }),
        { status: 502, headers: { ...corsHeaders, "Content-Type": "application/json" } },
      );
    }

    const payload = await upstream.json();
    if (!payload || payload.ok !== true || !Array.isArray(payload.vehiculos)) {
      return new Response(
        JSON.stringify({ error: "Respuesta inesperada de la API de CARWIN.CL." }),
        { status: 502, headers: { ...corsHeaders, "Content-Type": "application/json" } },
      );
    }

    return new Response(JSON.stringify({ ok: true, modo: payload.modo, origen: payload.origen, total: payload.total, vehiculos: payload.vehiculos }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (err) {
    return new Response(
      JSON.stringify({ error: err instanceof Error ? err.message : "Error interno." }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } },
    );
  }
});
