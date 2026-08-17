/**
 * Hash de senha com PBKDF2-HMAC-SHA256 via Web Crypto (crypto.subtle) —
 * disponível nativamente no runtime Edge, ao contrário do módulo "crypto"
 * do Node (que bibliotecas como bcryptjs esperam e o Edge não suporta).
 * 600.000 iterações segue a recomendação atual da OWASP para PBKDF2-SHA256.
 */

const ITERACOES = 600_000;
const TAMANHO_SALT_BYTES = 16;
const TAMANHO_HASH_BYTES = 32;
export const SENHA_MIN_LEN = 8;

function paraHex(buf: ArrayBuffer | Uint8Array): string {
  return Array.from(buf instanceof Uint8Array ? buf : new Uint8Array(buf))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function deHex(hex: string): Uint8Array {
  const bytes = new Uint8Array(hex.length / 2);
  for (let i = 0; i < bytes.length; i++) bytes[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  return bytes;
}

async function derivar(senha: string, salt: Uint8Array, iteracoes: number): Promise<ArrayBuffer> {
  const chave = await crypto.subtle.importKey('raw', new TextEncoder().encode(senha), 'PBKDF2', false, ['deriveBits']);
  return crypto.subtle.deriveBits({ name: 'PBKDF2', salt: salt as BufferSource, iterations: iteracoes, hash: 'SHA-256' }, chave, TAMANHO_HASH_BYTES * 8);
}

/** Comparação em tempo constante — evita vazar quanto do hash bateu via timing. */
function iguaisEmTempoConstante(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

export async function gerarHashSenha(senha: string): Promise<string> {
  const salt = crypto.getRandomValues(new Uint8Array(TAMANHO_SALT_BYTES));
  const hash = await derivar(senha, salt, ITERACOES);
  return `pbkdf2$${ITERACOES}$${paraHex(salt)}$${paraHex(hash)}`;
}

export async function conferirSenha(senha: string, armazenado: string): Promise<boolean> {
  const partes = armazenado.split('$');
  if (partes.length !== 4 || partes[0] !== 'pbkdf2') return false;
  const iteracoes = Number(partes[1]);
  if (!Number.isInteger(iteracoes) || iteracoes <= 0) return false;
  const salt = deHex(partes[2]);
  const hash = await derivar(senha, salt, iteracoes);
  return iguaisEmTempoConstante(paraHex(hash), partes[3]);
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function emailValido(email: string): boolean {
  return typeof email === 'string' && email.length <= 254 && EMAIL_RE.test(email);
}

export function senhaValida(senha: string): boolean {
  return typeof senha === 'string' && senha.length >= SENHA_MIN_LEN && senha.length <= 200;
}
