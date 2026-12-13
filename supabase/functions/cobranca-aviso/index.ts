// Aviso diário de cobranças no celular (Web Push).
// - Chamado pelo agendamento do banco (pg_cron, a cada 20 min) com o cabeçalho x-cron:
//   para cada aparelho cadastrado cujo horário escolhido é a hora atual (Brasília) e que ainda
//   não recebeu o aviso hoje, manda "Hoje tem N cobranças (R$ X)" se houver alguma vencendo.
// - Chamado pelo app (usuário membro logado) com {endpoint, test:true}: manda um aviso de teste
//   só para aquele aparelho.
// As chaves VAPID e o segredo do agendamento ficam no cofre do Supabase (função push_cfg).
import { createClient } from "npm:@supabase/supabase-js@2";
import { sendPush, type Sub } from "./webpush.ts";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-cron",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (b: unknown, s = 200) =>
  new Response(JSON.stringify(b), { status: s, headers: { ...cors, "Content-Type": "application/json" } });

const URL_ = Deno.env.get("SUPABASE_URL")!;
const admin = createClient(URL_, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });

const brl = (v: number) => "R$ " + v.toFixed(2).replace(".", ",");
const cobr = (n: number) => (n === 1 ? "1 cobrança" : `${n} cobranças`);
// Brasília não tem horário de verão desde 2019: UTC-3 o ano todo.
const brNow = () => {
  const d = new Date(Date.now() - 3 * 3600e3);
  return { hour: d.getUTCHours(), day: d.toISOString().slice(0, 10) };
};

async function cobHoje(): Promise<{ n: number; v: number }> {
  const { data, error } = await admin.rpc("cob_hoje");
  if (error) throw new Error("cob_hoje: " + error.message);
  return { n: Number(data?.n ?? 0), v: Number(data?.v ?? 0) };
}

// deno-lint-ignore no-explicit-any
const toSub = (r: any): Sub => ({ endpoint: r.endpoint, p256dh: r.p256dh, auth: r.auth });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  try {
    const { data: cfg, error: ce } = await admin.rpc("push_cfg");
    if (ce || !cfg?.vapid_public || !cfg?.vapid_private) return json({ error: "Chaves do aviso não configuradas" }, 500);
    const vapid = { pub: cfg.vapid_public, priv: cfg.vapid_private, subject: "https://jhevisweet.site" };
    const { hour, day } = brNow();

    // ---- agendamento diário ----
    const cron = req.headers.get("x-cron");
    if (cron != null) {
      if (!cfg.cobranca_cron || cron !== cfg.cobranca_cron) return json({ error: "não autorizado" }, 401);
      // Sonda de manutenção: manda um aviso de teste para uma assinatura informada (não grava nada).
      const pb = await req.json().catch(() => ({}));
      if (pb?.probe?.endpoint) {
        const r = await sendPush(toSub(pb.probe), { title: "Jhevi Sweet · teste", body: "Teste de manutenção.", url: "/" }, vapid, 60);
        return json({ probe: true, status: r.status, text: r.text });
      }
      const { data: subs, error } = await admin.from("push_subs").select("*").eq("hour", hour)
        .or(`last_day.is.null,last_day.lt.${day}`);
      if (error) throw new Error(error.message);
      if (!subs?.length) return json({ ok: true, hour, sent: 0 });
      const c = await cobHoje();
      // Sem cobrança vencendo: não avisa (confere de novo na próxima rodada desta hora).
      if (!c.n) return json({ ok: true, hour, sent: 0, cobrancas: 0 });
      const msg = {
        title: "Jhevi Sweet",
        body: `Hoje tem ${cobr(c.n)} (${brl(c.v)}). Toque para cobrar todos.`,
        url: "/?cobrar=1",
        tag: "cobranca-" + day,
      };
      const out = [];
      for (const s of subs) {
        try {
          const r = await sendPush(toSub(s), msg, vapid);
          if (r.status === 404 || r.status === 410) await admin.from("push_subs").delete().eq("endpoint", s.endpoint);
          else if (r.status >= 200 && r.status < 300) {
            await admin.from("push_subs").update({ last_day: day, updated_at: new Date().toISOString() }).eq("endpoint", s.endpoint);
          }
          out.push({ status: r.status, text: r.status >= 300 ? r.text : undefined });
        } catch (e) {
          out.push({ status: 0, text: String(e).slice(0, 200) });
        }
      }
      return json({ ok: true, hour, cobrancas: c.n, results: out });
    }

    // ---- teste pelo app (só membros) ----
    const auth = req.headers.get("authorization") ?? "";
    if (!/^Bearer\s+\S+/i.test(auth)) return json({ error: "não autorizado" }, 401);
    const user = createClient(URL_, Deno.env.get("SUPABASE_ANON_KEY")!, {
      global: { headers: { Authorization: auth } },
      auth: { persistSession: false },
    });
    const { data: ok } = await user.rpc("is_member");
    if (ok !== true) return json({ error: "não autorizado" }, 403);
    const body = await req.json().catch(() => ({}));
    const endpoint = typeof body?.endpoint === "string" ? body.endpoint : "";
    if (!endpoint) return json({ error: "Aparelho não informado" }, 400);
    const { data: s } = await admin.from("push_subs").select("*").eq("endpoint", endpoint).maybeSingle();
    if (!s) return json({ error: "Este aparelho não está cadastrado para receber avisos" }, 404);
    const c = await cobHoje();
    const msg = {
      title: "Jhevi Sweet · teste",
      body: c.n
        ? `Os avisos estão funcionando ✓ Hoje tem ${cobr(c.n)} (${brl(c.v)}). Toque para cobrar todos.`
        : `Os avisos estão funcionando ✓ Hoje não tem cobrança vencendo. O aviso chega todo dia às ${s.hour}h quando tiver.`,
      url: c.n ? "/?cobrar=1" : "/",
      tag: "cobranca-teste",
    };
    const r = await sendPush(toSub(s), msg, vapid);
    if (r.status === 404 || r.status === 410) {
      await admin.from("push_subs").delete().eq("endpoint", endpoint);
      return json({ ok: false, status: r.status, error: "Este aparelho não aceita mais avisos. Ative de novo." }, 410);
    }
    return json({ ok: r.status >= 200 && r.status < 300, status: r.status, text: r.status >= 300 ? r.text : undefined, cobrancas: c.n });
  } catch (e) {
    return json({ error: String(e).slice(0, 300) }, 500);
  }
});
