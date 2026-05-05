import { api } from './client';
import type { OrdemServico, OrdemStatus, PaginatedResponse } from '../types';

export const ordensApi = {
  list: (page = 1, pageSize = 20) =>
    api.get<PaginatedResponse<OrdemServico>>('/ordens-servico', { params: { page, pageSize } }).then(r => r.data),
  get: (id: string) => api.get<OrdemServico>(`/ordens-servico/${id}`).then(r => r.data),
  create: (data: {
    clienteId: string;
    veiculoId: string;
    servicos: string[];
    pecas: Array<{ pecaId: string; quantidade: number }>;
  }) => api.post<OrdemServico>('/ordens-servico', data).then(r => r.data),
  updateStatus: (id: string, status: OrdemStatus) =>
    api.patch<OrdemServico>(`/ordens-servico/${id}/status`, { status }).then(r => r.data),
  approve: (id: string) => api.post<OrdemServico>(`/ordens-servico/${id}/approve`).then(r => r.data),
  delete: (id: string) => api.delete(`/ordens-servico/${id}`),
};
