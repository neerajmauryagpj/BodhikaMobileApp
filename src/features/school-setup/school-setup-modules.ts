import {
  BookOpen,
  Clock3,
  GraduationCap,
  Layers3,
  Sun,
} from 'lucide-react-native';
import type { SchoolSetupResource } from '@/core/api/school-setup-api';

export const schoolSetupModules: {
  resource: SchoolSetupResource;
  label: string;
  summary: string;
  icon: typeof GraduationCap;
}[] = [
  {
    resource: 'classes',
    label: 'Classes',
    summary: 'Class names, order, and capacity',
    icon: GraduationCap,
  },
  {
    resource: 'sections',
    label: 'Sections',
    summary: 'Sections organized by class',
    icon: Layers3,
  },
  {
    resource: 'subjects',
    label: 'Subjects',
    summary: 'Class subjects and marks',
    icon: BookOpen,
  },
  {
    resource: 'shifts',
    label: 'Shifts',
    summary: 'School day time ranges',
    icon: Clock3,
  },
  {
    resource: 'holidays',
    label: 'Holidays',
    summary: 'School holidays by date',
    icon: Sun,
  },
];
