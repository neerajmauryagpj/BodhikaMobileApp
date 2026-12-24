import { createApiClient } from '@/core/api/client';

export type AttendanceStatus = 'present' | 'absent' | 'late' | 'half_day' | 'leave';
export type StaffAttendanceStatus = Exclude<AttendanceStatus, 'leave'>;
export type AttendanceCalendarStatus = AttendanceStatus | 'holiday';

export interface TimetablePeriod {
  id: number;
  day_of_week: TimetableDayName;
  class_id: number;
  section_id: number | null;
  subject_id: number;
  teacher_id: number | null;
  subject: string | null;
  start_time: string;
  end_time: string;
  room: string | null;
  notes: string | null;
  class?: string | null;
  section?: string | null;
  teacher?: string | null;
}

export type TimetableDayName =
  | 'monday'
  | 'tuesday'
  | 'wednesday'
  | 'thursday'
  | 'friday'
  | 'saturday'
  | 'sunday';

export interface TimetableDay {
  day_of_week: TimetableDayName;
  periods: TimetablePeriod[];
}

export interface StudentScheduleData {
  linked: boolean;
  student: {
    id: number;
    full_name: string;
    class: string | null;
    section: string | null;
  } | null;
  days: TimetableDay[];
}

export interface TeacherScheduleData {
  linked: boolean;
  teacher: {
    id: number;
    full_name: string;
  } | null;
  days: TimetableDay[];
}

export interface SchoolScheduleData {
  classes: Array<{ id: number; name: string }>;
  sections: Array<{ id: number; class_id: number; name: string }>;
  subjects: Array<{ id: number; name: string; code: string | null }>;
  teachers: TimetableTeacher[];
  can_manage: boolean;
  selected_class_id: number | null;
  selected_section_id: number | null;
  days: TimetableDay[];
}

export interface TimetableTeacher {
  id: number;
  full_name: string;
  employee_id: string | null;
  period_count: number;
}

export interface TeacherScheduleListData {
  teachers: TimetableTeacher[];
}

export interface SelectedTeacherScheduleData {
  teacher: TimetableTeacher;
  days: TimetableDay[];
}

export interface TimetableWriteData {
  class_id: number;
  section_id: number | null;
  subject_id: number;
  teacher_id: number | null;
  day_of_week: TimetableDayName;
  start_time: string;
  end_time: string;
  room: string | null;
  notes: string | null;
}

export interface AttendanceAssignment {
  class_id: number;
  class_name: string;
  allow_all_sections: boolean;
  sections: Array<{ id: number; name: string }>;
}

export interface AttendanceRosterStudent {
  id: number;
  full_name: string;
  roll_no: string | null;
  section: { id: number; name: string } | null;
  attendance: {
    status: AttendanceStatus;
    remarks: string | null;
  } | null;
}

export interface AttendanceRosterData {
  date: string;
  holiday_names: string[];
  assignments: AttendanceAssignment[];
  selected_class: { id: number; name: string } | null;
  selected_section: { id: number; name: string } | null;
  students: AttendanceRosterStudent[];
}

export interface StaffAttendanceRecord {
  id: number;
  full_name: string;
  employee_id: string | null;
  department: { id: number; name: string } | null;
  designation: string | null;
  attendance: {
    status: StaffAttendanceStatus;
    remarks: string | null;
  } | null;
}

export interface StaffAttendanceData {
  date: string;
  department_id: number | null;
  can_mark: boolean;
  departments: Array<{ id: number; name: string }>;
  staff: StaffAttendanceRecord[];
}

export interface AttendanceCalendarEntry {
  date: string;
  status: AttendanceCalendarStatus;
  holiday_names?: string[];
}

export interface AttendanceMonth {
  month: string;
  label: string;
  total: number;
  present: number;
  absent: number;
  late: number;
  half_day: number;
  leave: number;
  percentage: number;
  calendar: AttendanceCalendarEntry[];
}

export interface StudentAttendanceData {
  linked: boolean;
  student: {
    id: number;
    full_name: string;
    class: string | null;
    section: string | null;
  } | null;
  months: AttendanceMonth[];
}

export interface ParentAttendanceData {
  linked: boolean;
  children: Array<{
    id: number;
    full_name: string;
    class: string | null;
    section: string | null;
    months: AttendanceMonth[];
  }>;
}

interface ApiResponse<T> {
  data: T;
  message: string;
}

export interface AttendanceRosterParams {
  date: string;
  class_id?: number;
  section_id?: number;
}

export interface AttendanceWriteData {
  date: string;
  class_id: number;
  section_id: number | null;
  records: Array<{
    student_id: number;
    status: AttendanceStatus;
    remarks: string | null;
  }>;
}

export interface StaffAttendanceWriteData {
  date: string;
  records: Array<{
    staff_id: number;
    status: StaffAttendanceStatus;
    remarks: string | null;
  }>;
}

export const academicApi = {
  async studentTimetable(): Promise<StudentScheduleData> {
    const response = await createApiClient().get<ApiResponse<StudentScheduleData>>(
      '/api/v1/student/timetable',
    );
    return response.data.data;
  },

  async teacherTimetable(): Promise<TeacherScheduleData> {
    const response = await createApiClient().get<ApiResponse<TeacherScheduleData>>(
      '/api/v1/teacher/timetable',
    );
    return response.data.data;
  },

  async schoolTimetable(params: { class_id?: number; section_id?: number }): Promise<SchoolScheduleData> {
    const response = await createApiClient().get<ApiResponse<SchoolScheduleData>>(
      '/api/v1/school/timetable',
      { params },
    );
    return response.data.data;
  },

  async timetableTeachers(): Promise<TeacherScheduleListData> {
    const response = await createApiClient().get<ApiResponse<TeacherScheduleListData>>(
      '/api/v1/school/timetable/teachers',
    );
    return response.data.data;
  },

  async teacherSchedule(teacherId: number): Promise<SelectedTeacherScheduleData> {
    const response = await createApiClient().get<ApiResponse<SelectedTeacherScheduleData>>(
      `/api/v1/school/timetable/teachers/${teacherId}`,
    );
    return response.data.data;
  },

  async createTimetablePeriod(payload: TimetableWriteData): Promise<{ id: number; created: boolean }> {
    const response = await createApiClient().post<
      ApiResponse<{ id: number; created: boolean }>
    >('/api/v1/school/timetable', payload);
    return response.data.data;
  },

  async updateTimetablePeriod(
    periodId: number,
    payload: TimetableWriteData,
  ): Promise<{ id: number }> {
    const response = await createApiClient().put<ApiResponse<{ id: number }>>(
      `/api/v1/school/timetable/${periodId}`,
      payload,
    );
    return response.data.data;
  },

  async deleteTimetablePeriod(periodId: number): Promise<{ id: number }> {
    const response = await createApiClient().delete<ApiResponse<{ id: number }>>(
      `/api/v1/school/timetable/${periodId}`,
    );
    return response.data.data;
  },

  async studentAttendance(): Promise<StudentAttendanceData> {
    const response = await createApiClient().get<ApiResponse<StudentAttendanceData>>(
      '/api/v1/student/attendance',
    );
    return response.data.data;
  },

  async parentAttendance(): Promise<ParentAttendanceData> {
    const response = await createApiClient().get<ApiResponse<ParentAttendanceData>>(
      '/api/v1/parent/attendance',
    );
    return response.data.data;
  },

  async attendanceRoster(params: AttendanceRosterParams): Promise<AttendanceRosterData> {
    const response = await createApiClient().get<ApiResponse<AttendanceRosterData>>(
      '/api/v1/school/attendance',
      { params },
    );
    return response.data.data;
  },

  async markAttendance(payload: AttendanceWriteData): Promise<{ date: string; saved_count: number }> {
    const response = await createApiClient().post<
      ApiResponse<{ date: string; saved_count: number }>
    >('/api/v1/school/attendance', payload);
    return response.data.data;
  },

  async staffAttendanceRoster(params: {
    date: string;
    department_id?: number;
  }): Promise<StaffAttendanceData> {
    const response = await createApiClient().get<ApiResponse<StaffAttendanceData>>(
      '/api/v1/school/attendance/staff',
      { params },
    );
    return response.data.data;
  },

  async markStaffAttendance(
    payload: StaffAttendanceWriteData,
  ): Promise<{ date: string; saved_count: number }> {
    const response = await createApiClient().post<
      ApiResponse<{ date: string; saved_count: number }>
    >('/api/v1/school/attendance/staff', payload);
    return response.data.data;
  },
};
