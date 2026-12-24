import { createApiClient } from '@/core/api/client';

export type ExamType = 'unit_test' | 'mid_term' | 'final' | 'custom';
export type ExamStatus = 'draft' | 'published' | 'completed';

export interface Examination {
  id: number;
  name: string;
  type: ExamType;
  start_date: string | null;
  end_date: string | null;
  status: ExamStatus;
  description: string | null;
  class: { id: number; name: string } | null;
}

export interface ExamSubject {
  id: number;
  name: string;
  code: string | null;
  full_marks: number;
  pass_marks: number;
}

export interface ExamListData {
  data: Examination[];
  stats: {
    total: number;
    draft: number;
    published: number;
    completed: number;
  };
  meta: {
    total: number;
    per_page: number;
    current_page: number;
    last_page: number;
  };
  classes: Array<{ id: number; name: string }>;
  capabilities: ExamCapabilities;
}

export interface ExamCapabilities {
  can_create: boolean;
  can_edit: boolean;
  can_delete: boolean;
}

export interface ExamDetailData {
  exam: Examination;
  subjects: ExamSubject[];
  capabilities: ExamCapabilities;
  class_locked: boolean;
}

export interface ExamMark {
  subject_id: number;
  marks_obtained: number | null;
  grade: string | null;
  gpa: number | null;
  is_absent: boolean;
  remarks: string | null;
}

export interface ExamMarkStudent {
  id: number;
  full_name: string;
  roll_no: string | null;
  section: { id: number; name: string } | null;
  marks: ExamMark[];
}

export interface ExamMarkSheetData {
  exam: Examination;
  sections: Array<{ id: number; name: string }>;
  selected_section_id: number | null;
  subjects: ExamSubject[];
  students: ExamMarkStudent[];
  can_enter: boolean;
}

export interface PublishedExamResult {
  id: number;
  name: string;
  type: ExamType;
  start_date: string | null;
  end_date: string | null;
  summary: {
    marks_obtained: number;
    total_marks: number;
    percentage: number;
    average_gpa: number | null;
    failed: boolean;
  };
  subjects: Array<{
    subject_id: number;
    subject: string;
    marks_obtained: number | null;
    full_marks: number;
    pass_marks: number;
    grade: string | null;
    gpa: number | null;
    is_absent: boolean;
    remarks: string | null;
  }>;
}

export interface StudentResultsData {
  linked: boolean;
  student: {
    id: number;
    full_name: string;
    class: string | null;
    section: string | null;
  } | null;
  exams: PublishedExamResult[];
}

export interface ParentResultsData {
  linked: boolean;
  children: Array<{
    id: number;
    full_name: string;
    class: string | null;
    section: string | null;
    exams: PublishedExamResult[];
  }>;
}

interface ApiResponse<T> {
  data: T;
  message: string;
}

interface PaginatedApiResponse<T> extends ApiResponse<T[]> {
  stats: ExamListData['stats'];
  meta: ExamListData['meta'];
  options: { classes: ExamListData['classes'] };
  capabilities: ExamCapabilities;
}

export interface ExamWriteData {
  name: string;
  type: ExamType;
  class_id: number;
  start_date: string | null;
  end_date: string | null;
  status: ExamStatus;
  description: string | null;
}

export const examinationApi = {
  async schoolExams(params: {
    class_id?: number;
    type?: ExamType;
    status?: ExamStatus;
    per_page?: number;
  } = {}): Promise<ExamListData> {
    const response = await createApiClient().get<PaginatedApiResponse<Examination>>(
      '/api/v1/school/exams',
      { params },
    );
    return {
      data: response.data.data,
      stats: response.data.stats,
      meta: response.data.meta,
      classes: response.data.options.classes,
      capabilities: response.data.capabilities,
    };
  },

  async createExam(payload: ExamWriteData): Promise<Examination> {
    const response = await createApiClient().post<ApiResponse<Examination>>(
      '/api/v1/school/exams',
      payload,
    );
    return response.data.data;
  },

  async schoolExam(examId: number): Promise<ExamDetailData> {
    const response = await createApiClient().get<ApiResponse<ExamDetailData>>(
      `/api/v1/school/exams/${examId}`,
    );
    return response.data.data;
  },

  async updateExam(examId: number, payload: ExamWriteData): Promise<Examination> {
    const response = await createApiClient().put<ApiResponse<Examination>>(
      `/api/v1/school/exams/${examId}`,
      payload,
    );
    return response.data.data;
  },

  async deleteExam(examId: number): Promise<{ id: number }> {
    const response = await createApiClient().delete<ApiResponse<{ id: number }>>(
      `/api/v1/school/exams/${examId}`,
    );
    return response.data.data;
  },

  async marks(examId: number, sectionId?: number): Promise<ExamMarkSheetData> {
    const response = await createApiClient().get<ApiResponse<ExamMarkSheetData>>(
      `/api/v1/school/exams/${examId}/marks`,
      { params: { section_id: sectionId } },
    );
    return response.data.data;
  },

  async saveMarks(
    examId: number,
    payload: {
      section_id: number | null;
      marks: Array<{
        student_id: number;
        subject_id: number;
        marks_obtained: number | null;
        is_absent: boolean;
        remarks: string | null;
      }>;
    },
  ): Promise<{ saved_count: number }> {
    const response = await createApiClient().put<
      ApiResponse<{ saved_count: number }>
    >(`/api/v1/school/exams/${examId}/marks`, payload);
    return response.data.data;
  },

  async studentResults(): Promise<StudentResultsData> {
    const response = await createApiClient().get<ApiResponse<StudentResultsData>>(
      '/api/v1/student/results',
    );
    return response.data.data;
  },

  async parentResults(): Promise<ParentResultsData> {
    const response = await createApiClient().get<ApiResponse<ParentResultsData>>(
      '/api/v1/parent/results',
    );
    return response.data.data;
  },
};
