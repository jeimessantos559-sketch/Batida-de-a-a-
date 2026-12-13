// Envio de notificação Web Push (RFC 8291 aes128gcm + VAPID RFC 8292) só com WebCrypto,
// sem biblioteca externa. Funciona no Supabase (Deno) e no Node 22 (para testes).

export type Sub = { endpoint: string; p256dh: string; auth: string };
export type Vapid = { pub: string; priv: string; subject: string };

const te = new TextEncoder();

export const b64u = {
  enc(b: Uint8Array): string {
    let s = "";
    for (const x of b) s += String.fromCharCode(x);
    return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  },
  dec(s: string): Uint8Array {
    s = s.replace(/-/g, "+").replace(/_/g, "/");
    while (s.length % 4) s += "=";
    const r = atob(s), o = new Uint8Array(r.length);
    for (let i = 0; i < r.length; i++) o[i] = r.charCodeAt(i);
    return o;
  },
};

const cat = (...a: Uint8Array[]) => {
  const o = new Uint8Array(a.reduce((t, x) => t + x.length, 0));
  let p = 0;
  for (const x of a) { o.set(x, p); p += x.length; }
  return o;
};

async function hmac(key: Uint8Array, data: Uint8Array): Promise<Uint8Array> {
  const k = await crypto.subtle.importKey("raw", key, { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return new Uint8Array(await crypto.subtle.sign("HMAC", k, data));
}

// Criptografa o conteúdo para a assinatura do navegador (um único registro aes128gcm).
// `salt` e `eph` só são passados nos testes; no uso normal são aleatórios.
export async function encrypt(sub: Sub, payload: Uint8Array, salt?: Uint8Array, eph?: CryptoKeyPair) {
  const uaPub = b64u.dec(sub.p256dh), auth = b64u.dec(sub.auth);
  const ua = await crypto.subtle.importKey("raw", uaPub, { name: "ECDH", namedCurve: "P-256" }, false, []);
  const as = eph ?? await crypto.subtle.generateKey({ name: "ECDH", namedCurve: "P-256" }, true, ["deriveBits"]) as CryptoKeyPair;
  const asPub = new Uint8Array(await crypto.subtle.exportKey("raw", as.publicKey));
  const ecdh = new Uint8Array(await crypto.subtle.deriveBits({ name: "ECDH", public: ua }, as.privateKey, 256));
  const prkKey = await hmac(auth, ecdh);
  const ikm = await hmac(prkKey, cat(te.encode("WebPush: info\0"), uaPub, asPub, new Uint8Array([1])));
  salt = salt ?? crypto.getRandomValues(new Uint8Array(16));
  const prk = await hmac(salt, ikm);
  const cek = (await hmac(prk, cat(te.encode("Content-Encoding: aes128gcm\0"), new Uint8Array([1])))).slice(0, 16);
  const nonce = (await hmac(prk, cat(te.encode("Content-Encoding: nonce\0"), new Uint8Array([1])))).slice(0, 12);
  const k = await crypto.subtle.importKey("raw", cek, "AES-GCM", false, ["encrypt"]);
  const ct = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv: nonce }, k, cat(payload, new Uint8Array([2]))));
  const rs = new Uint8Array([0, 0, 16, 0]); // 4096
  return cat(salt, rs, new Uint8Array([asPub.length]), asPub, ct);
}

// Token VAPID (JWT ES256) para a origem do serviço de push.
export async function vapidAuth(endpoint: string, v: Vapid, now = Date.now()): Promise<string> {
  const pub = b64u.dec(v.pub);
  const jwk = { kty: "EC", crv: "P-256", d: v.priv, x: b64u.enc(pub.slice(1, 33)), y: b64u.enc(pub.slice(33, 65)), ext: true };
  const key = await crypto.subtle.importKey("jwk", jwk, { name: "ECDSA", namedCurve: "P-256" }, false, ["sign"]);
  const head = b64u.enc(te.encode(JSON.stringify({ typ: "JWT", alg: "ES256" })));
  const body = b64u.enc(te.encode(JSON.stringify({
    aud: new URL(endpoint).origin,
    exp: Math.floor(now / 1000) + 12 * 3600,
    sub: v.subject,
  })));
  const sig = new Uint8Array(await crypto.subtle.sign({ name: "ECDSA", hash: "SHA-256" }, key, te.encode(head + "." + body)));
  return `vapid t=${head}.${body}.${b64u.enc(sig)}, k=${v.pub}`;
}

// Manda a notificação. Devolve o status HTTP do serviço de push (201 = entregue;
// 404/410 = assinatura não existe mais e deve ser apagada).
export async function sendPush(sub: Sub, data: unknown, v: Vapid, ttl = 86400): Promise<{ status: number; text: string }> {
  const body = await encrypt(sub, te.encode(JSON.stringify(data)));
  const r = await fetch(sub.endpoint, {
    method: "POST",
    headers: {
      "Content-Encoding": "aes128gcm",
      "Content-Type": "application/octet-stream",
      TTL: String(ttl),
      Urgency: "high",
      Authorization: await vapidAuth(sub.endpoint, v),
    },
    body,
  });
  return { status: r.status, text: (await r.text()).slice(0, 300) };
}
