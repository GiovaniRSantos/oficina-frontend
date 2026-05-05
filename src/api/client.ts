import axios, { AxiosError } from 'axios';

const API_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:3000/api';

export const api = axios.create({
  baseURL: API_URL,
  headers: { 'Content-Type': 'application/json' },
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  (r) => r,
  (error: AxiosError<{ error?: string }>) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('token');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  },
);

export function getApiError(error: unknown): string {
  if (axios.isAxiosError(error)) {
    const msg = error.response?.data?.error;
    if (msg) return translateApiError(msg);
    if (error.response?.status === 404) return 'Registro não encontrado.';
    if (error.response?.status === 409) return 'Registro já existe com esses dados.';
    if (error.response?.status === 403) return 'Sem permissão para esta operação.';
    if (error.response?.status === 400) return 'Dados inválidos. Verifique os campos.';
    if (error.response?.status === 429) return 'Muitas tentativas. Aguarde alguns minutos.';
    if (!error.response) return 'Sem conexão com o servidor.';
  }
  return 'Erro inesperado. Tente novamente.';
}

function translateApiError(msg: string): string {
  const map: Record<string, string> = {
    'Invalid credentials': 'Usuário ou senha inválidos.',
    'Resource already exists': 'Registro já existe com esses dados.',
    'Resource not found': 'Registro não encontrado.',
    'Related resource not found': 'Recurso relacionado não encontrado.',
    'Access denied': 'Sem permissão para esta operação.',
    'OrdemServico not found': 'Ordem de serviço não encontrada.',
    'Cannot create order for another client': 'Não é possível criar ordem para outro cliente.',
    'Insufficient stock for': 'Estoque insuficiente para a peça selecionada.',
  };
  for (const [key, value] of Object.entries(map)) {
    if (msg.includes(key)) return value;
  }
  return msg;
}
