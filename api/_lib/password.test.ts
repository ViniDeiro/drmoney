import { describe, expect, it } from 'vitest';
import { conferirSenha, emailValido, gerarHashSenha, senhaValida } from './password';

describe('emailValido', () => {
  it('aceita e-mails bem formados', () => {
    expect(emailValido('ana@exemplo.com')).toBe(true);
    expect(emailValido('a.b+c@sub.dominio.com.br')).toBe(true);
  });

  it('rejeita formatos inválidos', () => {
    expect(emailValido('')).toBe(false);
    expect(emailValido('sem-arroba')).toBe(false);
    expect(emailValido('a@b')).toBe(false);
    expect(emailValido('a b@c.com')).toBe(false);
  });

  it('rejeita e-mails absurdamente longos', () => {
    expect(emailValido('a'.repeat(300) + '@exemplo.com')).toBe(false);
  });
});

describe('senhaValida', () => {
  it('exige pelo menos 8 caracteres', () => {
    expect(senhaValida('1234567')).toBe(false);
    expect(senhaValida('12345678')).toBe(true);
  });

  it('rejeita senhas absurdamente longas', () => {
    expect(senhaValida('a'.repeat(500))).toBe(false);
  });
});

describe('gerarHashSenha / conferirSenha', () => {
  it('gera um hash que confere só com a senha certa', async () => {
    const hash = await gerarHashSenha('minhaSenhaSegura1');
    expect(hash).not.toBe('minhaSenhaSegura1');
    expect(await conferirSenha('minhaSenhaSegura1', hash)).toBe(true);
    expect(await conferirSenha('outraSenha', hash)).toBe(false);
  });
});
