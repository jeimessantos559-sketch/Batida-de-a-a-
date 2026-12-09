// Pagar pela conta Mercado Pago (Checkout Pro) na página de pedidos.
// 1) {order}: confere o pedido, guarda em mp_checkouts e abre o pagamento no Mercado Pago (devolve o link).
// 2) {confirm:{ref,payment_id}}: na volta do Mercado Pago, confere o pagamento direto no Mercado Pago
//    e, se aprovado, cria o pedido já pago (uma única vez; o aviso mp-webhook faz o mesmo).
// O Access Token fica só no segredo MP_ACCESS_TOKEN do Supabase (nunca no site).
import { createClient } from "npm:@supabase/supabase-js@2";

// Depois de pagar, o cliente volta para o mesmo endereço em que fez o pedido
// (o carrinho e "Meus pedidos" ficam guardados no navegador, por endereço).
const SITES = ["https://jhevisweet.site", "https://www.jhevisweet.site", "https://batida-de-acai.vercel.app"];
const siteOf = (req: Request) => {
  const o = req.headers.get("origin") ?? "";
  return SITES.includes(o) ? o : "https://batida-de-acai.vercel.app";
};
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (b: unknown, s = 200) =>
  new Response(JSON.stringify(b), { status: s, headers: { ...cors, "Content-Type": "application/json" } });

// horário de Brasília no formato que o Mercado Pago pede (ex.: 2026-12-05T22:00:00.000-03:00)
const brt = (t: number) => new Date(t - 3 * 3600e3).toISOString().replace("Z", "-03:00");

// deno-lint-ignore no-explicit-any
const payInfo = (p: any) => ({
  id: String(p.id ?? ""),
  status: String(p.status ?? ""),
  status_detail: String(p.status_detail ?? ""),
  payment_type_id: String(p.payment_type_id ?? ""),
  transaction_amount: Number(p.transaction_amount) || 0,
});

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json({ error: "Use POST" }, 405);
  const token = Deno.env.get("MP_ACCESS_TOKEN");
  if (!token) return json({ error: "O pagamento pelo Mercado Pago ainda não está ativado. Escolha Pix." }, 400);
  const base = Deno.env.get("SUPABASE_URL")!;
  const sb = createClient(base, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
  // deno-lint-ignore no-explicit-any
  let body: any;
  try {
    body = await req.json();
  } catch {
    return json({ error: "Pedido inválido." }, 400);
  }

  // Volta do Mercado Pago
  if (body?.confirm) {
    const ref = String(body.confirm.ref ?? "");
    const pid = String(body.confirm.payment_id ?? "");
    if (!UUID.test(ref)) return json({ error: "Pagamento não encontrado." }, 404);
    let pay: ReturnType<typeof payInfo> | null = null;
    if (/^\d+$/.test(pid)) {
      const r = await fetch(`https://api.mercadopago.com/v1/payments/${pid}`, { headers: { Authorization: `Bearer ${token}` } });
      const p = await r.json().catch(() => ({}));
      if (r.ok && String(p?.external_reference ?? "") === ref) pay = payInfo(p);
    }
    const { data, error } = await sb.rpc("mp_confirm", { p_ref: ref, p_pay: pay ?? {} });
    if (error) {
      console.error("mp_confirm", error);
      return json({ error: "Se o pagamento saiu, seu pedido entra sozinho em instantes. Tente de novo daqui a pouco." }, 500);
    }
    if (!data?.ok && data?.status === "desconhecido") return json({ error: "Pagamento não encontrado." }, 404);
    return json(data);
  }

  // Abrir o pagamento
  const o = body?.order ?? {};
  const { data: q, error: qe } = await sb.rpc("mp_checkout_new", {
    p_name: o.name ?? "", p_phone: o.phone ?? "", p_items: Array.isArray(o.items) ? o.items : [],
    p_delivery: o.delivery || null, p_addr: o.addr ?? "", p_note: o.note ?? "",
  });
  if (qe) return json({ error: qe.message }, 400);
  const g = Number(q?.garrafas) || 0;
  const valor = Math.round(Number(q?.valor) * 100) / 100;
  if (!q?.ref || !(valor > 0)) return json({ error: "Não foi possível montar o pedido." }, 400);
  const now = Date.now();
  const SITE = siteOf(req);
  const pref = {
    items: [{
      id: "batida",
      title: `Batida de Açaí Jhevi Sweet - ${g} garrafa${g === 1 ? "" : "s"}`,
      quantity: 1,
      unit_price: valor,
      currency_id: "BRL",
    }],
    payer: { name: String(o.name ?? "").trim().slice(0, 60) },
    external_reference: q.ref,
    notification_url: `${base}/functions/v1/mp-webhook`,
    back_urls: {
      success: `${SITE}/pedir?mp=ok`,
      pending: `${SITE}/pedir?mp=pendente`,
      failure: `${SITE}/pedir?mp=falhou`,
    },
    auto_return: "approved",
    statement_descriptor: "JHEVI SWEET",
    payment_methods: { excluded_payment_types: [{ id: "ticket" }], installments: 1 },
    expires: true,
    expiration_date_from: brt(now - 60e3),
    expiration_date_to: brt(now + 2 * 3600e3),
  };
  const r = await fetch("https://api.mercadopago.com/checkout/preferences", {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify(pref),
  });
  const p = await r.json().catch(() => ({}));
  const url = token.startsWith("TEST-") ? (p?.sandbox_init_point ?? p?.init_point) : p?.init_point;
  if (!r.ok || !url) {
    console.error("mercado pago recusou a preferência", r.status, JSON.stringify(p).slice(0, 500));
    await sb.from("mp_checkouts").delete().eq("ref", q.ref);
    return json({ error: "Não foi possível abrir o Mercado Pago agora. Tente de novo ou pague no Pix." }, 502);
  }
  await sb.from("mp_checkouts").update({ pref_id: String(p.id ?? "") }).eq("ref", q.ref);
  return json({ ok: true, url, ref: q.ref, valor, garrafas: g });
});
