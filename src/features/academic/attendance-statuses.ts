import type { AttendanceStatus } from '@/core/api/academic-api';

const staffStatusOptions = [
  { value: 'present', label: 'Present', color: '#16834A', background: '#E8F7EF' },
  { value: 'absent', label: 'Absent', color: '#C73C3C', background: '#FDECEC' },
  { value: 'late', label: 'Late', color: '#A96800', background: '#FFF4DF' },
  { value: 'half_day', label: 'Half day', color: '#3559B7', background: '#EAF0FF' },
] as const;

export const staffAttendanceStatuses = staffStatusOptions;

export const attendanceStatuses: Array<{
  value: AttendanceStatus;
  label: string;
  color: string;
  background: string;
}> = [
  ...staffStatusOptions,
  { value: 'leave', label: 'Leave', color: '#7E22CE', background: '#F3E8FF' },
];
