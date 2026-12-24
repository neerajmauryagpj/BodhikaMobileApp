import { createApiClient } from '@/core/api/client';

export type SchoolDirectoryResource = 'students' | 'staff';

export interface StudentDirectoryRecord {
  id: number;
  full_name: string;
  admission_no: string | null;
  roll_no: string | null;
  status: 'active' | 'alumni' | 'transferred' | 'inactive';
  photo_url: string | null;
  school_class: { id: number; name: string } | null;
  section: { id: number; name: string } | null;
  first_name?: string;
  last_name?: string | null;
  gender?: string;
  date_of_birth?: string | null;
  blood_group?: string | null;
  religion?: string | null;
  nationality?: string | null;
  phone?: string | null;
  email?: string | null;
  address?: string | null;
  category?: string;
  admission_date?: string | null;
  previous_school?: string | null;
  guardian?: {
    name: string;
    relation: string;
    phone: string | null;
    email: string | null;
    occupation: string | null;
    address: string | null;
  } | null;
}

export interface StaffDirectoryRecord {
  id: number;
  full_name: string;
  emp_id: string | null;
  status: 'active' | 'resigned' | 'terminated' | 'on_leave';
  photo_url: string | null;
  department: { id: number; name: string } | null;
  designation: { id: number; name: string } | null;
  first_name?: string;
  last_name?: string | null;
  gender?: string;
  date_of_birth?: string | null;
  blood_group?: string | null;
  religion?: string | null;
  nationality?: string | null;
  phone?: string | null;
  email?: string | null;
  address?: string | null;
  joining_date?: string | null;
  notes?: string | null;
  salary_type?: 'fixed' | 'hourly';
  salary?: string | null;
}

export interface StudentDirectoryWriteData {
  first_name: string;
  last_name: string | null;
  gender: 'male' | 'female' | 'other';
  date_of_birth: string | null;
  blood_group: string | null;
  religion: string | null;
  nationality: string | null;
  phone: string | null;
  email: string | null;
  address: string | null;
  category: 'general' | 'disabled' | 'quota';
  status: StudentDirectoryRecord['status'];
  admission_date: string | null;
  previous_school: string | null;
  roll_no: string | null;
  class_id: number;
  section_id: number | null;
  guardian: {
    name: string;
    relation: string;
    phone: string | null;
    email: string | null;
    occupation: string | null;
    address: string | null;
  };
}

export interface StaffDirectoryWriteData {
  first_name: string;
  last_name: string | null;
  gender: 'male' | 'female' | 'other';
  date_of_birth: string | null;
  blood_group: string | null;
  religion: string | null;
  nationality: string | null;
  phone: string | null;
  email: string | null;
  address: string | null;
  department_id: number | null;
  designation_id: number | null;
  joining_date: string | null;
  status: StaffDirectoryRecord['status'];
  notes: string | null;
  salary_type?: 'fixed' | 'hourly';
  salary?: number | null;
}

export interface DepartmentOption {
  id: number;
  name: string;
}

export interface DesignationOption {
  id: number;
  name: string;
  department_id: number | null;
  department: DepartmentOption | null;
}

export type SchoolDirectoryRecord = StudentDirectoryRecord | StaffDirectoryRecord;

export interface SchoolDirectoryListParams {
  search?: string;
  status?: string;
  class_id?: number;
  section_id?: number;
  department_id?: number;
  designation_id?: number;
  page?: number;
  per_page?: number;
}

export interface SchoolDirectoryPage<T> {
  data: T[];
  meta: {
    total: number;
    per_page: number;
    current_page: number;
    last_page: number;
  };
  links: {
    first: string | null;
    last: string | null;
    prev: string | null;
    next: string | null;
  };
  message: string;
}

interface ApiResponse<T> {
  data: T;
  message: string;
}

export const studentDirectoryApi = {
  async list(params: SchoolDirectoryListParams): Promise<SchoolDirectoryPage<StudentDirectoryRecord>> {
    const response = await createApiClient().get<SchoolDirectoryPage<StudentDirectoryRecord>>(
      '/api/v1/school/students',
      { params },
    );
    return response.data;
  },

  async get(id: number): Promise<StudentDirectoryRecord> {
    const response = await createApiClient().get<ApiResponse<StudentDirectoryRecord>>(
      `/api/v1/school/students/${id}`,
    );
    return response.data.data;
  },

  async create(payload: StudentDirectoryWriteData): Promise<StudentDirectoryRecord> {
    const response = await createApiClient().post<ApiResponse<StudentDirectoryRecord>>(
      '/api/v1/school/students',
      payload,
    );
    return response.data.data;
  },

  async update(id: number, payload: StudentDirectoryWriteData): Promise<StudentDirectoryRecord> {
    const response = await createApiClient().put<ApiResponse<StudentDirectoryRecord>>(
      `/api/v1/school/students/${id}`,
      payload,
    );
    return response.data.data;
  },

  async delete(id: number): Promise<void> {
    await createApiClient().delete(`/api/v1/school/students/${id}`);
  },
};

export const staffDirectoryApi = {
  async list(params: SchoolDirectoryListParams): Promise<SchoolDirectoryPage<StaffDirectoryRecord>> {
    const response = await createApiClient().get<SchoolDirectoryPage<StaffDirectoryRecord>>(
      '/api/v1/school/staff',
      { params },
    );
    return response.data;
  },

  async get(id: number): Promise<StaffDirectoryRecord> {
    const response = await createApiClient().get<ApiResponse<StaffDirectoryRecord>>(
      `/api/v1/school/staff/${id}`,
    );
    return response.data.data;
  },

  async create(payload: StaffDirectoryWriteData): Promise<StaffDirectoryRecord> {
    const response = await createApiClient().post<ApiResponse<StaffDirectoryRecord>>(
      '/api/v1/school/staff',
      payload,
    );
    return response.data.data;
  },

  async update(id: number, payload: StaffDirectoryWriteData): Promise<StaffDirectoryRecord> {
    const response = await createApiClient().put<ApiResponse<StaffDirectoryRecord>>(
      `/api/v1/school/staff/${id}`,
      payload,
    );
    return response.data.data;
  },

  async delete(id: number): Promise<void> {
    await createApiClient().delete(`/api/v1/school/staff/${id}`);
  },

  async departments(params: SchoolDirectoryListParams): Promise<SchoolDirectoryPage<DepartmentOption>> {
    const response = await createApiClient().get<SchoolDirectoryPage<DepartmentOption>>(
      '/api/v1/school/departments',
      { params },
    );
    return response.data;
  },

  async designations(params: SchoolDirectoryListParams): Promise<SchoolDirectoryPage<DesignationOption>> {
    const response = await createApiClient().get<SchoolDirectoryPage<DesignationOption>>(
      '/api/v1/school/designations',
      { params },
    );
    return response.data;
  },
};
