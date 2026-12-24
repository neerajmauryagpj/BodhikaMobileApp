export type MobileRole =
  | 'parent'
  | 'student'
  | 'teacher'
  | 'school-admin'
  | 'principal';

export interface AuthenticatedUser {
  id: number;
  name: string;
  email: string;
  role: MobileRole;
  school_id: number | null;
}
