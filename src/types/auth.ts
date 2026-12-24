export type MobileRole =
  | 'parent'
  | 'student'
  | 'teacher'
  | 'school-admin'
  | 'principal';

export interface AuthenticatedUser {
  id: number;
  name: string;
  role: MobileRole;
  schoolId: number | null;
}
