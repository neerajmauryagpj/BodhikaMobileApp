import { createApiClient } from '@/core/api/client';

export interface DashboardMetric {
  label: string;
  value: number | string;
}

export interface DashboardSummary {
  role: 'parent' | 'student' | 'teacher' | 'school-admin';
  metrics: DashboardMetric[];
  linked?: boolean;
  assigned?: boolean;
  children?: Array<{
    id: number;
    name: string;
    admission_no: string | null;
    class: string | null;
    section: string | null;
  }>;
  student?: {
    id: number;
    name: string;
    admission_no: string | null;
    class: string | null;
    section: string | null;
  } | null;
  today_timetable?: Array<{
    subject: string | null;
    start_time: string;
    end_time: string;
    room: string | null;
  }>;
  classes?: Array<{
    class_id: number;
    class: string | null;
    section: string | null;
  }>;
}

interface DashboardResponse {
  data: DashboardSummary;
}

export const dashboardApi = {
  async get(): Promise<DashboardSummary> {
    const response = await createApiClient().get<DashboardResponse>(
      '/api/v1/dashboard',
    );
    return response.data.data;
  },
};
