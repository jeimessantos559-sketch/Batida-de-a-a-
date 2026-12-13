import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useRef, useState, type CSSProperties, type FormEvent, type ReactNode } from "react";
import type { Session, SupabaseClient } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import { makeBatidaDb } from "@/lib/batidaDb";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Jhevi Sweet" },
      { name: "description", content: "Clientes, pedidos, produção, gastos e preços da Jhevi Sweet" },
      { name: "robots", content: "noindex, nofollow" },
      { name: "theme-color", content: "#14040f" },
    ],
  }),
  component: Index,
});

type InstallEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<unknown> };
type Theme = "light" | "dark";

// O login é por usuário (ex.: jeimes.santos). Por dentro, cada usuário vira um e-mail da conta
// e a senha ganha um complemento fixo, porque o sistema de contas exige pelo menos 6 caracteres.
const DOMAIN = "batida-acai.app";
const PAD = "#batida";
const toEmail = (u: string) => `${u.trim().toLowerCase().replace(/@.*$/, "")}@${DOMAIN}`;
const toPass = (p: string) => `${p}${PAD}`;
// O sistema de contas pede a senha atual junto com a nova (configuração de segurança).
type UpdateArgs = Parameters<typeof supabase.auth.updateUser>[0];
const newPass = (p: string, old: string) =>
  ({ password: toPass(p), current_password: toPass(old), data: { must_change: false } }) as unknown as UpdateArgs;

const COLORS: Record<Theme, { bg: string; card: string; ink: string; mute: string; line: string; brand: string; brandInk: string }> = {
  light: { bg: "#fff5fa", card: "#ffffff", ink: "#2a0620", mute: "#7a4a6a", line: "#f3d3e6", brand: "#c2127a", brandInk: "#ffffff" },
  dark: { bg: "#14040f", card: "#23081c", ink: "#fff0f8", mute: "#d9a9c8", line: "#4a1a3e", brand: "#ff4fb6", brandInk: "#14040f" },
};

function readTheme(): Theme {
  try {
    return localStorage.getItem("batida-theme") === "dark" ? "dark" : "light";
  } catch {
    return "light";
  }
}

function msgOf(e: unknown): string {
  const m = String((e as { message?: string })?.message ?? e ?? "");
  if (/invalid login|invalid credentials/i.test(m)) return "Usuário ou senha incorretos.";
  if (/fetch|network|failed|offline/i.test(m)) return "Sem internet. Conecte para entrar.";
  if (/same.*password|different from the old/i.test(m)) return "A nova senha precisa ser diferente da atual.";
  if (/current password/i.test(m)) return "Senha atual incorreta.";
  if (/weak|pwned|leaked/i.test(m)) return "Essa senha é muito fácil. Escolha outra.";
  return m || "Não foi possível continuar. Tente de novo.";
}

const VAPID_PUBLIC = "BEnuPdc9ocfdS5ZZAELBeUIknjZRwxKdO9_qB945thFLkus4icf-z3oFaElwRTcxNxluBvHUTBzR2jvi2yvxrT8";

function keyBytes(k: string): Uint8Array {
  const s = k.replace(/-/g, "+").replace(/_/g, "/");
  const r = atob(s + "=".repeat((4 - (s.length % 4)) % 4));
  return Uint8Array.from(r, (c) => c.charCodeAt(0));
}

function makePush(sb: SupabaseClient) {
  const supported = () =>
    typeof window !== "undefined" && "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;
  const reg = async () => {
    if (!supported()) throw new Error("Este celular não aceita avisos por aqui.");
    return await Promise.race([
      navigator.serviceWorker.ready,
      new Promise<never>((_, rej) => setTimeout(() => rej(new Error("O app ainda está carregando. Tente de novo.")), 10000)),
    ]);
  };
  return {
    supported,
    permission: () => (supported() ? Notification.permission : "unsupported"),
    // Este aparelho está recebendo o aviso? Devolve {endpoint, hour} ou null.
    status: async () => {
      if (!supported()) return null;
      const s = await (await reg()).pushManager.getSubscription();
      if (!s) return null;
      const { data, error } = await sb.from("push_subs").select("hour").eq("endpoint", s.endpoint).maybeSingle();
      if (error) throw new Error(msgOf(error));
      return data ? { endpoint: s.endpoint, hour: Number(data.hour) } : null;
    },
    // Ativa (ou muda o horário). O pedido de permissão vem primeiro, ainda dentro do toque no botão.
    enable: async (hour: number) => {
      const perm = supported() ? Notification.requestPermission() : Promise.resolve("denied" as NotificationPermission);
      if ((await perm) !== "granted") throw new Error("blocked");
      const pm = (await reg()).pushManager;
      const key = keyBytes(VAPID_PUBLIC);
      let s = await pm.getSubscription();
      const cur = s?.options?.applicationServerKey;
      if (s && cur && new Uint8Array(cur).join() !== key.join()) {
        await s.unsubscribe().catch(() => {});
        s = null;
      }
      if (!s) s = await pm.subscribe({ userVisibleOnly: true, applicationServerKey: key });
      const j = s.toJSON() as { endpoint: string; keys?: { p256dh?: string; auth?: string } };
      if (!j.keys?.p256dh || !j.keys?.auth) throw new Error("O celular não devolveu as chaves do aviso. Tente de novo.");
      const { error } = await sb
        .from("push_subs")
        .upsert(
          { endpoint: j.endpoint, p256dh: j.keys.p256dh, auth: j.keys.auth, hour, updated_at: new Date().toISOString() },
          { onConflict: "endpoint" },
        );
      if (error) throw new Error(msgOf(error));
      return { endpoint: j.endpoint, hour };
    },
    disable: async () => {
      const s = await (await reg()).pushManager.getSubscription();
      if (!s) return;
      const { error } = await sb.from("push_subs").delete().eq("endpoint", s.endpoint);
      if (error) throw new Error(msgOf(error));
      await s.unsubscribe().catch(() => {});
    },
    // Manda um aviso de teste só para este aparelho.
    test: async () => {
      const s = await (await reg()).pushManager.getSubscription();
      if (!s) throw new Error("Ative o aviso primeiro.");
      const { data, error } = await sb.functions.invoke("cobranca-aviso", { body: { endpoint: s.endpoint, test: true } });
      if (error) {
        let m = "";
        try {
          m = (await (error as { context?: Response }).context?.json())?.error ?? "";
        } catch {
          /* sem detalhe */
        }
        throw new Error(m || msgOf(error));
      }
      const d = data as { ok?: boolean; status?: number; error?: string };
      if (!d?.ok) throw new Error(d?.error || `O serviço de avisos recusou (código ${d?.status ?? "?"}).`);
      return d;
    },
  };
}

function Index() {
  const [theme, setTheme] = useState<Theme>("light");
  const [session, setSession] = useState<Session | null>(null);
  const [checking, setChecking] = useState(true);
  const [install, setInstall] = useState<InstallEvent | null>(null);
  const dbReady = useRef(false);

  useEffect(() => {
    setTheme(readTheme());
    (window as unknown as { batidaTheme: (t: Theme) => void }).batidaTheme = (t) => setTheme(t);
    supabase.auth
      .getSession()
      .then(({ data }) => setSession(data.session))
      .finally(() => setChecking(false));
    const { data: sub } = supabase.auth.onAuthStateChange((_e, s) => setSession(s));
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(() => {});
    }
    const onPrompt = (e: Event) => {
      e.preventDefault();
      setInstall(e as InstallEvent);
    };
    const onInstalled = () => setInstall(null);
    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      sub.subscription.unsubscribe();
      window.removeEventListener("beforeinstallprompt", onPrompt);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  const meta = (session?.user.user_metadata ?? {}) as { usuario?: string; nome?: string; must_change?: boolean };
  const mustChange = !!session && meta.must_change === true;
  const user = meta.usuario || session?.user.email?.replace(`@${DOMAIN}`, "") || "";

  if (session && !mustChange && !dbReady.current) {
    dbReady.current = true;
    const w = window as unknown as { batidaDb: unknown; batidaAuth: unknown };
    w.batidaDb = makeBatidaDb(supabase);
    // Fotos dos sabores (página de pedidos): envia para a pasta pública "sabores" e devolve o endereço.
    (window as unknown as { batidaStorage: unknown }).batidaStorage = {
      upload: async (file: Blob, name: string) => {
        const path = name.replace(/[^a-z0-9._-]/gi, "_");
        const { error } = await supabase.storage
          .from("sabores")
          .upload(path, file, { upsert: true, contentType: file.type || "image/jpeg", cacheControl: "31536000" });
        if (error) throw new Error(msgOf(error));
        return supabase.storage.from("sabores").getPublicUrl(path).data.publicUrl;
      },
    };
    // Aviso diário de cobranças: notificação no celular mesmo com o app fechado.
    // A chave abaixo é pública (a privada fica só no cofre do Supabase).
    (window as unknown as { batidaPush: unknown }).batidaPush = makePush(supabase as unknown as SupabaseClient);
    w.batidaAuth = {
      user,
      changePassword: async (p: string, old: string) => {
        const { error } = await supabase.auth.updateUser(newPass(p, old));
        if (error) throw new Error(msgOf(error));
      },
      signOut: async () => {
        try {
          const pending = JSON.parse(localStorage.getItem("batida-outbox-v1") || "[]") as unknown[];
          if (!pending.length) localStorage.removeItem("batida-cache-v1");
        } catch {
          /* segue */
        }
        await supabase.auth.signOut();
        window.location.reload();
      },
    };
  }

  const c = COLORS[theme];
  const page: CSSProperties = { position: "fixed", inset: 0, background: c.bg, color: c.ink, overflow: "auto" };

  if (checking) return <main style={page} />;
  if (!session) return <Login theme={theme} onTheme={setTheme} />;
  if (mustChange) return <FirstPassword theme={theme} user={user} />;

  return (
    <main style={page}>
      <iframe
        src="/batida.html"
        title="Jhevi Sweet"
        style={{ border: 0, width: "100%", height: "100%", display: "block" }}
      />
      {install && (
        <button
          type="button"
          onClick={async () => {
            await install.prompt();
            await install.userChoice.catch(() => {});
            setInstall(null);
          }}
          style={{
            position: "fixed",
            right: 16,
            bottom: 90,
            zIndex: 10,
            padding: "12px 18px",
            borderRadius: 999,
            border: 0,
            background: "#ff2fa8",
            color: "#2a0620",
            fontWeight: 800,
            fontSize: 15,
            boxShadow: "0 6px 20px rgba(0,0,0,.35)",
            cursor: "pointer",
          }}
        >
          Instalar app
        </button>
      )}
    </main>
  );
}

function Shell({ theme, children, onTheme }: { theme: Theme; children: ReactNode; onTheme?: (t: Theme) => void }) {
  const c = COLORS[theme];
  return (
    <main
      style={{
        position: "fixed",
        inset: 0,
        background: c.bg,
        color: c.ink,
        overflow: "auto",
        fontFamily: 'system-ui,-apple-system,"Segoe UI",Roboto,sans-serif',
      }}
    >
      {onTheme && (
        <button
          type="button"
          aria-label="Trocar tema claro ou escuro"
          onClick={() => {
            const t: Theme = theme === "dark" ? "light" : "dark";
            try {
              localStorage.setItem("batida-theme", t);
            } catch {
              /* segue */
            }
            onTheme(t);
          }}
          style={{
            position: "absolute",
            right: 16,
            top: 16,
            width: 42,
            height: 42,
            borderRadius: 999,
            border: `1px solid ${c.line}`,
            background: c.card,
            color: c.ink,
            fontSize: 19,
            cursor: "pointer",
          }}
        >
          {theme === "dark" ? "☀️" : "🌙"}
        </button>
      )}
      <div style={{ maxWidth: 420, margin: "0 auto", padding: "64px 20px 40px" }}>
        <div style={{ textAlign: "center", marginBottom: 24 }}>
          <img
            src="/brand/logo-192.png"
            alt="Logo Jhevi Sweet"
            width={120}
            height={120}
            style={{ width: 120, height: 120, borderRadius: "50%", display: "inline-block", boxShadow: "0 6px 20px rgba(160,10,100,.35)" }}
          />
          <h1 style={{ fontSize: 24, margin: "10px 0 4px" }}>Jhevi Sweet</h1>
        </div>
        <div style={{ background: c.card, border: `1px solid ${c.line}`, borderRadius: 20, padding: 20 }}>{children}</div>
      </div>
    </main>
  );
}

function useStyles(theme: Theme) {
  const c = COLORS[theme];
  const label: CSSProperties = { display: "block", fontSize: 14, fontWeight: 700, color: c.mute, margin: "14px 0 6px" };
  const input: CSSProperties = {
    width: "100%",
    boxSizing: "border-box",
    font: "inherit",
    fontSize: 17,
    color: c.ink,
    background: c.bg,
    border: `1px solid ${c.line}`,
    borderRadius: 12,
    padding: "13px 14px",
  };
  const btn: CSSProperties = {
    width: "100%",
    minHeight: 52,
    marginTop: 18,
    border: 0,
    borderRadius: 14,
    background: c.brand,
    color: c.brandInk,
    fontSize: 17,
    fontWeight: 800,
    cursor: "pointer",
  };
  const err: CSSProperties = { color: theme === "dark" ? "#ff8a80" : "#b3261e", fontWeight: 700, margin: "12px 0 0", minHeight: 20 };
  return { label, input, btn, err, c };
}

function Login({ theme, onTheme }: { theme: Theme; onTheme: (t: Theme) => void }) {
  const s = useStyles(theme);
  const [u, setU] = useState("");
  const [p, setP] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!u.trim() || !p) {
      setError("Digite o usuário e a senha.");
      return;
    }
    setBusy(true);
    setError("");
    const { error: er } = await supabase.auth.signInWithPassword({ email: toEmail(u), password: toPass(p) });
    setBusy(false);
    if (er) setError(msgOf(er));
  };

  return (
    <Shell theme={theme} onTheme={onTheme}>
      <form onSubmit={submit}>
        <h2 style={{ fontSize: 20, margin: 0 }}>Entrar</h2>
        <label htmlFor="lu" style={s.label}>
          Usuário
        </label>
        <input
          id="lu"
          style={s.input}
          value={u}
          onChange={(e) => setU(e.target.value)}
          autoCapitalize="none"
          autoCorrect="off"
          autoComplete="username"
          placeholder="ex.: jeimes.santos"
        />
        <label htmlFor="lp" style={s.label}>
          Senha
        </label>
        <input
          id="lp"
          type="password"
          style={s.input}
          value={p}
          onChange={(e) => setP(e.target.value)}
          autoComplete="current-password"
        />
        <button type="submit" style={{ ...s.btn, opacity: busy ? 0.6 : 1 }} disabled={busy}>
          {busy ? "Entrando…" : "Entrar"}
        </button>
        <p role="alert" style={s.err}>
          {error}
        </p>
      </form>
    </Shell>
  );
}

function FirstPassword({ theme, user }: { theme: Theme; user: string }) {
  const s = useStyles(theme);
  const [a, setA] = useState("");
  const [b, setB] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (a.length < 4) {
      setError("A senha precisa ter pelo menos 4 caracteres.");
      return;
    }
    if (a === "1234") {
      setError("Escolha uma senha diferente de 1234.");
      return;
    }
    if (a !== b) {
      setError("As duas senhas não são iguais.");
      return;
    }
    setBusy(true);
    setError("");
    const { error: er } = await supabase.auth.updateUser(newPass(a, "1234"));
    setBusy(false);
    if (er) setError(msgOf(er));
    else await supabase.auth.refreshSession();
  };

  return (
    <Shell theme={theme}>
      <form onSubmit={submit}>
        <h2 style={{ fontSize: 20, margin: 0 }}>Crie sua senha</h2>
        <p style={{ color: s.c.mute, margin: "6px 0 0" }}>
          Olá, {user}! Este é seu primeiro acesso. Escolha uma senha nova para continuar.
        </p>
        <label htmlFor="np1" style={s.label}>
          Nova senha (mínimo 4 caracteres)
        </label>
        <input id="np1" type="password" style={s.input} value={a} onChange={(e) => setA(e.target.value)} autoComplete="new-password" />
        <label htmlFor="np2" style={s.label}>
          Repita a nova senha
        </label>
        <input id="np2" type="password" style={s.input} value={b} onChange={(e) => setB(e.target.value)} autoComplete="new-password" />
        <button type="submit" style={{ ...s.btn, opacity: busy ? 0.6 : 1 }} disabled={busy}>
          {busy ? "Salvando…" : "Salvar e entrar"}
        </button>
        <p role="alert" style={s.err}>
          {error}
        </p>
        <button
          type="button"
          onClick={() => void supabase.auth.signOut()}
          style={{ ...s.btn, background: "transparent", color: s.c.ink, border: `1px solid ${s.c.line}`, marginTop: 8 }}
        >
          Voltar
        </button>
      </form>
    </Shell>
  );
}
