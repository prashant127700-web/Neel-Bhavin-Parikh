export interface User {
  id: string; // The full name as uppercase ID
  email: string;
  phone: string;
  pass: string;
}

export interface Task {
  autoId?: number;
  staff_id: string;
  client_name: string;
  task_desc: string;
  status: 'NOT SEEN' | 'IN PROGRESS' | 'SUBMITTED' | 'COMPLETED' | 'REJECTED';
  file: File | null;
  is_urgent: boolean;
  timestamp: number;
  reject_count: number;
  rejection_reason: string;
  rejection_history: string[];
}
