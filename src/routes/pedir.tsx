import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";

// Página pública de pedidos: o cliente escolhe os sabores e o pedido cai na aba Pedidos do app.
// Só usa duas funções seguras do banco: public_menu (sabores e preços) e place_order (cria o pedido);
// os pagamentos pelo Mercado Pago passam pelas funções pagar-cartao e pagar-mp do Supabase.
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
  const [src, setSrc] = useState("");

  useEffect(() => {
    const rpc = (supabase as unknown as { rpc: Rpc }).rpc.bind(supabase);
    const call = async (fn: string, args?: Record<string, unknown>) => {
      const r = await rpc(fn, args);
      if (r.error) throw new Error(r.error.message);
      return r.data;
    };
    // Pagamentos pelo Mercado Pago: a cobrança é feita no servidor (funções do Supabase),
    // que guardam o Access Token do Mercado Pago. O site nunca vê o token.
    const post = async (fn: string, args: Record<string, unknown>) => {
      const base = String(import.meta.env.VITE_SUPABASE_URL || "").replace(/\/+$/, "");
      const key = String(import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY || "");
      let r: Response;
      try {
        r = await fetch(`${base}/functions/v1/${fn}`, {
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
      // cartão dentro do site (função pagar-cartao)
      card: (args: Record<string, unknown>) => post("pagar-cartao", args),
      // conta Mercado Pago: abre o pagamento e confere na volta (função pagar-mp)
      mp: (args: Record<string, unknown>) => post("pagar-mp", args),
      go: (url: string) => {
        if (/^https:\/\/([a-z0-9-]+\.)*mercadopago\.com(\.br)?\//.test(url)) window.location.assign(url);
      },
      // tira da barra de endereço os dados da volta do Mercado Pago
      clean: () => window.history.replaceState(null, "", "/pedir"),
    };
    setSrc("/pedir.html" + window.location.search);
  }, []);

  return (
    <main style={{ position: "fixed", inset: 0, background: "#fff5fa" }}>
      {src && (
        <iframe
          src={src}
          title="Faça seu pedido · Jhevi Sweet"
          allow="web-share; clipboard-write"
          style={{ border: 0, width: "100%", height: "100%", display: "block" }}
        />
      )}
    </main>
  );
}
