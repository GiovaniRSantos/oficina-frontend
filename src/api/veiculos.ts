import { api } from './client';
import type { Veiculo, PaginatedResponse } from '../types';

export const veiculosApi = {
  list: (page = 1, pageSize = 20) =>
    api.get<PaginatedResponse<Veiculo>>('/veiculos', { params: { page, pageSize } }).then(r => r.data),
  get: (id: string) => api.get<Veiculo>(`/veiculos/${id}`).then(r => r.data),
  create: (data: Partial<Veiculo>) => api.post<Veiculo>('/veiculos', data).then(r => r.data),
  update: (id: string, data: Partial<Veiculo>) => api.put<Veiculo>(`/veiculos/${id}`, data).then(r => r.data),
  delete: (id: string) => api.delete(`/veiculos/${id}`),
};
