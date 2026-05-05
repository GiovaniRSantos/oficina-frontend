import { api } from './client';
import type { Servico, PaginatedResponse } from '../types';

export const servicosApi = {
  list: (page = 1, pageSize = 100) =>
    api.get<PaginatedResponse<Servico>>('/servicos', { params: { page, pageSize } }).then(r => r.data),
  get: (id: string) => api.get<Servico>(`/servicos/${id}`).then(r => r.data),
  create: (data: Partial<Servico>) => api.post<Servico>('/servicos', data).then(r => r.data),
  update: (id: string, data: Partial<Servico>) => api.put<Servico>(`/servicos/${id}`, data).then(r => r.data),
  delete: (id: string) => api.delete(`/servicos/${id}`),
};
