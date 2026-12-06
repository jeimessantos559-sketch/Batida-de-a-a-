// Aviso do Mercado Pago quando um pagamento muda (ex.: cartão "em análise" que foi aprovado depois).
// Não confia no que chega: busca o pagamento direto no Mercado Pago com o Access Token e só então
// atualiza os pedidos ligados a ele (cartão: external_reference = ids dos pedidos;
// conta Mercado Pago: external_reference = código do pedido guardado em mp_checkouts).
import { createClient } from "npm:@supabase/supabase-js@2";

Deno.serve(async (req) => {
  const ok = () => new Response("ok", { status: 200 });
  const url = new URL(req.url);
  let id = url.searchParams.get("data.id") ?? url.searchParams.get("id");
  let type = url.searchParams.get("type") ?? url.searchParams.get("topic");
  try {
    const b = await req.json();
    id = id ?? (b?.data?.id ? String(b.data.id) : null);
    type = type ?? b?.type ?? b?.topic ?? null;
  } catch { /* sem corpo */ }
  if (!id || !/^\d+$/.test(id) || (type && type !== "payment")) return ok();
  const token = Deno.env.get("MP_ACCESS_TOKEN");
  if (!token) return ok();
  const r = await fetch(`https://api.mercadopago.com/v1/payments/${id}`, { headers: { Authorization: `Bearer ${token}` } });
  if (!r.ok) return ok();
  const p = await r.json();
  const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
  const ext = String(p.external_reference ?? "");
  // Pagamento pela conta Mercado Pago (Checkout Pro): o pedido é criado aqui quando aprova.
  if (/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(ext)) {
    const { error } = await sb.rpc("mp_confirm", {
      p_ref: ext,
      p_pay: {
        id: String(p.id ?? ""), status: String(p.status ?? ""), status_detail: String(p.status_detail ?? ""),
        payment_type_id: String(p.payment_type_id ?? ""), transaction_amount: Number(p.transaction_amount) || 0,
      },
    });
    if (error) {
      console.error("mp_confirm", error);
      return new Response("erro", { status: 500 }); // o Mercado Pago tenta de novo depois
    }
    return ok();
  }
  // Pagamento com cartão dentro do site: external_reference = ids dos pedidos.
  const ids = ext.split(",").filter((x) => /^[a-z0-9]{6,40}$/.test(x));
  if (!ids.length) return ok();
  const { data } = await sb.from("docs").select("id,data").in("id", ids);
  for (const d of data ?? []) {
    const patch = p.status === "approved"
      ? { paid: true, paidAt: d.data.paidAt || Date.now(), paidMethod: "cartao", mpId: String(p.id), mpStatus: "approved" }
      : { mpId: String(p.id), mpStatus: p.status };
    await sb.from("docs").update({ data: { ...d.data, ...patch } }).eq("id", d.id);
  }
  return ok();
});
