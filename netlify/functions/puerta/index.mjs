// Página con pregunta: solo enseña el enlace a quien responde bien.
// La pregunta, las respuestas y el enlace viven en variables de Netlify, nunca aquí.
import { titulo, letra, texto } from "./letras.mjs";

const env = (k) => globalThis.Netlify.env.get(k) || "";
const esc = (s) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const limpio = (s) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]/g, "");

const cabeceras = {
  "content-type": "text/html; charset=utf-8",
  "cache-control": "private, no-store",
  "x-robots-tag": "noindex, nofollow, noarchive",
  "referrer-policy": "no-referrer",
  "x-content-type-options": "nosniff",
  "x-frame-options": "DENY",
  "content-security-policy":
    "default-src 'none'; style-src 'unsafe-inline'; font-src data:; form-action 'self'; frame-ancestors 'none'; base-uri 'none'",
};

const pagina = (dentro, estado = 200) =>
  new Response(
    `<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex,nofollow"><meta name="theme-color" content="#0b0b0c"><title>Gran Reserva</title><style>
@font-face{font-family:T;src:url(${titulo})}@font-face{font-family:L;src:url(${letra})}@font-face{font-family:C;src:url(${texto})}
*{box-sizing:border-box;margin:0}body{background:#0b0b0c;color:#f8f4ea;font:18px/1.45 C,serif;min-height:100svh;padding:14px;display:grid}
main{--c:22px;background:#d6a647;padding:2px;display:grid;clip-path:polygon(var(--c) 0,calc(100% - var(--c)) 0,100% var(--c),100% calc(100% - var(--c)),calc(100% - var(--c)) 100%,var(--c) 100%,0 calc(100% - var(--c)),0 var(--c))}
main>div{background:#0b0b0c;padding:48px 28px;display:flex;flex-direction:column;justify-content:center;clip-path:polygon(21px 0,calc(100% - 21px) 0,100% 21px,100% calc(100% - 21px),calc(100% - 21px) 100%,21px 100%,0 calc(100% - 21px),0 21px)}
section{width:100%;max-width:430px;margin:auto}h1{font:400 clamp(64px,21vw,104px)/1 T,sans-serif;color:#d6a647}
.l{font:400 clamp(40px,12vw,58px)/1.1 L,cursive;margin-bottom:6px}p{margin-top:20px}
label{display:block;margin:40px 0 4px;font:400 27px/1.15 T,sans-serif;letter-spacing:.02em}
input{width:100%;background:none;border:0;border-bottom:2px solid #d6a647;border-radius:0;color:#f8f4ea;font:24px C,serif;padding:10px 0;outline-offset:6px}
button,a{display:block;width:100%;margin-top:30px;background:#d6a647;color:#0b0b0c;border:0;border-radius:0;font:400 28px/1 T,sans-serif;letter-spacing:.03em;padding:19px 16px 15px;text-align:center;text-decoration:none;cursor:pointer}
:focus-visible{outline:2px solid #f8f4ea}button:active,a:active{background:#f8f4ea}.no{color:#d6a647}
</style></head><body><main><div><section>${dentro}</section></div></main></body></html>`,
    { status: estado, headers: cabeceras },
  );

const pregunta = (fallo) =>
  pagina(
    `<p class="l" style="margin-top:0">Alto ahí</p><h1>Solo para<br>el dueño</h1>
<form method="post" autocomplete="off"><label for="r">${esc(env("PUERTA_PREGUNTA"))}</label>
<input id="r" name="r" maxlength="30" required autocapitalize="off" autocorrect="off" spellcheck="false"${fallo ? ' aria-describedby="e"' : ""}>
${fallo ? '<p class="no" id="e" role="alert">Esa no es. Piénsalo bien e inténtalo otra vez.</p>' : ""}<button>Abrir</button></form>`,
    fallo ? 401 : 200,
  );

export default async (req) => {
  const destino = env("PUERTA_DESTINO");
  const validas = env("PUERTA_RESPUESTAS").split("|").map(limpio).filter((x) => x.length > 1);
  if (!destino || !validas.length) return pagina("<h1>Aún no</h1><p>Vuelve a probar en un rato.</p>", 503);
  if (req.method !== "POST") return pregunta(false);

  const cuerpo = (await req.text()).slice(0, 500);
  const dada = limpio((new URLSearchParams(cuerpo).get("r") || "").slice(0, 30));
  if (!validas.some((v) => dada.includes(v))) {
    await new Promise((ok) => setTimeout(ok, 1200));
    return pregunta(true);
  }
  return pagina(`<p class="l" style="margin-top:0">${esc(env("PUERTA_SALUDO"))}</p><h1>Ya puedes<br>entrar</h1>
<p>Dentro están las fotos y los vídeos de siempre. Si te pide un correo, pon el tuyo.</p><a href="${esc(destino)}" rel="noreferrer">Abrir el álbum</a>`);
};

export const config = {
  path: "/puerta",
  method: ["GET", "POST"],
  rateLimit: { windowLimit: 12, windowSize: 60, aggregateBy: ["ip", "domain"] },
};
