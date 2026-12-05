// Pagamento com cartão (Mercado Pago) da página de pedidos.
// 1) cria o pedido (mesma validação da página), 2) cobra o cartão no Mercado Pago,
// 3) aprovado: marca o pedido como pago; recusado: apaga o pedido e explica o motivo.
// O Access Token fica só no segredo MP_ACCESS_TOKEN do Supabase (nunca no site).
import { createClient } from "npm:@supabase/supabase-js@2";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const MSG: Record<string, string> = {
  cc_rejected_insufficient_amount: "O cartão não tem limite suficiente.",
  cc_rejected_bad_filled_security_code: "O código de segurança (CVV) está incorreto.",
  cc_rejected_bad_filled_date: "A data de validade está incorreta.",
  cc_rejected_bad_filled_card_number: "O número do cartão está incorreto.",
  cc_rejected_bad_filled_other: "Confira os dados do cartão.",
  cc_rejected_call_for_authorize: "O banco pediu autorização. Ligue para o seu banco e tente de novo.",
  cc_rejected_card_disabled: "O cartão está bloqueado. Ligue para o banco para liberar.",
  cc_rejected_duplicated_payment: "Já existe um pagamento igual a este. Confira antes de tentar de novo.",
  cc_rejected_high_risk: "O pagamento foi recusado por segurança. Tente outro cartão ou pague no Pix.",
  cc_rejected_max_attempts: "Muitas tentativas com este cartão. Tente outro cartão ou pague no Pix.",
  cc_rejected_blacklist: "O pagamento foi recusado. Tente outro cartão ou pague no Pix.",
  cc_rejected_insufficient_data: "Faltam dados do cartão.",
  cc_rejected_invalid_installments: "Este cartão não aceita esse parcelamento.",
  cc_rejected_card_error: "Não foi possível processar o cartão. Tente de novo.",
  cc_rejected_other_reason: "O banco recusou o pagamento. Tente outro cartão ou pague no Pix.",
};

const json = (b: unknown, s = 200) =>
  new Response(JSON.stringify(b), { status: s, headers: { ...cors, "Content-Type": "application/json" } });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json({ error: "Use POST" }, 405);
  const token = Deno.env.get("MP_ACCESS_TOKEN");
  if (!token) return json({ error: "O pagamento com cartão ainda não está ativado. Escolha Pix." }, 400);
  const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
  let ids: string[] = [];
  try {
    const body = await req.json();
    const o = body?.order ?? {};
    const c = body?.card ?? {};
    if (!c.token || !c.payment_method_id) return json({ error: "Dados do cartão incompletos." }, 400);
    const { data: po, error: pe } = await sb.rpc("place_order", {
      p_name: o.name, p_phone: o.phone, p_items: o.items, p_delivery: o.delivery,
      p_method: "cartao", p_addr: o.addr ?? "", p_note: o.note ?? "",
    });
    if (pe) return json({ error: pe.message }, 400);
    ids = (po?.ids ?? []) as string[];
    const valor = Math.round(Number(po?.valor) * 100) / 100;
    if (!ids.length || !(valor > 0)) return json({ error: "Não foi possível montar o pedido." }, 400);
    const g = Number(po?.garrafas) || 0;
    const pr = await fetch("https://api.mercadopago.com/v1/payments", {
      method: "POST",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json", "X-Idempotency-Key": crypto.randomUUID() },
      body: JSON.stringify({
        transaction_amount: valor,
        token: c.token,
        description: `Batida de Açaí - ${g} garrafa${g === 1 ? "" : "s"}`,
        installments: Number(c.installments) || 1,
        payment_method_id: c.payment_method_id,
        issuer_id: c.issuer_id ? Number(c.issuer_id) : undefined,
        payer: { email: c.payer?.email, identification: c.payer?.identification },
        external_reference: ids.join(","),
        notification_url: `${Deno.env.get("SUPABASE_URL")}/functions/v1/mp-webhook`,
        statement_descriptor: "BATIDA ACAI",
      }),
    });
    const p = await pr.json().catch(() => ({}));
    if (!pr.ok || !p?.id) {
      await sb.from("docs").delete().in("id", ids);
      console.error("mercado pago recusou a requisição", pr.status, JSON.stringify(p).slice(0, 500));
      return json({ error: "Não foi possível processar o cartão. Confira os dados ou pague no Pix." }, 400);
    }
    if (p.status === "approved") {
      await mark(sb, ids, { paid: true, paidAt: Date.now(), paidMethod: "cartao", mpId: String(p.id), mpStatus: "approved" });
      return json({ ok: true, status: "approved", garrafas: g, valor });
    }
    if (p.status === "in_process" || p.status === "pending" || p.status === "authorized") {
      await mark(sb, ids, { mpId: String(p.id), mpStatus: p.status });
      return json({ ok: true, status: p.status, garrafas: g, valor });
    }
    await sb.from("docs").delete().in("id", ids);
    return json({ error: MSG[p.status_detail] ?? "O pagamento foi recusado. Tente outro cartão ou pague no Pix.", status: p.status }, 402);
  } catch (e) {
    console.error(e);
    if (ids.length) await sb.from("docs").delete().in("id", ids).then(() => {}, () => {});
    return json({ error: "Não foi possível concluir o pagamento. Tente de novo." }, 500);
  }
});

// deno-lint-ignore no-explicit-any
async function mark(sb: any, ids: string[], patch: Record<string, unknown>) {
  const { data } = await sb.from("docs").select("id,data").in("id", ids);
  for (const r of data ?? []) await sb.from("docs").update({ data: { ...r.data, ...patch } }).eq("id", r.id);
}
