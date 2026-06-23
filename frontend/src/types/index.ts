export type UserRole = 'citizen' | 'operator' | 'admin';
export type UserStatus = 'pending_activation' | 'active' | 'blocked';
export type ComplaintStatus = 'created' | 'assigned' | 'processing' | 'resolved' | 'rejected';
export type ComplaintPriority = 'low' | 'medium' | 'high';

export interface User {
  id: string;
  email: string;
  role: UserRole;
  status: UserStatus;
  created_at: string;
}

export interface AuthMe {
  user_id: string;
  email: string;
  role: UserRole;
}

export interface TokenPair {
  access_token: string;
  refresh_token: string;
  token_type: string;
}

export interface Department {
  id: string;
  name: string;
  code: string;
  created_at: string;
}

export interface ComplaintResponse {
  id: string;
  user_id: string;
  title: string;
  description: string;
  status: ComplaintStatus;
  priority: ComplaintPriority;
  department_code: string | null;
  assigned_to: string | null;
  assigned_at: string | null;
  lat: number | null;
  lng: number | null;
  created_at: string;
  updated_at: string;
}

export interface ComplaintHistoryEntry {
  id: string;
  complaint_id: string;
  old_status: ComplaintStatus;
  new_status: ComplaintStatus;
  changed_by: string | null;
  created_at: string;
}

export interface Attachment {
  id: string;
  complaint_id: string;
  filename: string;
  content_type: string;
  created_at: string;
}

export interface ComplaintStats {
  created: number;
  assigned: number;
  processing: number;
  resolved: number;
  rejected: number;
}

export interface ComplaintMapPoint {
  id: string;
  lat: number;
  lng: number;
  status: ComplaintStatus;
  is_own: boolean;
}

export interface CreateComplaintDto {
  title: string;
  description: string;
  priority: ComplaintPriority;
  department_code?: string | null;
  lat?: number | null;
  lng?: number | null;
}
