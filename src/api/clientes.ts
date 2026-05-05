import { api } from './client';
import type { Cliente, PaginatedResponse } from '../types';

export const clientesApi = {
  list: (page = 1, pageSize = 20) =>
    api.get<PaginatedResponse<Cliente>>('/clientes', { params: { page, pageSize } }).then(r => r.data),
  get: (id: string) => api.get<Cliente>(`/clientes/${id}`).then(r => r.data),
  create: (data: Partial<Cliente>) => api.post<Cliente>('/clientes', data).then(r => r.data),
  update: (id: string, data: Partial<Cliente>) => api.put<Cliente>(`/clientes/${id}`, data).then(r => r.data),
  delete: (id: string) => api.delete(`/clientes/${id}`),
};
