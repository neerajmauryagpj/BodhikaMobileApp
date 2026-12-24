import { createApiClient } from '@/core/api/client';

export type SchoolSetupResource =
  | 'classes'
  | 'sections'
  | 'subjects'
  | 'shifts'
  | 'holidays';

export interface SchoolClassRecord {
  id: number;
  name: string;
  numeric_name: number | null;
  capacity: number;
  class_teacher_id: number | null;
  sections_count: number;
  subjects_count: number;
}

export interface SectionRecord {
  id: number;
  class_id: number;
  name: string;
  capacity: number;
  school_class: { id: number; name: string } | null;
}

export interface SubjectRecord {
  id: number;
  class_id: number;
  name: string;
  code: string | null;
  type: 'theory' | 'practical';
  full_marks: number;
  pass_marks: number;
  school_class: { id: number; name: string } | null;
}

export interface ShiftRecord {
  id: number;
  name: string;
  start_time: string;
  end_time: string;
}

export interface HolidayRecord {
  id: number;
  name: string;
  date: string;
  description: string | null;
}

export interface SchoolSetupRecordMap {
  classes: SchoolClassRecord;
  sections: SectionRecord;
  subjects: SubjectRecord;
  shifts: ShiftRecord;
  holidays: HolidayRecord;
}

export type SchoolSetupRecord = SchoolSetupRecordMap[SchoolSetupResource];

export interface SchoolSetupWriteDataMap {
  classes: {
    name: string;
    numeric_name?: number | null;
    capacity?: number | null;
  };
  sections: {
    class_id: number;
    name: string;
    capacity?: number | null;
  };
  subjects: {
    class_id: number;
    name: string;
    code?: string | null;
    type: 'theory' | 'practical';
    full_marks?: number | null;
    pass_marks?: number | null;
  };
  shifts: {
    name: string;
    start_time: string;
    end_time: string;
  };
  holidays: {
    name: string;
    date: string;
    description?: string | null;
  };
}

export type SchoolSetupWriteData =
  SchoolSetupWriteDataMap[SchoolSetupResource];

export interface SchoolSetupListParams {
  search?: string;
  class_id?: number;
  date_from?: string;
  date_to?: string;
  page?: number;
  per_page?: number;
}

export interface SchoolSetupPage<T> {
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
  message?: string;
}

export const schoolSetupApi = {
  async list<R extends SchoolSetupResource>(
    resource: R,
    params: SchoolSetupListParams,
  ): Promise<SchoolSetupPage<SchoolSetupRecordMap[R]>> {
    const response = await createApiClient().get<
      SchoolSetupPage<SchoolSetupRecordMap[R]>
    >(`/api/v1/school/${resource}`, { params });
    return response.data;
  },

  async get<R extends SchoolSetupResource>(
    resource: R,
    id: number,
  ): Promise<SchoolSetupRecordMap[R]> {
    const response = await createApiClient().get<
      ApiResponse<SchoolSetupRecordMap[R]>
    >(`/api/v1/school/${resource}/${id}`);
    return response.data.data;
  },

  async create<R extends SchoolSetupResource>(
    resource: R,
    payload: SchoolSetupWriteDataMap[R],
  ): Promise<SchoolSetupRecordMap[R]> {
    const response = await createApiClient().post<
      ApiResponse<SchoolSetupRecordMap[R]>
    >(`/api/v1/school/${resource}`, payload);
    return response.data.data;
  },

  async update<R extends SchoolSetupResource>(
    resource: R,
    id: number,
    payload: SchoolSetupWriteDataMap[R],
  ): Promise<SchoolSetupRecordMap[R]> {
    const response = await createApiClient().put<
      ApiResponse<SchoolSetupRecordMap[R]>
    >(`/api/v1/school/${resource}/${id}`, payload);
    return response.data.data;
  },

  async delete(resource: SchoolSetupResource, id: number): Promise<void> {
    await createApiClient().delete(`/api/v1/school/${resource}/${id}`);
  },
};
