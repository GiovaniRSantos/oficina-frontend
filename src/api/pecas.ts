import { api } from './client';
import type { Peca, PaginatedResponse } from '../types';

export const pecasApi = {
  list: (page = 1, pageSize = 100) =>
    api.get<PaginatedResponse<Peca>>('/pecas', { params: { page, pageSize } }).then(r => r.data),
  get: (id: string) => api.get<Peca>(`/pecas/${id}`).then(r => r.data),
  create: (data: Partial<Peca>) => api.post<Peca>('/pecas', data).then(r => r.data),
  update: (id: string, data: Partial<Peca>) => api.put<Peca>(`/pecas/${id}`, data).then(r => r.data),
  delete: (id: string) => api.delete(`/pecas/${id}`),
};
