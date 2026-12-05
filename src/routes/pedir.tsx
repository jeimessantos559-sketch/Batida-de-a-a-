import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";

// Página pública de pedidos: o cliente escolhe os sabores e o pedido cai na aba Pedidos do app.
// Só usa duas funções seguras do banco: public_menu (sabores e preços) e place_order (cria o pedido).
export const Route = createFileRoute("/pedir")({
  head: () => ({
    meta: [
      { title: "Faça seu pedido · Jhevi Sweet" },
      { name: "description", content: "Jhevi Sweet: escolha seus sabores de batida de açaí e faça seu pedido" },
      { property: "og:title", content: "Faça seu pedido · Jhevi Sweet" },
      { property: "og:image", content: "/brand/logo-512.png" },
      { name: "theme-color", content: "#14040f" },
    ],
  }),
  component: Pedir,
});

type RpcResult = { data: unknown; error: { message: string } | null };
type Rpc = (fn: string, args?: Record<string, unknown>) => PromiseLike<RpcResult>;

function Pedir() {
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const rpc = (supabase as unknown as { rpc: Rpc }).rpc.bind(supabase);
    const call = async (fn: string, args?: Record<string, unknown>) => {
      const r = await rpc(fn, args);
      if (r.error) throw new Error(r.error.message);
      return r.data;
    };
    // Pagamento com cartão: a cobrança é feita no servidor (função pagar-cartao do Supabase),
    // que guarda o Access Token do Mercado Pago. O site só manda o token do cartão gerado pelo Mercado Pago.
    const card = async (args: Record<string, unknown>) => {
      const base = String(import.meta.env.VITE_SUPABASE_URL || "").replace(/\/+$/, "");
      const key = String(import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY || "");
      let r: Response;
      try {
        r = await fetch(`${base}/functions/v1/pagar-cartao`, {
          method: "POST",
          headers: { "Content-Type": "application/json", apikey: key },
          body: JSON.stringify(args),
        });
      } catch {
        throw new Error("Sem internet. Confira a conexão e tente de novo.");
      }
      const j = (await r.json().catch(() => ({}))) as { error?: string };
      if (!r.ok || j.error) throw new Error(j.error || "Não foi possível concluir o pagamento.");
      return j;
    };
    (window as unknown as { batidaPublic: unknown }).batidaPublic = {
      menu: () => call("public_menu"),
      place: (args: Record<string, unknown>) => call("place_order", args),
      card,
    };
    setReady(true);
  }, []);

  return (
    <main style={{ position: "fixed", inset: 0, background: "#fff5fa" }}>
      {ready && (
        <iframe
          src="/pedir.html"
          title="Faça seu pedido · Jhevi Sweet"
          style={{ border: 0, width: "100%", height: "100%", display: "block" }}
        />
      )}
    </main>
  );
}
