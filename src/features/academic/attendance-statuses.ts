import type { AttendanceStatus } from '@/core/api/academic-api';

export const attendanceStatuses: Array<{
  value: AttendanceStatus;
  label: string;
  color: string;
  background: string;
}> = [
  { value: 'present', label: 'Present', color: '#16834A', background: '#E8F7EF' },
  { value: 'absent', label: 'Absent', color: '#C73C3C', background: '#FDECEC' },
  { value: 'late', label: 'Late', color: '#A96800', background: '#FFF4DF' },
  { value: 'half_day', label: 'Half day', color: '#3559B7', background: '#EAF0FF' },
];
