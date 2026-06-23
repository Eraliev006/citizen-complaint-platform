import api from './api';
import type { Department } from '../types';

export const departmentService = {
  async list(): Promise<Department[]> {
    const res = await api.get<Department[]>('/departments');
    return res.data;
  },
};
