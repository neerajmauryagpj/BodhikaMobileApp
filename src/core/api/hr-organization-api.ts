import { createApiClient } from '@/core/api/client';

export type HrOrganizationResource = 'departments' | 'designations';

export interface HrOrganizationCapabilities {
  can_create: boolean;
  can_edit: boolean;
  can_delete: boolean;
}

export interface DepartmentRecord {
  id: number;
  name: string;
  code: string | null;
  description: string | null;
  staff_count: number;
  designations_count: number;
  capabilities?: HrOrganizationCapabilities;
}

export interface DesignationRecord {
  id: number;
  name: string;
  description: string | null;
  department_id: number | null;
  department: { id: number; name: string } | null;
  staff_count: number;
  capabilities?: HrOrganizationCapabilities;
}

export interface HrOrganizationRecordMap {
  departments: DepartmentRecord;
  designations: DesignationRecord;
}

export interface HrOrganizationWriteDataMap {
  departments: {
    name: string;
    code: string | null;
    description: string | null;
  };
  designations: {
    name: string;
    department_id: number | null;
    description: string | null;
  };
}

export interface HrOrganizationPage<T> {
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
  capabilities: HrOrganizationCapabilities;
  message: string;
}

interface ApiResponse<T> {
  data: T;
  message: string;
}

export const hrOrganizationApi = {
  async list<R extends HrOrganizationResource>(
    resource: R,
    params: { search?: string; page?: number; per_page?: number },
  ): Promise<HrOrganizationPage<HrOrganizationRecordMap[R]>> {
    const response = await createApiClient().get<
      HrOrganizationPage<HrOrganizationRecordMap[R]>
    >(`/api/v1/school/${resource}`, { params });
    return response.data;
  },

  async get<R extends HrOrganizationResource>(
    resource: R,
    id: number,
  ): Promise<HrOrganizationRecordMap[R]> {
    const response = await createApiClient().get<
      ApiResponse<HrOrganizationRecordMap[R]>
    >(`/api/v1/school/${resource}/${id}`);
    return response.data.data;
  },

  async create<R extends HrOrganizationResource>(
    resource: R,
    payload: HrOrganizationWriteDataMap[R],
  ): Promise<HrOrganizationRecordMap[R]> {
    const response = await createApiClient().post<
      ApiResponse<HrOrganizationRecordMap[R]>
    >(`/api/v1/school/${resource}`, payload);
    return response.data.data;
  },

  async update<R extends HrOrganizationResource>(
    resource: R,
    id: number,
    payload: HrOrganizationWriteDataMap[R],
  ): Promise<HrOrganizationRecordMap[R]> {
    const response = await createApiClient().put<
      ApiResponse<HrOrganizationRecordMap[R]>
    >(`/api/v1/school/${resource}/${id}`, payload);
    return response.data.data;
  },

  async delete(resource: HrOrganizationResource, id: number): Promise<void> {
    await createApiClient().delete(`/api/v1/school/${resource}/${id}`);
  },
};
