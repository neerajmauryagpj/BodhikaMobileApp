import { useMemo, useState } from 'react';
import { Alert, Linking, Modal, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import type { ReactNode } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import * as DocumentPicker from 'expo-document-picker';
import {
  AlertCircle,
  BookOpen,
  CalendarDays,
  Check,
  ChevronDown,
  ClipboardList,
  Download,
  FileText,
  Paperclip,
  Pencil,
  Plus,
  X,
} from 'lucide-react-native';
import { AcademicSelectField } from '@/features/academic/AcademicSelectField';
import { cardSurface, iconTones } from '@/design-system/card-style';
import { AppButton } from '@/design-system/components/AppButton';
import { DatePickerField } from '@/design-system/components/DatePickerField';
import { colors, radii, spacing } from '@/design-system/tokens';
import { SchoolDirectoryPageFrame } from '@/features/school-directory/SchoolDirectoryPageFrame';
import {
  learningApi,
  type HomeworkRecord,
  type LearningTab,
  type LessonPlanRecord,
  type LessonPlanStatus,
  type LocalLearningFile,
  type SyllabusRecord,
} from '@/core/api/learning-api';
import { schoolSetupErrorMessage, schoolSetupValidationErrors } from '@/features/school-setup/school-setup-error';
import { useAuthStore } from '@/stores/auth-store';
import type { MobileRole } from '@/types/auth';

interface LearningForm {
  class_id: string;
  subject_id: string;
  teacher_id: string;
  title: string;
  description: string;
  due_date: string;
  is_active: string;
  objectives: string;
  content: string;
  teaching_methods: string;
  resources: string;
  week_start: string;
  academic_year: string;
  topics: string;
}

const emptyForm = (): LearningForm => ({
  class_id: '',
  subject_id: '',
  teacher_id: '',
  title: '',
  description: '',
  due_date: '',
  is_active: 'true',
  objectives: '',
  content: '',
  teaching_methods: '',
  resources: '',
  week_start: '',
  academic_year: String(new Date().getFullYear()),
  topics: '',
});

const tabs: Array<{ key: LearningTab; label: string; icon: typeof BookOpen }> = [
  { key: 'homework', label: 'Homework', icon: ClipboardList },
  { key: 'lesson-plans', label: 'Lesson plans', icon: BookOpen },
  { key: 'syllabi', label: 'Syllabus', icon: FileText },
];

const statusTones: Record<LessonPlanStatus, { color: string; background: string }> = {
  draft: { color: '#A96800', background: '#FFF4DF' },
  submitted: { color: '#3559B7', background: '#EAF0FF' },
  approved: { color: '#16834A', background: '#E8F7EF' },
  rejected: { color: colors.error, background: '#FDECEC' },
};

function isLearningRole(role: MobileRole | undefined): boolean {
  return role === 'teacher' || role === 'school-admin' || role === 'principal';
}

function listQueryKey(tab: LearningTab, userId: number | undefined): Array<string | number | undefined> {
  return ['learning', tab, userId];
}

export function LearningManagementScreen() {
  const role = useAuthStore((state) => state.user?.role);
  const userId = useAuthStore((state) => state.user?.id);
  const queryClient = useQueryClient();
  const [tab, setTab] = useState<LearningTab>('homework');
  const [formOpen, setFormOpen] = useState(false);
  const [recordId, setRecordId] = useState<number | null>(null);
  const [expandedId, setExpandedId] = useState<number | null>(null);
  const [form, setForm] = useState<LearningForm>(emptyForm);
  const [file, setFile] = useState<LocalLearningFile | null>(null);
  const [formError, setFormError] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const optionsQuery = useQuery({
    queryKey: ['learning', 'options', userId],
    queryFn: learningApi.options,
    enabled: isLearningRole(role),
  });
  const homeworkQuery = useQuery({
    queryKey: listQueryKey('homework', userId),
    queryFn: () => learningApi.homework(),
    enabled: isLearningRole(role) && tab === 'homework',
  });
  const lessonPlansQuery = useQuery({
    queryKey: listQueryKey('lesson-plans', userId),
    queryFn: () => learningApi.lessonPlans(),
    enabled: isLearningRole(role) && tab === 'lesson-plans',
  });
  const syllabiQuery = useQuery({
    queryKey: listQueryKey('syllabi', userId),
    queryFn: () => learningApi.syllabi(),
    enabled: isLearningRole(role) && tab === 'syllabi',
  });
  const options = optionsQuery.data;
  const capabilities = options?.capabilities
    ?? homeworkQuery.data?.capabilities
    ?? lessonPlansQuery.data?.capabilities
    ?? syllabiQuery.data?.capabilities;
  const subjectsForClass = useMemo(
    () => options?.subjects.filter((subject) => String(subject.class_id) === form.class_id) ?? [],
    [form.class_id, options?.subjects],
  );
  const canAdd = tab === 'homework'
    ? capabilities?.can_create_homework
    : tab === 'lesson-plans'
      ? capabilities?.can_create_lesson_plan
      : capabilities?.can_manage_syllabus;

  const saveMutation = useMutation({
    mutationFn: async (action: 'draft' | 'submit') => {
      if (tab === 'homework') {
        const values = {
          class_id: Number(form.class_id),
          subject_id: Number(form.subject_id),
          teacher_id: form.teacher_id ? Number(form.teacher_id) : null,
          title: form.title.trim(),
          description: form.description.trim() || null,
          due_date: form.due_date,
          is_active: form.is_active === 'true',
        };
        return recordId === null
          ? learningApi.createHomework(values, file)
          : learningApi.updateHomework(recordId, values, file);
      }

      if (tab === 'lesson-plans') {
        const values = {
          class_id: Number(form.class_id),
          subject_id: Number(form.subject_id),
          teacher_id: form.teacher_id ? Number(form.teacher_id) : null,
          title: form.title.trim(),
          objectives: form.objectives.trim() || null,
          content: form.content.trim() || null,
          teaching_methods: form.teaching_methods.trim() || null,
          resources: form.resources.trim() || null,
          week_start: form.week_start,
          action,
        };
        return recordId === null
          ? learningApi.createLessonPlan(values)
          : learningApi.updateLessonPlan(recordId, values);
      }

      const values = {
        class_id: Number(form.class_id),
        subject_id: Number(form.subject_id),
        title: form.title.trim(),
        academic_year: form.academic_year.trim(),
        topics: form.topics
          .split('\n')
          .map((title) => title.trim())
          .filter(Boolean)
          .map((line) => {
            const covered = /^\[x\]\s*/i.test(line);
            return { title: line.replace(/^\[x\]\s*/i, '').trim(), covered };
          })
          .filter((topic) => topic.title.length > 0),
      };
      return recordId === null
        ? learningApi.createSyllabus(values, file)
        : learningApi.updateSyllabus(recordId, values, file);
    },
    onSuccess: async () => {
      setFormOpen(false);
      setRecordId(null);
      setFile(null);
      setFormError('');
      setFieldErrors({});
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['learning', 'homework'] }),
        queryClient.invalidateQueries({ queryKey: ['learning', 'lesson-plans'] }),
        queryClient.invalidateQueries({ queryKey: ['learning', 'syllabi'] }),
      ]);
    },
    onError: (error) => {
      setFieldErrors(schoolSetupValidationErrors(error));
      setFormError(schoolSetupErrorMessage(error, 'The learning record could not be saved. Check the fields and try again.'));
    },
  });

  const reviewMutation = useMutation({
    mutationFn: ({ lessonPlanId, decision }: { lessonPlanId: number; decision: 'approved' | 'rejected' }) =>
      learningApi.reviewLessonPlan(lessonPlanId, decision, null),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['learning', 'lesson-plans'] });
    },
  });

  function openCreate() {
    setRecordId(null);
    setFile(null);
    setForm(emptyForm());
    setFieldErrors({});
    setFormError('');
    saveMutation.reset();
    setFormOpen(true);
  }

  function openHomeworkEdit(record: HomeworkRecord) {
    setRecordId(record.id);
    setFile(null);
    setForm({
      ...emptyForm(),
      class_id: record.class ? String(record.class.id) : '',
      subject_id: record.subject ? String(record.subject.id) : '',
      teacher_id: record.teacher ? String(record.teacher.id) : '',
      title: record.title,
      description: record.description ?? '',
      due_date: record.due_date,
      is_active: String(record.is_active),
    });
    setFieldErrors({});
    setFormError('');
    saveMutation.reset();
    setFormOpen(true);
  }

  function openLessonPlanEdit(record: LessonPlanRecord) {
    setRecordId(record.id);
    setFile(null);
    setForm({
      ...emptyForm(),
      class_id: record.class ? String(record.class.id) : '',
      subject_id: record.subject ? String(record.subject.id) : '',
      teacher_id: record.teacher ? String(record.teacher.id) : '',
      title: record.title,
      objectives: record.objectives ?? '',
      content: record.content ?? '',
      teaching_methods: record.teaching_methods ?? '',
      resources: record.resources ?? '',
      week_start: record.week_start,
    });
    setFieldErrors({});
    setFormError('');
    saveMutation.reset();
    setFormOpen(true);
  }

  function openSyllabusEdit(record: SyllabusRecord) {
    setRecordId(record.id);
    setFile(null);
    setForm({
      ...emptyForm(),
      class_id: record.class ? String(record.class.id) : '',
      subject_id: record.subject ? String(record.subject.id) : '',
      title: record.title,
      academic_year: record.academic_year,
      topics: record.topics.map((topic) => `${topic.covered ? '[x] ' : ''}${topic.title}`).join('\n'),
    });
    setFieldErrors({});
    setFormError('');
    saveMutation.reset();
    setFormOpen(true);
  }

  function updateField<K extends keyof LearningForm>(field: K, value: LearningForm[K]) {
    setForm((current) => ({
      ...current,
      [field]: value,
      ...(field === 'class_id' ? { subject_id: '' } : {}),
    }));
    setFieldErrors((current) => {
      const next = { ...current };
      delete next[field];
      if (field === 'class_id') delete next.subject_id;
      return next;
    });
    setFormError('');
  }

  async function pickFile() {
    try {
      const types = tab === 'syllabi'
        ? ['application/pdf']
        : [
            'application/pdf',
            'application/msword',
            'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
            'image/jpeg',
            'image/png',
          ];
      const result = await DocumentPicker.getDocumentAsync({
        type: types,
        copyToCacheDirectory: true,
        multiple: false,
      });
      if (result.canceled) return;
      const selected = result.assets[0];
      if (selected.size !== undefined && selected.size > 10 * 1024 * 1024) {
        setFormError('Choose a file smaller than 10 MB.');
        return;
      }

      setFile({
        uri: selected.uri,
        name: selected.name,
        mimeType: selected.mimeType ?? null,
      });
      setFormError('');
    } catch {
      Alert.alert('Unable to choose file', 'The document picker could not open. Try again.');
    }
  }

  function submit(action: 'draft' | 'submit' = 'draft') {
    const errors: Record<string, string> = {};
    if (!form.class_id) errors.class_id = 'Select a class.';
    if (!form.subject_id) errors.subject_id = 'Select a subject.';
    if (!form.title.trim()) errors.title = 'Enter a title.';
    if (tab === 'homework' && !form.due_date) errors.due_date = 'Select a due date.';
    if (tab === 'lesson-plans' && !form.week_start) errors.week_start = 'Select the week starting date.';
    if (tab === 'syllabi' && !form.academic_year.trim()) errors.academic_year = 'Enter the academic year.';
    if (tab === 'syllabi' && form.topics.split('\n').filter((topic) => topic.trim()).length > 200) {
      errors.topics = 'Syllabus topics cannot exceed 200 entries.';
    }
    setFieldErrors(errors);
    setFormError('');
    if (Object.keys(errors).length > 0) return;

    saveMutation.mutate(action);
  }

  const openFile = async (url: string | null) => {
    if (!url) return;
    try {
      await Linking.openURL(url);
    } catch {
      Alert.alert('Unable to open file', 'The file could not be opened on this device.');
    }
  };

  if (!isLearningRole(role)) {
    return (
      <SchoolDirectoryPageFrame title="Learning Management">
        <StateCard
          title="Learning tools unavailable"
          message="Sign in with an authorized school account to manage learning records."
        />
      </SchoolDirectoryPageFrame>
    );
  }

  const activeListError = tab === 'homework'
    ? homeworkQuery.error
    : tab === 'lesson-plans'
      ? lessonPlansQuery.error
      : syllabiQuery.error;
  const listError = optionsQuery.error ?? activeListError;
  const isListPending = tab === 'homework'
    ? homeworkQuery.isPending
    : tab === 'lesson-plans'
      ? lessonPlansQuery.isPending
      : syllabiQuery.isPending;

  return (
    <SchoolDirectoryPageFrame title="Learning Management">
      <View style={styles.intro}>
        <View style={styles.introIcon}><BookOpen color={colors.royalBlue} size={22} /></View>
        <View style={styles.introCopy}>
          <Text style={styles.introTitle}>Teaching & learning</Text>
          <Text style={styles.introText}>School records are scoped to your account and assigned classes.</Text>
        </View>
      </View>

      <View style={styles.tabs}>
        {tabs.map(({ key, label, icon: Icon }, index) => (
          <Pressable
            key={key}
            accessibilityRole="tab"
            accessibilityState={{ selected: tab === key }}
            onPress={() => {
              setTab(key);
              setExpandedId(null);
              saveMutation.reset();
            }}
            style={[styles.tab, tab === key ? styles.tabSelected : null]}
          >
            <Icon color={tab === key ? colors.royalBlue : iconTones[index].color} size={16} />
            <Text style={[styles.tabText, tab === key ? styles.tabTextSelected : null]}>{label}</Text>
          </Pressable>
        ))}
      </View>

      <View style={styles.sectionHeading}>
        <View style={styles.sectionHeadingCopy}>
          <Text style={styles.sectionTitle}>{tabs.find((item) => item.key === tab)?.label}</Text>
          <Text style={styles.sectionSubtitle}>
            {tab === 'homework'
              ? 'Assignments and due dates'
              : tab === 'lesson-plans'
                ? 'Weekly teaching plans and reviews'
                : 'Syllabus topics and completion'}
          </Text>
        </View>
        {canAdd ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Add ${tab === 'lesson-plans' ? 'lesson plan' : tab === 'syllabi' ? 'syllabus' : 'homework'}`}
            onPress={openCreate}
            style={styles.addButton}
          >
            <Plus color={colors.white} size={17} />
            <Text style={styles.addButtonText}>Add</Text>
          </Pressable>
        ) : null}
      </View>

      {reviewMutation.error ? (
        <View accessibilityRole="alert" style={styles.errorBanner}>
          <AlertCircle color={colors.error} size={17} />
          <Text style={styles.errorText}>
            {schoolSetupErrorMessage(reviewMutation.error, 'The lesson plan review could not be saved.')}
          </Text>
        </View>
      ) : null}

      {listError ? (
        <StateCard
          title="Learning records unavailable"
          message={schoolSetupErrorMessage(listError, 'Please try again.')}
          action={<AppButton label="Try again" variant="secondary" onPress={() => {
            void optionsQuery.refetch();
            if (tab === 'homework') void homeworkQuery.refetch();
            if (tab === 'lesson-plans') void lessonPlansQuery.refetch();
            if (tab === 'syllabi') void syllabiQuery.refetch();
          }} />}
        />
      ) : optionsQuery.isPending || isListPending ? (
        <StateCard title="Loading learning records" message="Loading school learning data…" loading />
      ) : tab === 'homework' ? (
        <HomeworkList
          records={homeworkQuery.data?.data ?? []}
          canEdit={capabilities?.can_edit_homework === true}
          expandedId={expandedId}
          onExpand={(id) => setExpandedId((current) => current === id ? null : id)}
          onEdit={openHomeworkEdit}
          onOpenFile={openFile}
        />
      ) : tab === 'lesson-plans' ? (
        <LessonPlanList
          records={lessonPlansQuery.data?.data ?? []}
          canEdit={capabilities?.can_edit_lesson_plan === true}
          canReview={capabilities?.can_review_lesson_plans === true}
          expandedId={expandedId}
          reviewPending={reviewMutation.isPending}
          onExpand={(id) => setExpandedId((current) => current === id ? null : current)}
          onEdit={openLessonPlanEdit}
          onReview={(lessonPlanId, decision) => reviewMutation.mutate({ lessonPlanId, decision })}
        />
      ) : (
        <SyllabusList
          records={syllabiQuery.data?.data ?? []}
          canEdit={capabilities?.can_manage_syllabus === true}
          expandedId={expandedId}
          onExpand={(id) => setExpandedId((current) => current === id ? null : current)}
          onEdit={openSyllabusEdit}
          onOpenFile={openFile}
        />
      )}

      <LearningFormModal
        visible={formOpen}
        tab={tab}
        recordId={recordId}
        form={form}
        file={file}
        fieldErrors={fieldErrors}
        formError={formError || (saveMutation.error
          ? schoolSetupErrorMessage(saveMutation.error, 'The learning record could not be saved.')
          : '')}
        loading={saveMutation.isPending}
        savingAction={saveMutation.variables}
        classes={options?.classes ?? []}
        subjects={subjectsForClass}
        teachers={options?.teachers ?? []}
        canAssignTeacher={role !== 'teacher' && (tab === 'homework' || tab === 'lesson-plans')}
        onChange={updateField}
        onPickFile={() => void pickFile()}
        onClose={() => {
          setFormOpen(false);
          setFormError('');
        }}
        onSubmit={submit}
      />
    </SchoolDirectoryPageFrame>
  );
}

function HomeworkList({
  records,
  canEdit,
  expandedId,
  onExpand,
  onEdit,
  onOpenFile,
}: {
  records: HomeworkRecord[];
  canEdit: boolean;
  expandedId: number | null;
  onExpand: (id: number) => void;
  onEdit: (record: HomeworkRecord) => void;
  onOpenFile: (url: string | null) => void;
}) {
  if (records.length === 0) {
    return <StateCard title="No homework yet" message="Assignments for your school will appear here." />;
  }

  return (
    <View style={styles.recordList}>
      {records.map((record, index) => {
        const expanded = expandedId === record.id;
        const tone = iconTones[index % iconTones.length];
        return (
          <View key={record.id} style={[cardSurface, styles.recordCard]}>
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ expanded }}
              onPress={() => onExpand(record.id)}
              style={styles.recordHeader}
            >
              <View style={[styles.recordIcon, { backgroundColor: tone.backgroundColor }]}>
                <ClipboardList color={tone.color} size={19} />
              </View>
              <View style={styles.recordCopy}>
                <Text style={styles.recordTitle}>{record.title}</Text>
                <Text style={styles.recordMeta}>
                  {[record.class?.name, record.subject?.name].filter(Boolean).join(' · ')}
                </Text>
                <Text style={styles.recordDate}>Due {formatDate(record.due_date)}</Text>
              </View>
              <ChevronDown color={colors.textSecondary} size={18} />
            </Pressable>
            {expanded ? (
              <View style={styles.recordDetails}>
                {record.description ? <Text style={styles.detailText}>{record.description}</Text> : null}
                <Text style={styles.detailMeta}>
                  {record.teacher?.name ? `Assigned by ${record.teacher.name}` : 'Teacher not specified'}
                </Text>
                <Text style={styles.detailMeta}>{record.submission_count} submissions received</Text>
                <View style={styles.actionRow}>
                  {record.attachment_url ? (
                    <ActionButton label="Attachment" icon={Download} onPress={() => onOpenFile(record.attachment_url)} />
                  ) : null}
                  {canEdit ? <ActionButton label="Edit" icon={Pencil} onPress={() => onEdit(record)} /> : null}
                </View>
              </View>
            ) : null}
          </View>
        );
      })}
    </View>
  );
}

function LessonPlanList({
  records,
  canEdit,
  canReview,
  expandedId,
  reviewPending,
  onExpand,
  onEdit,
  onReview,
}: {
  records: LessonPlanRecord[];
  canEdit: boolean;
  canReview: boolean;
  expandedId: number | null;
  reviewPending: boolean;
  onExpand: (id: number) => void;
  onEdit: (record: LessonPlanRecord) => void;
  onReview: (id: number, decision: 'approved' | 'rejected') => void;
}) {
  if (records.length === 0) {
    return <StateCard title="No lesson plans yet" message="Weekly lesson plans will appear here." />;
  }

  return (
    <View style={styles.recordList}>
      {records.map((record, index) => {
        const expanded = expandedId === record.id;
        const tone = iconTones[index % iconTones.length];
        const statusTone = statusTones[record.status];
        return (
          <View key={record.id} style={[cardSurface, styles.recordCard]}>
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ expanded }}
              onPress={() => onExpand(record.id)}
              style={styles.recordHeader}
            >
              <View style={[styles.recordIcon, { backgroundColor: tone.backgroundColor }]}>
                <BookOpen color={tone.color} size={19} />
              </View>
              <View style={styles.recordCopy}>
                <Text style={styles.recordTitle}>{record.title}</Text>
                <Text style={styles.recordMeta}>
                  {[record.class?.name, record.subject?.name].filter(Boolean).join(' · ')}
                </Text>
                <Text style={styles.recordDate}>Week of {formatDate(record.week_start)}</Text>
              </View>
              <View style={[styles.statusPill, { backgroundColor: statusTone.background }]}>
                <Text style={[styles.statusText, { color: statusTone.color }]}>{record.status}</Text>
              </View>
            </Pressable>
            {expanded ? (
              <View style={styles.recordDetails}>
                <DetailRow label="Objectives" value={record.objectives} />
                <DetailRow label="Lesson content" value={record.content} />
                <DetailRow label="Teaching methods" value={record.teaching_methods} />
                <DetailRow label="Resources" value={record.resources} />
                {record.reviewer_feedback ? (
                  <View style={styles.feedbackBox}>
                    <Text style={styles.feedbackLabel}>Reviewer feedback</Text>
                    <Text style={styles.detailText}>{record.reviewer_feedback}</Text>
                  </View>
                ) : null}
                <View style={styles.actionRow}>
                  {canEdit && ['draft', 'rejected'].includes(record.status) ? (
                    <ActionButton label="Edit" icon={Pencil} onPress={() => onEdit(record)} />
                  ) : null}
                  {canReview && record.status === 'submitted' ? (
                    <>
                      <ActionButton
                        label="Approve"
                        icon={Check}
                        disabled={reviewPending}
                        onPress={() => onReview(record.id, 'approved')}
                      />
                      <ActionButton
                        label="Reject"
                        icon={X}
                        disabled={reviewPending}
                        onPress={() => onReview(record.id, 'rejected')}
                      />
                    </>
                  ) : null}
                </View>
              </View>
            ) : null}
          </View>
        );
      })}
    </View>
  );
}

function SyllabusList({
  records,
  canEdit,
  expandedId,
  onExpand,
  onEdit,
  onOpenFile,
}: {
  records: SyllabusRecord[];
  canEdit: boolean;
  expandedId: number | null;
  onExpand: (id: number) => void;
  onEdit: (record: SyllabusRecord) => void;
  onOpenFile: (url: string | null) => void;
}) {
  if (records.length === 0) {
    return <StateCard title="No syllabus records" message="Class and subject syllabi will appear here." />;
  }

  return (
    <View style={styles.recordList}>
      {records.map((record, index) => {
        const expanded = expandedId === record.id;
        const tone = iconTones[index % iconTones.length];
        const covered = record.topics.filter((topic) => topic.covered).length;
        return (
          <View key={record.id} style={[cardSurface, styles.recordCard]}>
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ expanded }}
              onPress={() => onExpand(record.id)}
              style={styles.recordHeader}
            >
              <View style={[styles.recordIcon, { backgroundColor: tone.backgroundColor }]}>
                <FileText color={tone.color} size={19} />
              </View>
              <View style={styles.recordCopy}>
                <Text style={styles.recordTitle}>{record.title}</Text>
                <Text style={styles.recordMeta}>
                  {[record.class?.name, record.subject?.name, record.academic_year].filter(Boolean).join(' · ')}
                </Text>
              </View>
              <Text style={styles.progressValue}>{Math.round(record.completion_percent)}%</Text>
            </Pressable>
            <View style={styles.progressTrack}>
              <View style={[styles.progressFill, { width: `${Math.min(100, Math.max(0, record.completion_percent))}%` }]} />
            </View>
            {expanded ? (
              <View style={styles.recordDetails}>
                <Text style={styles.detailMeta}>{covered} of {record.topics.length} topics covered</Text>
                {record.topics.map((topic, topicIndex) => (
                  <View key={`${record.id}-${topicIndex}`} style={styles.topicRow}>
                    <View style={[styles.topicMarker, topic.covered ? styles.topicCovered : null]}>
                      {topic.covered ? <Check color={colors.white} size={11} /> : null}
                    </View>
                    <Text style={styles.topicText}>{topic.title}</Text>
                  </View>
                ))}
                <View style={styles.actionRow}>
                  {record.file_url ? (
                    <ActionButton label="Open PDF" icon={Download} onPress={() => onOpenFile(record.file_url)} />
                  ) : null}
                  {canEdit ? <ActionButton label="Edit syllabus" icon={Pencil} onPress={() => onEdit(record)} /> : null}
                </View>
              </View>
            ) : null}
          </View>
        );
      })}
    </View>
  );
}

function LearningFormModal({
  visible,
  tab,
  recordId,
  form,
  file,
  fieldErrors,
  formError,
  loading,
  savingAction,
  classes,
  subjects,
  teachers,
  canAssignTeacher,
  onChange,
  onPickFile,
  onClose,
  onSubmit,
}: {
  visible: boolean;
  tab: LearningTab;
  recordId: number | null;
  form: LearningForm;
  file: LocalLearningFile | null;
  fieldErrors: Record<string, string>;
  formError: string;
  loading: boolean;
  savingAction: 'draft' | 'submit' | undefined;
  classes: Array<{ id: number; name: string }>;
  subjects: Array<{ id: number; name: string }>;
  teachers: Array<{ id: number; name: string }>;
  canAssignTeacher: boolean;
  onChange: <K extends keyof LearningForm>(field: K, value: LearningForm[K]) => void;
  onPickFile: () => void;
  onClose: () => void;
  onSubmit: (action?: 'draft' | 'submit') => void;
}) {
  const title = tab === 'homework'
    ? `${recordId === null ? 'Add' : 'Edit'} homework`
    : tab === 'lesson-plans'
      ? `${recordId === null ? 'Add' : 'Edit'} lesson plan`
      : `${recordId === null ? 'Add' : 'Edit'} syllabus`;
  const selectedFile = file?.name ?? '';

  return (
    <Modal animationType="slide" onRequestClose={onClose} visible={visible}>
      <View style={styles.modalRoot}>
        <View style={styles.modalHeader}>
          <Text style={styles.modalTitle}>{title}</Text>
          <Pressable accessibilityRole="button" accessibilityLabel="Close form" onPress={onClose} style={styles.modalClose}>
            <X color={colors.textPrimary} size={20} />
          </Pressable>
        </View>
        <ScrollView
          contentContainerStyle={styles.modalContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <AcademicSelectField
            label="Class"
            value={form.class_id}
            placeholder="Select a class"
            options={classes.map((item) => ({ value: String(item.id), label: item.name }))}
            onChange={(value) => onChange('class_id', value)}
          />
          {fieldErrors.class_id ? <Text style={styles.fieldError}>{fieldErrors.class_id}</Text> : null}
          <AcademicSelectField
            label="Subject"
            value={form.subject_id}
            placeholder={form.class_id ? 'Select a subject' : 'Select a class first'}
            options={subjects.map((item) => ({ value: String(item.id), label: item.name }))}
            onChange={(value) => onChange('subject_id', value)}
            disabled={!form.class_id}
          />
          {fieldErrors.subject_id ? <Text style={styles.fieldError}>{fieldErrors.subject_id}</Text> : null}
          <LearningTextField
            label="Title"
            value={form.title}
            error={fieldErrors.title}
            maxLength={255}
            onChangeText={(value) => onChange('title', value)}
          />

          {canAssignTeacher ? (
            <AcademicSelectField
              label="Assigned teacher"
              value={form.teacher_id}
              placeholder="Select a teacher (optional)"
              options={teachers.map((item) => ({ value: String(item.id), label: item.name }))}
              onChange={(value) => onChange('teacher_id', value)}
            />
          ) : null}

          {tab === 'homework' ? (
            <>
              <LearningTextField
                label="Description"
                value={form.description}
                error={fieldErrors.description}
                multiline
                onChangeText={(value) => onChange('description', value)}
              />
              <DatePickerField
                label="Due date"
                value={form.due_date}
                onChange={(value) => onChange('due_date', value)}
                error={fieldErrors.due_date}
              />
              <AcademicSelectField
                label="Visibility"
                value={form.is_active}
                placeholder="Choose visibility"
                options={[
                  { value: 'true', label: 'Active for students' },
                  { value: 'false', label: 'Hidden from students' },
                ]}
                onChange={(value) => onChange('is_active', value)}
              />
              <FilePickerRow fileName={selectedFile} label="Add attachment" onPress={onPickFile} />
              <Text style={styles.fieldHint}>PDF, Word or image file · Maximum 10 MB</Text>
            </>
          ) : tab === 'lesson-plans' ? (
            <>
              <DatePickerField
                label="Week starting"
                value={form.week_start}
                onChange={(value) => onChange('week_start', value)}
                error={fieldErrors.week_start}
              />
              <LearningTextField
                label="Objectives"
                value={form.objectives}
                error={fieldErrors.objectives}
                multiline
                onChangeText={(value) => onChange('objectives', value)}
              />
              <LearningTextField
                label="Lesson content"
                value={form.content}
                error={fieldErrors.content}
                multiline
                onChangeText={(value) => onChange('content', value)}
              />
              <LearningTextField
                label="Teaching methods"
                value={form.teaching_methods}
                error={fieldErrors.teaching_methods}
                multiline
                onChangeText={(value) => onChange('teaching_methods', value)}
              />
              <LearningTextField
                label="Resources"
                value={form.resources}
                error={fieldErrors.resources}
                multiline
                onChangeText={(value) => onChange('resources', value)}
              />
            </>
          ) : (
            <>
              <LearningTextField
                label="Academic year"
                value={form.academic_year}
                error={fieldErrors.academic_year}
                maxLength={20}
                onChangeText={(value) => onChange('academic_year', value)}
              />
              <LearningTextField
                label="Topics (one per line; prefix [x] for covered)"
                value={form.topics}
                error={fieldErrors.topics}
                multiline
                onChangeText={(value) => onChange('topics', value)}
              />
              <FilePickerRow fileName={selectedFile} label="Attach syllabus PDF" onPress={onPickFile} />
              <Text style={styles.fieldHint}>PDF only · Maximum 10 MB</Text>
            </>
          )}

          {formError ? (
            <View accessibilityRole="alert" style={styles.errorBanner}>
              <AlertCircle color={colors.error} size={17} />
              <Text style={styles.errorText}>{formError}</Text>
            </View>
          ) : null}

          {tab === 'lesson-plans' ? (
            <View style={styles.formButtons}>
              <AppButton
                label={recordId === null ? 'Save draft' : 'Save changes'}
                loading={loading && savingAction === 'draft'}
                disabled={loading}
                onPress={() => onSubmit('draft')}
                style={styles.formButton}
              />
              <AppButton
                label="Submit for review"
                variant="secondary"
                loading={loading && savingAction === 'submit'}
                disabled={loading}
                onPress={() => onSubmit('submit')}
                style={styles.formButton}
              />
            </View>
          ) : (
            <View style={styles.formButtons}>
              <AppButton
                label={recordId === null ? 'Create record' : 'Save changes'}
                loading={loading}
                disabled={loading}
                onPress={() => onSubmit()}
                style={styles.formButton}
              />
              <AppButton label="Cancel" variant="secondary" disabled={loading} onPress={onClose} style={styles.formButton} />
            </View>
          )}
        </ScrollView>
      </View>
    </Modal>
  );
}

function LearningTextField({
  label,
  value,
  error,
  maxLength,
  multiline = false,
  onChangeText,
}: {
  label: string;
  value: string;
  error?: string;
  maxLength?: number;
  multiline?: boolean;
  onChangeText: (value: string) => void;
}) {
  return (
    <View style={styles.inputField}>
      <Text style={styles.inputLabel}>{label}</Text>
      <TextInput
        accessibilityLabel={label}
        maxLength={maxLength}
        multiline={multiline}
        onChangeText={onChangeText}
        placeholder={label}
        placeholderTextColor={colors.placeholder}
        style={[styles.textInput, multiline ? styles.multilineInput : null, error ? styles.textInputError : null]}
        textAlignVertical={multiline ? 'top' : 'center'}
        value={value}
      />
      {error ? <Text style={styles.fieldError}>{error}</Text> : null}
    </View>
  );
}

function FilePickerRow({ label, fileName, onPress }: { label: string; fileName: string; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={styles.filePicker}>
      <Paperclip color={colors.royalBlue} size={17} />
      <View style={styles.filePickerCopy}>
        <Text style={styles.filePickerLabel}>{fileName || label}</Text>
        <Text style={styles.filePickerHint}>{fileName ? 'Tap to replace file' : 'Stored privately by the school'}</Text>
      </View>
      <Download color={colors.textSecondary} size={17} />
    </Pressable>
  );
}

function ActionButton({
  label,
  icon: Icon,
  onPress,
  disabled = false,
}: {
  label: string;
  icon: typeof Download;
  onPress: () => void;
  disabled?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={[styles.actionButton, disabled ? styles.actionDisabled : null]}
    >
      <Icon color={colors.royalBlue} size={15} />
      <Text style={styles.actionText}>{label}</Text>
    </Pressable>
  );
}

function DetailRow({ label, value }: { label: string; value: string | null }) {
  if (!value) return null;
  return (
    <View style={styles.detailRow}>
      <Text style={styles.detailLabel}>{label}</Text>
      <Text style={styles.detailText}>{value}</Text>
    </View>
  );
}

function StateCard({
  title,
  message,
  loading = false,
  action,
}: {
  title: string;
  message: string;
  loading?: boolean;
  action?: ReactNode;
}) {
  return (
    <View style={[cardSurface, styles.stateCard]}>
      {loading ? <CalendarDays color={colors.royalBlue} size={20} /> : <AlertCircle color={colors.royalBlue} size={20} />}
      <Text style={styles.stateTitle}>{title}</Text>
      <Text style={styles.stateText}>{message}</Text>
      {action}
    </View>
  );
}

function formatDate(value: string): string {
  const date = new Date(`${value}T00:00:00`);
  return Number.isNaN(date.getTime())
    ? value
    : date.toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });
}

const styles = StyleSheet.create({
  intro: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.md,
    borderRadius: radii.lg,
    backgroundColor: colors.blueTint,
  },
  introIcon: {
    width: 42,
    height: 42,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radii.md,
    backgroundColor: colors.white,
  },
  introCopy: { flex: 1, gap: 3 },
  introTitle: { color: colors.navy, fontSize: 14, fontWeight: '700' },
  introText: { color: colors.textSecondary, fontSize: 12, lineHeight: 17 },
  tabs: {
    flexDirection: 'row',
    gap: spacing.xs,
    padding: spacing.xs,
    borderRadius: radii.md,
    backgroundColor: colors.white,
  },
  tab: {
    flex: 1,
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingHorizontal: spacing.xs,
    borderRadius: radii.sm,
  },
  tabSelected: { backgroundColor: colors.blueTint },
  tabText: { color: colors.textSecondary, fontSize: 11, fontWeight: '600' },
  tabTextSelected: { color: colors.royalBlue, fontWeight: '700' },
  sectionHeading: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
    marginTop: spacing.sm,
  },
  sectionHeadingCopy: { flex: 1, gap: 3 },
  sectionTitle: { color: colors.textPrimary, fontSize: 18, fontWeight: '700' },
  sectionSubtitle: { color: colors.textSecondary, fontSize: 12 },
  addButton: {
    minHeight: 40,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingHorizontal: spacing.md,
    borderRadius: radii.md,
    backgroundColor: colors.navy,
  },
  addButtonText: { color: colors.white, fontSize: 13, fontWeight: '700' },
  recordList: { gap: spacing.sm },
  recordCard: { padding: spacing.md, borderRadius: radii.lg },
  recordHeader: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  recordIcon: {
    width: 42,
    height: 42,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radii.md,
  },
  recordCopy: { flex: 1, gap: 3 },
  recordTitle: { color: colors.textPrimary, fontSize: 14, fontWeight: '700' },
  recordMeta: { color: colors.textSecondary, fontSize: 11 },
  recordDate: { color: colors.royalBlue, fontSize: 11, fontWeight: '600' },
  statusPill: { paddingHorizontal: spacing.sm, paddingVertical: 5, borderRadius: radii.pill },
  statusText: { fontSize: 10, fontWeight: '700', textTransform: 'capitalize' },
  recordDetails: { gap: spacing.sm, marginTop: spacing.md, paddingTop: spacing.md, borderTopWidth: 1, borderTopColor: colors.border },
  detailText: { color: colors.textPrimary, fontSize: 13, lineHeight: 19 },
  detailMeta: { color: colors.textSecondary, fontSize: 12 },
  detailRow: { gap: 3 },
  detailLabel: { color: colors.textSecondary, fontSize: 11, fontWeight: '700', textTransform: 'uppercase' },
  actionRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, marginTop: spacing.xs },
  actionButton: {
    minHeight: 36,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: spacing.md,
    borderRadius: radii.sm,
    backgroundColor: colors.blueTint,
  },
  actionText: { color: colors.royalBlue, fontSize: 12, fontWeight: '700' },
  actionDisabled: { opacity: 0.55 },
  feedbackBox: { gap: spacing.xs, padding: spacing.sm, borderRadius: radii.sm, backgroundColor: '#FFF4DF' },
  feedbackLabel: { color: '#A96800', fontSize: 11, fontWeight: '700' },
  progressValue: { color: colors.royalBlue, fontSize: 15, fontWeight: '800' },
  progressTrack: { height: 6, overflow: 'hidden', marginTop: spacing.md, borderRadius: radii.pill, backgroundColor: colors.border },
  progressFill: { height: '100%', borderRadius: radii.pill, backgroundColor: colors.royalBlue },
  topicRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingVertical: 3 },
  topicMarker: { width: 18, height: 18, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: colors.border, borderRadius: radii.pill },
  topicCovered: { borderColor: colors.success, backgroundColor: colors.success },
  topicText: { flex: 1, color: colors.textPrimary, fontSize: 13 },
  stateCard: { alignItems: 'center', gap: spacing.sm, padding: spacing.xl, borderRadius: radii.lg },
  stateTitle: { color: colors.textPrimary, fontSize: 15, fontWeight: '700', textAlign: 'center' },
  stateText: { color: colors.textSecondary, fontSize: 13, lineHeight: 19, textAlign: 'center' },
  modalRoot: { flex: 1, backgroundColor: colors.background },
  modalHeader: {
    minHeight: 64,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    backgroundColor: colors.white,
  },
  modalTitle: { color: colors.textPrimary, fontSize: 18, fontWeight: '700' },
  modalClose: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center', borderRadius: radii.pill },
  modalContent: { gap: spacing.md, padding: spacing.lg, paddingBottom: spacing.xxxl },
  inputField: { gap: spacing.xs },
  inputLabel: { color: colors.textPrimary, fontSize: 13, fontWeight: '700' },
  textInput: {
    minHeight: 48,
    paddingHorizontal: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.md,
    color: colors.textPrimary,
    backgroundColor: colors.white,
    fontSize: 14,
  },
  multilineInput: { minHeight: 92, paddingTop: spacing.md },
  textInputError: { borderColor: colors.error },
  fieldError: { color: colors.error, fontSize: 11 },
  fieldHint: { color: colors.textSecondary, fontSize: 11 },
  filePicker: {
    minHeight: 58,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.md,
    backgroundColor: colors.white,
  },
  filePickerCopy: { flex: 1, gap: 2 },
  filePickerLabel: { color: colors.textPrimary, fontSize: 13, fontWeight: '600' },
  filePickerHint: { color: colors.textSecondary, fontSize: 11 },
  errorBanner: { flexDirection: 'row', gap: spacing.sm, padding: spacing.md, borderRadius: radii.md, backgroundColor: '#FDECEC' },
  errorText: { flex: 1, color: colors.error, fontSize: 12, lineHeight: 18 },
  formButtons: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.sm },
  formButton: { flex: 1 },
});
