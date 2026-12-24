import { useEffect, useState } from 'react';
import { router, useLocalSearchParams } from 'expo-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import type { ReactNode } from 'react';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AlertCircle, ChevronLeft } from 'lucide-react-native';
import { examinationApi, type ExamStatus, type ExamType, type ExamWriteData } from '@/core/api/examination-api';
import { AppButton } from '@/design-system/components/AppButton';
import { DatePickerField } from '@/design-system/components/DatePickerField';
import { cardSurface } from '@/design-system/card-style';
import { colors, radii, spacing } from '@/design-system/tokens';
import { AcademicSelectField } from '@/features/academic/AcademicSelectField';
import {
  schoolSetupErrorMessage,
  schoolSetupValidationErrors,
} from '@/features/school-setup/school-setup-error';

const examTypes: Array<{ value: ExamType; label: string }> = [
  { value: 'unit_test', label: 'Unit test' },
  { value: 'mid_term', label: 'Mid term' },
  { value: 'final', label: 'Final' },
  { value: 'custom', label: 'Custom' },
];

const examStatuses: Array<{ value: ExamStatus; label: string }> = [
  { value: 'draft', label: 'Draft' },
  { value: 'published', label: 'Published' },
  { value: 'completed', label: 'Completed' },
];

export default function ExamFormRoute() {
  const { examId: examIdParam } = useLocalSearchParams<{ examId?: string | string[] }>();
  const examIdText = Array.isArray(examIdParam) ? examIdParam[0] : examIdParam;
  const examId = examIdText === undefined ? null : Number(examIdText);

  if (examId !== null && (!Number.isSafeInteger(examId) || examId < 1)) {
    return (
      <ExamFormFrame title="Examination form">
        <StateCard
          title="Form unavailable"
          message="The selected examination identifier is invalid."
        />
      </ExamFormFrame>
    );
  }

  return <ExamForm key={examId ?? 'new'} examId={examId} />;
}

function ExamForm({ examId }: { examId: number | null }) {
  const queryClient = useQueryClient();
  const [values, setValues] = useState<ExamWriteData>({
    name: '',
    type: 'unit_test',
    class_id: 0,
    start_date: null,
    end_date: null,
    status: 'draft',
    description: null,
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState('');
  const examsQuery = useQuery({
    queryKey: ['academic', 'exams'],
    queryFn: () => examinationApi.schoolExams(),
  });
  const examQuery = useQuery({
    queryKey: ['academic', 'exam', examId],
    queryFn: () => {
      if (examId === null) throw new Error('An examination ID is required.');
      return examinationApi.schoolExam(examId);
    },
    enabled: examId !== null,
  });
  const canEdit = examId === null
    ? examsQuery.data?.capabilities.can_create === true
    : examQuery.data?.capabilities.can_edit === true;

  useEffect(() => {
    const exam = examQuery.data?.exam;
    if (!exam) return;
    setValues({
      name: exam.name,
      type: exam.type,
      class_id: exam.class?.id ?? 0,
      start_date: exam.start_date,
      end_date: exam.end_date,
      status: exam.status,
      description: exam.description,
    });
  }, [examQuery.data]);

  const save = useMutation({
    mutationFn: () => examId === null
      ? examinationApi.createExam(values)
      : examinationApi.updateExam(examId, values),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['academic', 'exams'] });
      router.replace('/exams');
    },
    onError: (error) => {
      setErrors(schoolSetupValidationErrors(error));
      setFormError(
        schoolSetupErrorMessage(error, 'The examination could not be saved. Check the fields and try again.'),
      );
    },
  });

  const setField = <K extends keyof ExamWriteData>(field: K, value: ExamWriteData[K]) => {
    setValues((current) => ({ ...current, [field]: value }));
    setErrors((current) => {
      const next = { ...current };
      delete next[field];
      return next;
    });
    setFormError('');
  };

  const submit = () => {
    const nextErrors: Record<string, string> = {};
    if (!values.name.trim()) nextErrors.name = 'Enter an examination name.';
    if (!values.class_id) nextErrors.class_id = 'Select a class.';
    if (values.start_date && values.end_date && values.end_date < values.start_date) {
      nextErrors.end_date = 'End date cannot be before start date.';
    }
    setErrors(nextErrors);
    setFormError('');
    if (Object.keys(nextErrors).length > 0) return;

    save.mutate();
  };

  const loading = examsQuery.isPending || (examId !== null && examQuery.isPending);
  if (loading) {
    return (
      <ExamFormFrame title={examId === null ? 'Add examination' : 'Edit examination'}>
        <View style={[cardSurface, styles.stateCard]}>
          <ActivityIndicator color={colors.royalBlue} />
          <Text style={styles.stateText}>Loading examination form…</Text>
        </View>
      </ExamFormFrame>
    );
  }

  if (examsQuery.isError || (examId !== null && examQuery.isError)) {
    const error = examsQuery.error ?? examQuery.error;
    return (
      <ExamFormFrame title={examId === null ? 'Add examination' : 'Edit examination'}>
        <StateCard
          title="Could not load examination form"
          message={schoolSetupErrorMessage(error, 'Please try again.')}
          action={
            <AppButton
              label="Try again"
              onPress={() => {
                void examsQuery.refetch();
                if (examId !== null) void examQuery.refetch();
              }}
              variant="secondary"
            />
          }
        />
      </ExamFormFrame>
    );
  }

  if (!canEdit) {
    return (
      <ExamFormFrame title={examId === null ? 'Add examination' : 'Edit examination'}>
        <StateCard
          title="Read-only access"
          message="Your account does not have permission to change this examination."
          action={<AppButton label="Go back" onPress={() => router.back()} variant="secondary" />}
        />
      </ExamFormFrame>
    );
  }

  return (
    <ExamFormFrame title={examId === null ? 'Add examination' : 'Edit examination'}>
      <View style={styles.form}>
        <TextField
          label="Examination name"
          value={values.name}
          error={errors.name}
          maxLength={150}
          onChangeText={(value) => setField('name', value)}
        />
        <AcademicSelectField
          label="Class"
          value={values.class_id ? String(values.class_id) : ''}
          placeholder="Select a class"
          options={examsQuery.data?.classes.map((schoolClass) => ({
            value: String(schoolClass.id),
            label: schoolClass.name,
          })) ?? []}
          onChange={(value) => setField('class_id', Number(value))}
          disabled={examQuery.data?.class_locked}
        />
        {errors.class_id ? <Text style={styles.fieldError}>{errors.class_id}</Text> : null}
        {examQuery.data?.class_locked ? (
          <Text style={styles.fieldHint}>
            Class cannot be changed after marks have been recorded.
          </Text>
        ) : null}
        <AcademicSelectField
          label="Type"
          value={values.type}
          placeholder="Select examination type"
          options={examTypes.map(({ value, label }) => ({ value, label }))}
          onChange={(value) => {
            const selectedType = examTypes.find((option) => option.value === value);
            if (selectedType) setField('type', selectedType.value);
          }}
        />
        <View style={styles.dateFields}>
          <DatePickerField
            label="Start date"
            value={values.start_date ?? ''}
            allowClear
            onChange={(value) => setField('start_date', value || null)}
            error={errors.start_date}
          />
          <DatePickerField
            label="End date"
            value={values.end_date ?? ''}
            allowClear
            onChange={(value) => setField('end_date', value || null)}
            error={errors.end_date}
          />
        </View>
        <AcademicSelectField
          label="Status"
          value={values.status}
          placeholder="Select status"
          options={examStatuses.map(({ value, label }) => ({ value, label }))}
          onChange={(value) => {
            const selectedStatus = examStatuses.find((option) => option.value === value);
            if (selectedStatus) setField('status', selectedStatus.value);
          }}
        />
        <TextField
          label="Description"
          value={values.description ?? ''}
          error={errors.description}
          maxLength={500}
          multiline
          onChangeText={(value) => setField('description', value || null)}
        />
        {formError ? (
          <View accessibilityRole="alert" style={styles.errorBanner}>
            <AlertCircle color={colors.error} size={18} />
            <Text style={styles.errorText}>{formError}</Text>
          </View>
        ) : null}
        <AppButton
          label={examId === null ? 'Create examination' : 'Save changes'}
          loading={save.isPending}
          disabled={save.isPending}
          onPress={submit}
        />
        <AppButton
          label="Cancel"
          variant="secondary"
          disabled={save.isPending}
          onPress={() => router.back()}
        />
      </View>
    </ExamFormFrame>
  );
}

function ExamFormFrame({ title, children }: { title: string; children: ReactNode }) {
  return (
    <SafeAreaView edges={['top']} style={styles.safeArea}>
      <StatusBar style="light" />
      <View style={styles.header}>
        <Pressable
          accessibilityLabel="Back to examinations"
          accessibilityRole="button"
          onPress={() => router.back()}
          style={styles.backButton}
        >
          <ChevronLeft color={colors.white} size={22} />
        </Pressable>
        <View>
          <Text style={styles.headerEyebrow}>ACADEMIC</Text>
          <Text style={styles.headerTitle}>{title}</Text>
        </View>
      </View>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        {children}
      </ScrollView>
    </SafeAreaView>
  );
}

function StateCard({
  title,
  message,
  action,
}: {
  title: string;
  message: string;
  action?: ReactNode;
}) {
  return (
    <View style={[cardSurface, styles.stateCard]}>
      <Text style={styles.stateTitle}>{title}</Text>
      <Text style={styles.stateText}>{message}</Text>
      {action}
    </View>
  );
}

function TextField({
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
  maxLength: number;
  multiline?: boolean;
  onChangeText: (value: string) => void;
}) {
  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        accessibilityLabel={label}
        maxLength={maxLength}
        multiline={multiline}
        onChangeText={onChangeText}
        style={[styles.input, multiline ? styles.multiline : null, error ? styles.inputError : null]}
        value={value}
      />
      {error ? <Text style={styles.fieldError}>{error}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.navy,
  },
  header: {
    minHeight: 72,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingHorizontal: spacing.lg,
    backgroundColor: colors.navy,
  },
  backButton: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radii.pill,
    backgroundColor: 'rgba(255,255,255,0.12)',
  },
  headerEyebrow: {
    color: 'rgba(255,255,255,0.68)',
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 1,
  },
  headerTitle: {
    color: colors.white,
    fontSize: 19,
    fontWeight: '700',
  },
  content: {
    flexGrow: 1,
    padding: spacing.lg,
    paddingBottom: spacing.xxxl,
    backgroundColor: colors.background,
  },
  form: {
    gap: spacing.md,
  },
  field: {
    gap: spacing.xs,
  },
  label: {
    color: colors.textPrimary,
    fontSize: 13,
    fontWeight: '700',
  },
  input: {
    minHeight: 48,
    paddingHorizontal: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.md,
    backgroundColor: colors.white,
    color: colors.textPrimary,
    fontSize: 14,
  },
  inputError: {
    borderColor: colors.error,
  },
  multiline: {
    minHeight: 100,
    paddingTop: spacing.md,
    textAlignVertical: 'top',
  },
  dateFields: {
    gap: spacing.md,
  },
  fieldError: {
    color: colors.error,
    fontSize: 11,
  },
  fieldHint: {
    color: colors.textSecondary,
    fontSize: 11,
  },
  stateCard: {
    minHeight: 150,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    padding: spacing.lg,
  },
  stateTitle: {
    color: colors.textPrimary,
    fontSize: 15,
    fontWeight: '700',
    textAlign: 'center',
  },
  stateText: {
    color: colors.textSecondary,
    fontSize: 13,
    lineHeight: 19,
    textAlign: 'center',
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    padding: spacing.md,
    borderRadius: radii.md,
    backgroundColor: '#FDECEC',
  },
  errorText: {
    flex: 1,
    color: colors.error,
    fontSize: 12,
    lineHeight: 18,
  },
});
