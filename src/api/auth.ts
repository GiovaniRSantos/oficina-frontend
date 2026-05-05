import { api } from './client';

export async function login(username: string, password: string): Promise<string> {
  const { data } = await api.post<{ token: string }>('/auth', { username, password });
  return data.token;
}
