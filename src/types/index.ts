export interface Cliente {
  id: string;
  nome: string;
  cpfCnpj: string;
  email?: string;
  status: string;
  createdAt: string;
  veiculos?: Veiculo[];
}

export interface Veiculo {
  id: string;
  placa: string;
  marca: string;
  modelo: string;
  ano: number;
  clienteId: string;
  cliente?: Cliente;
}

export interface Servico {
  id: string;
  nome: string;
  preco: number;
}

export interface Peca {
  id: string;
  nome: string;
  preco: number;
  estoque: number;
}

export type OrdemStatus =
  | 'DIAGNOSTICO'
  | 'AGUARDANDO_APROVACAO'
  | 'APROVADO'
  | 'EXECUCAO'
  | 'CONCLUIDO'
  | 'CANCELADO';

export interface OrdemServico {
  id: string;
  status: OrdemStatus;
  total: number;
  createdAt: string;
  deletedAt?: string;
  clienteId: string;
  veiculoId: string;
  cliente?: Cliente;
  veiculo?: Veiculo;
  servicos?: Array<{ id: string; servicoId: string; servico: Servico }>;
  pecas?: Array<{ id: string; pecaId: string; quantidade: number; peca: Peca }>;
}

export interface PaginatedResponse<T> {
  data: T[];
  total: number;
  page: number;
  pageSize: number;
}

export interface AuthUser {
  token: string;
}
