import api from './api';
import type { AuthMe, TokenPair, User } from '../types';

export const authService = {
  async register(email: string, password: string): Promise<User> {
    const res = await api.post<User>('/auth/register', { email, password });
    return res.data;
  },
  async login(email: string, password: string): Promise<TokenPair> {
    const res = await api.post<TokenPair>('/auth/login', { email, password });
    localStorage.setItem('access_token', res.data.access_token);
    localStorage.setItem('refresh_token', res.data.refresh_token);
    return res.data;
  },
  async me(): Promise<AuthMe> {
    const res = await api.get<AuthMe>('/auth/me');
    return res.data;
  },
  logout() {
    localStorage.removeItem('access_token');
    localStorage.removeItem('refresh_token');
  },
};
