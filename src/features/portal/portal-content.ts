import {
  Bell,
  BookOpen,
  CalendarDays,
  ChartNoAxesCombined,
  ClipboardCheck,
  FileClock,
  GraduationCap,
  Megaphone,
  UserRound,
  WalletCards,
  type LucideIcon,
} from 'lucide-react-native';

export type PortalRole = 'parent' | 'student';

export const portalSections = [
  'profile',
  'attendance',
  'fees',
  'payment-history',
  'timetable',
  'homework',
  'results',
  'notices',
  'notifications',
] as const;

export type PortalSection = (typeof portalSections)[number];

export interface PortalSectionContent {
  label: string;
  icon: LucideIcon;
  description: string;
  emptyTitle: string;
  emptyDescription: string;
  dataTitle: string;
  dataDescription: string;
  metrics: string[];
}

const parentSections: Record<PortalSection, PortalSectionContent> = {
  profile: {
    label: 'Student profile',
    icon: UserRound,
    description: 'View student details linked to your parent account.',
    emptyTitle: 'Linked student profiles will appear here',
    emptyDescription:
      'Student information is available after sign-in and will only include children linked to your account.',
    dataTitle: 'Student information',
    dataDescription: 'Details from the linked school record',
    metrics: ['Name', 'Admission number', 'Class', 'Section'],
  },
  attendance: {
    label: 'Attendance',
    icon: ClipboardCheck,
    description: 'Follow attendance for your linked students.',
    emptyTitle: 'Attendance records will appear here',
    emptyDescription:
      'Attendance summaries and calendars will load from each linked student record.',
    dataTitle: 'Attendance overview',
    dataDescription: 'Attendance details for the selected student',
    metrics: ['Present', 'Absent', 'Late'],
  },
  fees: {
    label: 'Fees',
    icon: WalletCards,
    description: 'Review fee balances recorded by your school.',
    emptyTitle: 'Fee summaries will appear here',
    emptyDescription:
      'Fee totals will come from your school account. Payments are not available in this preview.',
    dataTitle: 'Fee summary',
    dataDescription: 'Amounts shown only after loading account records',
    metrics: ['Total due', 'Paid', 'Balance'],
  },
  'payment-history': {
    label: 'Payment history',
    icon: FileClock,
    description: 'Review recorded payments and receipts.',
    emptyTitle: 'No payment history to display',
    emptyDescription:
      'Recorded school payments and receipt details will appear here after sign-in.',
    dataTitle: 'Recorded payments',
    dataDescription: 'Payment records from the school account',
    metrics: ['Receipts', 'Payment dates', 'Methods'],
  },
  timetable: {
    label: 'Timetable',
    icon: CalendarDays,
    description: 'See the weekly schedule for your linked students.',
    emptyTitle: 'Timetables will appear here',
    emptyDescription:
      'Class schedules will be loaded for each linked student after sign-in.',
    dataTitle: 'Weekly schedule',
    dataDescription: 'Class times and subjects from the school timetable',
    metrics: ['Day', 'Subject', 'Time'],
  },
  homework: {
    label: 'Learning',
    icon: BookOpen,
    description: 'Follow homework, approved lesson plans and syllabus progress.',
    emptyTitle: 'Learning records will appear here',
    emptyDescription:
      'Class assignments, lesson plans and syllabus progress will appear for linked students.',
    dataTitle: 'Learning records',
    dataDescription: 'Homework, lesson plans and syllabus from the school',
    metrics: ['Homework', 'Lesson plans', 'Syllabus progress'],
  },
  results: {
    label: 'Results',
    icon: ChartNoAxesCombined,
    description: 'Review published examination results.',
    emptyTitle: 'Published results will appear here',
    emptyDescription:
      'Results are shown when published by the school and available to your linked account.',
    dataTitle: 'Examination results',
    dataDescription: 'Published marks and grades from the school',
    metrics: ['Examination', 'Subject', 'Grade'],
  },
  notices: {
    label: 'Notice board',
    icon: Megaphone,
    description: 'Read school notices relevant to your family.',
    emptyTitle: 'School notices will appear here',
    emptyDescription:
      'Only notices available to your account and linked students will be shown.',
    dataTitle: 'School notices',
    dataDescription: 'Notices published for your account',
    metrics: ['Title', 'Published', 'Audience'],
  },
  notifications: {
    label: 'Notifications',
    icon: Bell,
    description: 'Review school updates sent to your account.',
    emptyTitle: 'You’re all caught up',
    emptyDescription:
      'Your school notifications will appear here after sign-in. Push delivery requires a connected account.',
    dataTitle: 'Notification inbox',
    dataDescription: 'Updates delivered to your school account',
    metrics: ['School updates', 'Read status', 'Received'],
  },
};

const studentSections: Record<PortalSection, PortalSectionContent> = {
  ...parentSections,
  profile: {
    ...parentSections.profile,
    description: 'View your student information.',
    emptyDescription:
      'Your profile is loaded from the student account linked to your sign-in.',
  },
  attendance: {
    ...parentSections.attendance,
    description: 'Review your attendance record.',
    emptyDescription:
      'Your attendance summary and calendar will load from your student account.',
  },
  fees: {
    ...parentSections.fees,
    description: 'Review fee information available to your account.',
  },
  'payment-history': {
    ...parentSections['payment-history'],
    description: 'Review payment records available to your account.',
  },
  timetable: {
    ...parentSections.timetable,
    description: 'See your weekly class schedule.',
    emptyDescription:
      'Your class schedule will be loaded from your student account.',
  },
  homework: {
    ...parentSections.homework,
    description: 'Follow your homework, lesson plans and syllabus progress.',
    emptyDescription:
      'Your class assignments, approved lesson plans and syllabus progress will load from your student account.',
  },
  results: {
    ...parentSections.results,
    description: 'Review your published examination results.',
    emptyDescription:
      'Your results are shown when published by the school and available to your account.',
  },
  notices: {
    ...parentSections.notices,
    description: 'Read school notices relevant to you.',
  },
  notifications: {
    ...parentSections.notifications,
    description: 'Review updates sent to your student account.',
    emptyDescription:
      'Your school notifications will appear here after sign-in. Push delivery requires a connected account.',
  },
};

export const portalContent: Record<
  PortalRole,
  Record<PortalSection, PortalSectionContent>
> = {
  parent: parentSections,
  student: studentSections,
};

export const portalRoleLabels: Record<PortalRole, string> = {
  parent: 'Parent',
  student: 'Student',
};
