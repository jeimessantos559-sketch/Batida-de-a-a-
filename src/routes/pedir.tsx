import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";

// Página pública de pedidos: o cliente escolhe os sabores e o pedido cai na aba Pedidos do app.
// Só usa duas funções seguras do banco: public_menu (sabores e preços) e place_order (cria o pedido);
// os pagamentos pelo Mercado Pago passam pelas funções pagar-cartao e pagar-mp do Supabase.
// Para aparecer no Google (palavras-chave e região de entrega).
const SITE = "https://jhevisweet.site";
const TITLE = "Batida de Açaí na Garrafa em Guarulhos e Itaquá | Jhevi Sweet";
const DESC =
  "Batida de açaí na garrafa: morango, maracujá, paçoca, Ninho, Nutella, Ovomaltine e mais. " +
  "Entrega em Bonsucesso, Piratininga, Guarulhos e Itaquá. Peça já!";
const KEYWORDS = [
  "batida de açaí", "batida de açaí na garrafa", "açaí na garrafa", "açaí delivery",
  "açaí em Guarulhos", "açaí em Itaquaquecetuba", "açaí Itaquá", "açaí Bonsucesso", "açaí Piratininga",
  "batida de açaí Guarulhos", "batida de açaí Itaquá", "açaí com Nutella", "açaí com Ninho",
  "açaí com Ovomaltine", "açaí de morango", "açaí de maracujá", "Jhevi Sweet",
].join(", ");
const LD = {
  "@context": "https://schema.org",
  "@type": "FoodEstablishment",
  name: "Jhevi Sweet",
  description: DESC,
  url: `${SITE}/pedir`,
  hasMenu: `${SITE}/pedir`,
  logo: `${SITE}/brand/logo-512.png`,
  image: `${SITE}/brand/capa.jpg`,
  servesCuisine: ["Açaí", "Batida de açaí"],
  priceRange: "R$",
  currenciesAccepted: "BRL",
  paymentAccepted: "Pix, Cartão, Mercado Pago",
  areaServed: [
    { "@type": "Place", name: "Bonsucesso, Guarulhos - SP" },
    { "@type": "Place", name: "Piratininga" },
    { "@type": "City", name: "Guarulhos - SP" },
    { "@type": "City", name: "Itaquaquecetuba - SP" },
  ],
};

export const Route = createFileRoute("/pedir")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESC },
      { name: "keywords", content: KEYWORDS },
      { name: "robots", content: "index, follow" },
      { name: "geo.region", content: "BR-SP" },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESC },
      { property: "og:url", content: `${SITE}/pedir` },
      { property: "og:site_name", content: "Jhevi Sweet" },
      { property: "og:locale", content: "pt_BR" },
      { property: "og:image", content: `${SITE}/brand/capa.jpg` },
      { property: "og:image:width", content: "1200" },
      { property: "og:image:height", content: "520" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "theme-color", content: "#14040f" },
    ],
    links: [{ rel: "canonical", href: `${SITE}/pedir` }],
    scripts: [{ type: "application/ld+json", children: JSON.stringify(LD) }],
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
