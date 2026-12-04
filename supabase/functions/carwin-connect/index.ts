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
      return new Response(JSON.stringify({ error: "Solo el administrador puede consultar CARWIN CONNECT." }), {
        status: 403,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const token = Deno.env.get("CARWIN_CONNECT_TOKEN");
    if (!token) {
      return new Response(
        JSON.stringify({ error: "pending_secret", message: "Integración pendiente de configuración: falta el secreto CARWIN_CONNECT_TOKEN." }),
        { status: 503, headers: { ...corsHeaders, "Content-Type": "application/json" } },
      );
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
