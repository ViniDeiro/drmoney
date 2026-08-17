import type { BucketId, NaturezaEntrada } from '@/types';

export const SEED_ITENS: Array<[BucketId, string, string]> = [
  ['manutencao', 'Fixas', 'Aluguel / financiamento'],
  ['manutencao', 'Fixas', 'Condomínio'],
  ['manutencao', 'Fixas', 'Energia elétrica'],
  ['manutencao', 'Fixas', 'Água'],
  ['manutencao', 'Fixas', 'Internet e telefone'],
  ['manutencao', 'Fixas', 'Plano de saúde'],
  ['manutencao', 'Fixas', 'Escola / faculdade'],
  ['manutencao', 'Variáveis', 'Mercado'],
  ['manutencao', 'Variáveis', 'Combustível / transporte'],
  ['manutencao', 'Variáveis', 'Farmácia'],
  ['manutencao', 'Variáveis', 'Manutenção do carro'],
  ['manutencao', 'Compromissos', 'Cartão de crédito'],
  ['manutencao', 'Compromissos', 'Empréstimo / consignado'],
  ['manutencao', 'Compromissos', 'Impostos e taxas'],
  ['crescimento', 'Aportes', 'Renda fixa'],
  ['crescimento', 'Aportes', 'Renda variável'],
  ['crescimento', 'Aportes', 'Previdência'],
  ['protecao', 'Reserva', 'Aporte na reserva de liquidez'],
  ['prazer', 'Lazer', 'Restaurantes'],
  ['prazer', 'Lazer', 'Viagens'],
  ['prazer', 'Lazer', 'Assinaturas e streaming'],
];

export const SEED_ENTRADAS: Array<[string, NaturezaEntrada]> = [
  ['Salário', 'salario'],
  ['Plantões / PJ', 'salario'],
  ['Ganho de capital', 'capital'],
];
