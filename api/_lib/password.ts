import bcrypt from 'bcryptjs';

const SALT_ROUNDS = 10;
export const SENHA_MIN_LEN = 8;

export async function gerarHashSenha(senha: string): Promise<string> {
  return bcrypt.hash(senha, SALT_ROUNDS);
}

export async function conferirSenha(senha: string, hash: string): Promise<boolean> {
  return bcrypt.compare(senha, hash);
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function emailValido(email: string): boolean {
  return typeof email === 'string' && email.length <= 254 && EMAIL_RE.test(email);
}

export function senhaValida(senha: string): boolean {
  return typeof senha === 'string' && senha.length >= SENHA_MIN_LEN && senha.length <= 200;
}
