import { createApiClient } from '@/core/api/client';

export type LearningTab = 'homework' | 'lesson-plans' | 'syllabi';
export type LessonPlanStatus = 'draft' | 'submitted' | 'approved' | 'rejected';

export interface LearningClassOption {
  id: number;
  name: string;
}

export interface LearningSubjectOption {
  id: number;
  class_id: number;
  name: string;
}

export interface LearningTeacherOption {
  id: number;
  name: string;
}

export interface LearningCapabilities {
  can_create_homework: boolean;
  can_edit_homework: boolean;
  can_create_lesson_plan: boolean;
  can_edit_lesson_plan: boolean;
  can_review_lesson_plans: boolean;
  can_manage_syllabus: boolean;
}

export interface LearningOptions {
  classes: LearningClassOption[];
  subjects: LearningSubjectOption[];
  teachers: LearningTeacherOption[];
  capabilities: LearningCapabilities;
}

export interface LearningClassSubject {
  id: number;
  name: string;
}

export interface HomeworkRecord {
  id: number;
  title: string;
  description: string | null;
  due_date: string;
  is_active: boolean;
  attachment_url: string | null;
  submission_count: number;
  class: LearningClassSubject | null;
  subject: LearningClassSubject | null;
  teacher: LearningTeacherOption | null;
}

export interface LessonPlanRecord {
  id: number;
  title: string;
  objectives: string | null;
  content: string | null;
  teaching_methods: string | null;
  resources: string | null;
  week_start: string;
  status: LessonPlanStatus;
  reviewer_feedback: string | null;
  reviewed_at: string | null;
  class: LearningClassSubject | null;
  subject: LearningClassSubject | null;
  teacher: LearningTeacherOption | null;
  reviewer: { id: number; name: string } | null;
}

export interface SyllabusTopic {
  title: string;
  covered: boolean;
}

export interface SyllabusRecord {
  id: number;
  title: string;
  academic_year: string;
  topics: SyllabusTopic[];
  completion_percent: number;
  file_url: string | null;
  class: LearningClassSubject | null;
  subject: LearningClassSubject | null;
}

export interface LearningList<T> {
  data: T[];
  meta: {
    total: number;
    per_page: number;
    current_page: number;
    last_page: number;
  };
  capabilities: LearningCapabilities;
}

export interface LearningListParams {
  class_id?: number;
  subject_id?: number;
  per_page?: number;
}

export interface HomeworkWriteData {
  class_id: number;
  subject_id: number;
  teacher_id?: number | null;
  title: string;
  description: string | null;
  due_date: string;
  is_active: boolean;
}

export interface LessonPlanWriteData {
  class_id: number;
  subject_id: number;
  teacher_id?: number | null;
  title: string;
  objectives: string | null;
  content: string | null;
  teaching_methods: string | null;
  resources: string | null;
  week_start: string;
  action?: 'draft' | 'submit';
}

export interface SyllabusWriteData {
  class_id: number;
  subject_id: number;
  title: string;
  academic_year: string;
  topics: SyllabusTopic[];
}

export interface LocalLearningFile {
  uri: string;
  name: string;
  mimeType: string | null;
}

interface ApiResponse<T> {
  data: T;
  message: string;
}

interface PaginatedApiResponse<T> extends ApiResponse<T[]> {
  meta: LearningList<T>['meta'];
  capabilities: LearningCapabilities;
}

interface NativeUpload {
  uri: string;
  name: string;
  type: string;
}

function multipartValue(value: unknown): string {
  if (typeof value === 'boolean') return value ? '1' : '0';
  return String(value);
}

function toMultipart<T extends object>(
  values: T,
  fieldName: string,
  file: LocalLearningFile,
): FormData {
  const formData = new FormData();
  for (const [key, value] of Object.entries(values)) {
    if (value === undefined || value === null) continue;
    if (Array.isArray(value)) {
      value.forEach((entry: unknown, index: number) => {
        if (typeof entry !== 'object' || entry === null) return;
        for (const [nestedKey, nestedValue] of Object.entries(entry)) {
          formData.append(`${key}[${index}][${nestedKey}]`, multipartValue(nestedValue));
        }
      });
      continue;
    }
    formData.append(key, typeof value === 'object' ? JSON.stringify(value) : multipartValue(value));
  }

  const nativeFormData = formData as FormData & {
    append(name: string, value: NativeUpload): void;
  };
  nativeFormData.append(fieldName, {
    uri: file.uri,
    name: file.name,
    type: file.mimeType ?? 'application/octet-stream',
  });

  return formData;
}

async function save<TValues extends object, TResponse>(
  path: string,
  values: TValues,
  file: LocalLearningFile | null,
  fileField: string,
  method: 'post' | 'put',
): Promise<TResponse> {
  const client = createApiClient();
  if (file) {
    const body = toMultipart(values, fileField, file);
    if (method === 'put') {
      body.append('_method', 'PUT');
    }
    const response = await client.post<ApiResponse<TResponse>>(path, body);
    return response.data.data;
  }

  const response = method === 'post'
    ? await client.post<ApiResponse<TResponse>>(path, values)
    : await client.put<ApiResponse<TResponse>>(path, values);

  return response.data.data;
}

export const learningApi = {
  async options(): Promise<LearningOptions> {
    const response = await createApiClient().get<ApiResponse<LearningOptions>>(
      '/api/v1/school/learning/options',
    );
    return response.data.data;
  },

  async homework(params: LearningListParams = {}): Promise<LearningList<HomeworkRecord>> {
    const response = await createApiClient().get<PaginatedApiResponse<HomeworkRecord>>(
      '/api/v1/school/homework',
      { params: { ...params, per_page: params.per_page ?? 100 } },
    );
    return {
      data: response.data.data,
      meta: response.data.meta,
      capabilities: response.data.capabilities,
    };
  },

  async createHomework(values: HomeworkWriteData, file: LocalLearningFile | null): Promise<HomeworkRecord> {
    return save<HomeworkWriteData, HomeworkRecord>(
      '/api/v1/school/homework',
      values,
      file,
      'attachment',
      'post',
    );
  },

  async updateHomework(
    homeworkId: number,
    values: HomeworkWriteData,
    file: LocalLearningFile | null,
  ): Promise<HomeworkRecord> {
    return save<HomeworkWriteData, HomeworkRecord>(
      `/api/v1/school/homework/${homeworkId}`,
      values,
      file,
      'attachment',
      'put',
    );
  },

  async lessonPlans(params: LearningListParams = {}): Promise<LearningList<LessonPlanRecord>> {
    const response = await createApiClient().get<PaginatedApiResponse<LessonPlanRecord>>(
      '/api/v1/school/lesson-plans',
      { params: { ...params, per_page: params.per_page ?? 100 } },
    );
    return {
      data: response.data.data,
      meta: response.data.meta,
      capabilities: response.data.capabilities,
    };
  },

  async createLessonPlan(values: LessonPlanWriteData): Promise<LessonPlanRecord> {
    const response = await createApiClient().post<ApiResponse<LessonPlanRecord>>(
      '/api/v1/school/lesson-plans',
      values,
    );
    return response.data.data;
  },

  async updateLessonPlan(
    lessonPlanId: number,
    values: LessonPlanWriteData,
  ): Promise<LessonPlanRecord> {
    const response = await createApiClient().put<ApiResponse<LessonPlanRecord>>(
      `/api/v1/school/lesson-plans/${lessonPlanId}`,
      values,
    );
    return response.data.data;
  },

  async reviewLessonPlan(
    lessonPlanId: number,
    decision: 'approved' | 'rejected',
    reviewer_feedback: string | null,
  ): Promise<LessonPlanRecord> {
    const response = await createApiClient().put<ApiResponse<LessonPlanRecord>>(
      `/api/v1/school/lesson-plans/${lessonPlanId}/review`,
      { decision, reviewer_feedback },
    );
    return response.data.data;
  },

  async syllabi(params: LearningListParams = {}): Promise<LearningList<SyllabusRecord>> {
    const response = await createApiClient().get<PaginatedApiResponse<SyllabusRecord>>(
      '/api/v1/school/syllabi',
      { params: { ...params, per_page: params.per_page ?? 100 } },
    );
    return {
      data: response.data.data,
      meta: response.data.meta,
      capabilities: response.data.capabilities,
    };
  },

  async createSyllabus(values: SyllabusWriteData, file: LocalLearningFile | null): Promise<SyllabusRecord> {
    return save<SyllabusWriteData, SyllabusRecord>(
      '/api/v1/school/syllabi',
      values,
      file,
      'file',
      'post',
    );
  },

  async updateSyllabus(
    syllabusId: number,
    values: SyllabusWriteData,
    file: LocalLearningFile | null,
  ): Promise<SyllabusRecord> {
    return save<SyllabusWriteData, SyllabusRecord>(
      `/api/v1/school/syllabi/${syllabusId}`,
      values,
      file,
      'file',
      'put',
    );
  },

  async studentLearning(): Promise<StudentLearningData> {
    const response = await createApiClient().get<ApiResponse<StudentLearningData>>(
      '/api/v1/student/learning',
    );
    return response.data.data;
  },

  async parentLearning(): Promise<ParentLearningData> {
    const response = await createApiClient().get<ApiResponse<ParentLearningData>>(
      '/api/v1/parent/learning',
    );
    return response.data.data;
  },
};

export interface StudentLearningData {
  linked: boolean;
  student: {
    id: number;
    full_name: string;
    class: string | null;
    section: string | null;
  } | null;
  homework: HomeworkRecord[];
  lesson_plans: LessonPlanRecord[];
  syllabi: SyllabusRecord[];
}

export interface ParentLearningData {
  linked: boolean;
  children: Array<{
    id: number;
    full_name: string;
    class: string | null;
    section: string | null;
    homework: HomeworkRecord[];
    lesson_plans: LessonPlanRecord[];
    syllabi: SyllabusRecord[];
  }>;
}
