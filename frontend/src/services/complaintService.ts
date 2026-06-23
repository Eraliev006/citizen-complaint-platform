import api from './api';
import type {
  ComplaintResponse,
  ComplaintMapPoint,
  ComplaintStats,
  ComplaintHistoryEntry,
  Attachment,
  CreateComplaintDto,
  ComplaintStatus,
} from '../types';

export const complaintService = {
  async create(dto: CreateComplaintDto): Promise<ComplaintResponse> {
    const res = await api.post<ComplaintResponse>('/complaints', dto);
    return res.data;
  },
  async list(offset = 0, limit = 20): Promise<ComplaintResponse[]> {
    const res = await api.get<ComplaintResponse[]>('/complaints', { params: { offset, limit } });
    return res.data;
  },
  async get(id: string): Promise<ComplaintResponse> {
    const res = await api.get<ComplaintResponse>(`/complaints/${id}`);
    return res.data;
  },
  async updateStatus(id: string, status: ComplaintStatus): Promise<ComplaintResponse> {
    const res = await api.patch<ComplaintResponse>(`/complaints/${id}/status`, { status });
    return res.data;
  },
  async assign(id: string): Promise<ComplaintResponse> {
    const res = await api.patch<ComplaintResponse>(`/complaints/${id}/assign`);
    return res.data;
  },
  async uploadAttachments(id: string, files: File[]): Promise<Attachment[]> {
    const form = new FormData();
    files.forEach((f) => form.append('files', f));
    const res = await api.post<Attachment[]>(`/complaints/${id}/attachments`, form);
    return res.data;
  },
  async history(id: string, limit = 50, offset = 0): Promise<ComplaintHistoryEntry[]> {
    const res = await api.get<ComplaintHistoryEntry[]>(`/complaints/${id}/history`, {
      params: { limit, offset },
    });
    return res.data;
  },
  async mapPoints(): Promise<ComplaintMapPoint[]> {
    const res = await api.get<ComplaintMapPoint[]>('/complaints/map');
    return res.data;
  },
  async stats(): Promise<ComplaintStats> {
    const res = await api.get<ComplaintStats>('/complaints/stats');
    return res.data;
  },
};
