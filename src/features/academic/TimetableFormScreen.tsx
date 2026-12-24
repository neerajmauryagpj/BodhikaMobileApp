import { useEffect, useState } from 'react';
import { router, useLocalSearchParams } from 'expo-router';
import { ActivityIndicator, StyleSheet, Text, TextInput, View } from 'react-native';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { AlertCircle } from 'lucide-react-native';
import { academicApi, type TimetableDayName, type TimetableWriteData } from '@/core/api/academic-api';
import { AppButton } from '@/design-system/components/AppButton';
import { TimePickerField } from '@/design-system/components/TimePickerField';
import { cardSurface } from '@/design-system/card-style';
import { colors, radii, spacing } from '@/design-system/tokens';
import { AcademicSelectField } from '@/features/academic/AcademicSelectField';
import { SchoolSetupPageFrame } from '@/features/school-setup/SchoolSetupPageFrame';
import {
  schoolSetupErrorMessage,
  schoolSetupValidationErrors,
} from '@/features/school-setup/school-setup-error';
import { useAuthStore } from '@/stores/auth-store';

const days: Array<{ value: TimetableDayName; label: string }> = [
  { value: 'monday', label: 'Monday' },
  { value: 'tuesday', label: 'Tuesday' },
  { value: 'wednesday', label: 'Wednesday' },
  { value: 'thursday', label: 'Thursday' },
  { value: 'friday', label: 'Friday' },
  { value: 'saturday', label: 'Saturday' },
  { value: 'sunday', label: 'Sunday' },
];

type FormErrors = Partial<Record<keyof TimetableWriteData, string>>;

export function TimetableFormScreen() {
  const {
    period_id: periodParam,
    class_id: classParam,
    section_id: sectionParam,
    day_of_week: dayParam,
  } = useLocalSearchParams<{
    period_id?: string;
    class_id?: string;
    section_id?: string;
    day_of_week?: string;
  }>();
  const periodId = parsePositiveId(periodParam);
  const invalidPeriodId = periodParam !== undefined && periodId === null;
  const routeClassId = parsePositiveId(classParam);
  const routeSectionId = parsePositiveId(sectionParam);
  const routeDay = days.find((day) => day.value === dayParam)?.value ?? 'monday';
  const role = useAuthStore((state) => state.user?.role);
  const canEditRole = role === 'school-admin' || role === 'principal';
  const [classId, setClassId] = useState(routeClassId ? String(routeClassId) : '');
  const [sectionId, setSectionId] = useState(routeSectionId ? String(routeSectionId) : '');
  const [values, setValues] = useState<TimetableWriteData>(() => ({
    class_id: routeClassId ?? 0,
    section_id: routeSectionId,
    subject_id: 0,
    teacher_id: null,
    day_of_week: routeDay,
    start_time: '08:00',
    end_time: '08:45',
    room: '',
    notes: '',
  }));
  const [errors, setErrors] = useState<FormErrors>({});
  const [formError, setFormError] = useState('');
  const queryClient = useQueryClient();
  const optionsQuery = useQuery({
    queryKey: ['academic', 'timetable-form-options', classId, sectionId],
    queryFn: () =>
      academicApi.schoolTimetable({
        class_id: classId ? Number(classId) : undefined,
        section_id: sectionId ? Number(sectionId) : undefined,
      }),
    enabled: canEditRole,
  });
  const periods = optionsQuery.data?.days.flatMap((day) => day.periods) ?? [];
  const editingPeriod = periodId
    ? periods.find((period) => period.id === periodId)
    : undefined;
  const sectionOptions = optionsQuery.data?.sections
    .filter((section) => String(section.class_id) === classId)
    .map((section) => ({ value: String(section.id), label: section.name })) ?? [];
  const subjectOptions = optionsQuery.data?.subjects.map((subject) => ({
    value: String(subject.id),
    label: subject.code ? `${subject.name} (${subject.code})` : subject.name,
  })) ?? [];
  const teacherOptions = [
    { value: '', label: 'No assigned teacher' },
    ...(optionsQuery.data?.teachers.map((teacher) => ({
      value: String(teacher.id),
      label: `${teacher.full_name}${teacher.employee_id ? ` (${teacher.employee_id})` : ''}`,
    })) ?? []),
  ];

  useEffect(() => {
    if (!editingPeriod) return;
    setClassId(String(editingPeriod.class_id));
    setSectionId(editingPeriod.section_id ? String(editingPeriod.section_id) : '');
    setValues({
      class_id: editingPeriod.class_id,
      section_id: editingPeriod.section_id,
      subject_id: editingPeriod.subject_id,
      teacher_id: editingPeriod.teacher_id,
      day_of_week: editingPeriod.day_of_week,
      start_time: editingPeriod.start_time,
      end_time: editingPeriod.end_time,
      room: editingPeriod.room ?? '',
      notes: editingPeriod.notes ?? '',
    });
  }, [editingPeriod]);

  const save = useMutation({
    mutationFn: (payload: TimetableWriteData) =>
      periodId
        ? academicApi.updateTimetablePeriod(periodId, payload)
        : academicApi.createTimetablePeriod(payload),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['academic', 'timetable'] });
      router.replace('/timetable');
    },
    onError: (error) => {
      const validationErrors = schoolSetupValidationErrors(error);
      setErrors({
        class_id: validationErrors.class_id,
        section_id: validationErrors.section_id,
        subject_id: validationErrors.subject_id,
        teacher_id: validationErrors.teacher_id,
        day_of_week: validationErrors.day_of_week,
        start_time: validationErrors.start_time,
        end_time: validationErrors.end_time,
        room: validationErrors.room,
        notes: validationErrors.notes,
      });
      setFormError(
        schoolSetupErrorMessage(
          error,
          'The timetable period could not be saved. Check the fields and try again.',
        ),
      );
    },
  });

  const updateField = <K extends keyof TimetableWriteData>(
    key: K,
    value: TimetableWriteData[K],
  ) => {
    setValues((current) => ({ ...current, [key]: value }));
    setErrors((current) => {
      const next = { ...current };
      delete next[key];
      return next;
    });
    setFormError('');
  };

  const submit = () => {
    const nextErrors = validate(values, classId, subjectOptions.length);
    setErrors(nextErrors);
    setFormError('');
    if (Object.keys(nextErrors).length) return;
    save.mutate({
      ...values,
      class_id: Number(classId),
      section_id: sectionId ? Number(sectionId) : null,
      subject_id: Number(values.subject_id),
      teacher_id: values.teacher_id ? Number(values.teacher_id) : null,
      room: values.room?.trim() || null,
      notes: values.notes?.trim() || null,
    });
  };

  if (!canEditRole) {
    return (
      <SchoolSetupPageFrame title="Timetable period">
        <StateCard
          title="Read-only access"
          description="Only school accounts with timetable management permission can edit periods."
        />
      </SchoolSetupPageFrame>
    );
  }

  if (invalidPeriodId) {
    return (
      <SchoolSetupPageFrame title="Edit period">
        <StateCard
          title="Period unavailable"
          description="The timetable period identifier is invalid."
        />
      </SchoolSetupPageFrame>
    );
  }

  if (optionsQuery.isPending) {
    return (
      <SchoolSetupPageFrame title={periodId ? 'Edit period' : 'Add period'}>
        <View style={[cardSurface, styles.stateCard]}>
          <ActivityIndicator color={colors.royalBlue} />
          <Text style={styles.stateText}>Loading timetable options…</Text>
        </View>
      </SchoolSetupPageFrame>
    );
  }

  if (optionsQuery.isError) {
    return (
      <SchoolSetupPageFrame title={periodId ? 'Edit period' : 'Add period'}>
        <View style={[cardSurface, styles.stateCard]}>
          <AlertCircle color={colors.error} size={22} />
          <Text style={styles.stateTitle}>Timetable options unavailable</Text>
          <Text style={styles.stateText}>
            {schoolSetupErrorMessage(optionsQuery.error, 'Try again after checking your connection.')}
          </Text>
          <AppButton label="Try again" onPress={() => void optionsQuery.refetch()} />
        </View>
      </SchoolSetupPageFrame>
    );
  }

  if (!optionsQuery.data?.can_manage) {
    return (
      <SchoolSetupPageFrame title="Timetable period">
        <StateCard
          title="Read-only access"
          description="Your account does not have timetable management permission."
        />
      </SchoolSetupPageFrame>
    );
  }

  if (periodId && !editingPeriod) {
    return (
      <SchoolSetupPageFrame title="Edit period">
        <StateCard
          title="Period unavailable"
          description="The period is not in this school timetable or may have been removed."
        />
      </SchoolSetupPageFrame>
    );
  }

  return (
    <SchoolSetupPageFrame title={periodId ? 'Edit timetable period' : 'Add timetable period'}>
      <View style={[cardSurface, styles.formCard]}>
        <Text style={styles.formIntro}>
          Select a class schedule and enter the period details.
        </Text>
        <AcademicSelectField
          label="Class"
          value={classId}
          placeholder="Select a class"
          options={
            optionsQuery.data.classes.map((schoolClass) => ({
              value: String(schoolClass.id),
              label: schoolClass.name,
            }))
          }
          onChange={(value) => {
            setClassId(value);
            setSectionId('');
            updateField('class_id', Number(value) || 0);
            updateField('section_id', null);
            updateField('subject_id', 0);
          }}
          disabled={Boolean(periodId)}
        />
        <AcademicSelectField
          label="Section"
          value={sectionId}
          placeholder="All sections"
          options={[
            { value: '', label: 'All sections' },
            ...sectionOptions,
          ]}
          onChange={(value) => {
            setSectionId(value);
            updateField('section_id', value ? Number(value) : null);
          }}
          disabled={Boolean(periodId) || !classId || sectionOptions.length === 0}
        />
        {errors.class_id ? <FieldError message={errors.class_id} /> : null}
        {errors.section_id ? <FieldError message={errors.section_id} /> : null}

        <AcademicSelectField
          label="Subject"
          value={values.subject_id ? String(values.subject_id) : ''}
          placeholder={classId ? 'Select a subject' : 'Select a class first'}
          options={subjectOptions}
          onChange={(value) => updateField('subject_id', Number(value) || 0)}
          disabled={!classId || subjectOptions.length === 0}
        />
        {errors.subject_id ? <FieldError message={errors.subject_id} /> : null}

        <AcademicSelectField
          label="Teacher (optional)"
          value={values.teacher_id ? String(values.teacher_id) : ''}
          placeholder="No assigned teacher"
          options={teacherOptions}
          onChange={(value) => updateField('teacher_id', value ? Number(value) : null)}
        />
        {errors.teacher_id ? <FieldError message={errors.teacher_id} /> : null}

        <AcademicSelectField
          label="Day"
          value={values.day_of_week}
          placeholder="Select a day"
          options={days}
          onChange={(value) => {
            const selectedDay = days.find((day) => day.value === value);
            if (selectedDay) updateField('day_of_week', selectedDay.value);
          }}
        />
        {errors.day_of_week ? <FieldError message={errors.day_of_week} /> : null}

        <View style={styles.timeFields}>
          <TimePickerField
            label="Start time"
            value={values.start_time}
            onChange={(value) => updateField('start_time', value)}
            error={errors.start_time}
          />
          <TimePickerField
            label="End time"
            value={values.end_time}
            onChange={(value) => updateField('end_time', value)}
            error={errors.end_time}
          />
        </View>
        <FormField
          label="Room / hall"
          value={values.room ?? ''}
          onChange={(value) => updateField('room', value)}
          error={errors.room}
          maxLength={50}
          placeholder="e.g. Room 101"
        />
        <FormField
          label="Notes (optional)"
          value={values.notes ?? ''}
          onChange={(value) => updateField('notes', value)}
          error={errors.notes}
          maxLength={200}
          multiline
          placeholder="Additional details"
        />

        {formError ? (
          <View accessibilityRole="alert" style={styles.errorBanner}>
            <AlertCircle color={colors.error} size={18} />
            <Text style={styles.errorText}>{formError}</Text>
          </View>
        ) : null}
        <AppButton
          label={periodId ? 'Save changes' : 'Create period'}
          loading={save.isPending}
          onPress={submit}
        />
      </View>
    </SchoolSetupPageFrame>
  );
}

function parsePositiveId(value: string | undefined) {
  if (!value) return null;
  const parsed = Number(value);
  return Number.isSafeInteger(parsed) && parsed > 0 ? parsed : null;
}

function validate(
  values: TimetableWriteData,
  classId: string,
  subjectCount: number,
): FormErrors {
  const errors: FormErrors = {};
  const timePattern = /^([01]\d|2[0-3]):[0-5]\d$/;

  if (!parsePositiveId(classId)) errors.class_id = 'Select a class.';
  if (classId && subjectCount === 0) errors.subject_id = 'This class has no available subjects.';
  else if (!values.subject_id) errors.subject_id = 'Select a subject.';
  if (!values.day_of_week) errors.day_of_week = 'Select a day.';
  if (!timePattern.test(values.start_time)) errors.start_time = 'Select a valid start time.';
  if (!timePattern.test(values.end_time)) errors.end_time = 'Select a valid end time.';
  if (
    timePattern.test(values.start_time)
    && timePattern.test(values.end_time)
    && values.end_time <= values.start_time
  ) {
    errors.end_time = 'End time must be later than start time.';
  }
  if ((values.room?.length ?? 0) > 50) errors.room = 'Room must be 50 characters or fewer.';
  if ((values.notes?.length ?? 0) > 200) errors.notes = 'Notes must be 200 characters or fewer.';

  return errors;
}

function FormField({
  label,
  value,
  onChange,
  error,
  maxLength,
  multiline = false,
  placeholder,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  error?: string;
  maxLength: number;
  multiline?: boolean;
  placeholder: string;
}) {
  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        accessibilityLabel={label}
        maxLength={maxLength}
        multiline={multiline}
        onChangeText={onChange}
        placeholder={placeholder}
        placeholderTextColor={colors.placeholder}
        style={[styles.input, multiline ? styles.multiline : null, error ? styles.inputError : null]}
        value={value}
      />
      {error ? <FieldError message={error} /> : null}
    </View>
  );
}

function FieldError({ message }: { message: string }) {
  return <Text style={styles.fieldError}>{message}</Text>;
}

function StateCard({
  title,
  description,
}: {
  title: string;
  description: string;
}) {
  return (
    <View style={[cardSurface, styles.stateCard]}>
      <Text style={styles.stateTitle}>{title}</Text>
      <Text style={styles.stateText}>{description}</Text>
      <AppButton label="Go back" onPress={() => router.back()} variant="secondary" />
    </View>
  );
}

const styles = StyleSheet.create({
  formCard: {
    gap: spacing.lg,
    padding: spacing.lg,
  },
  formIntro: {
    color: colors.textSecondary,
    fontSize: 12,
    lineHeight: 18,
  },
  timeFields: {
    gap: spacing.md,
  },
  field: {
    gap: spacing.xs,
  },
  label: {
    color: colors.textPrimary,
    fontSize: 12,
    fontWeight: '600',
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
    minHeight: 88,
    paddingTop: spacing.md,
    textAlignVertical: 'top',
  },
  fieldError: {
    color: colors.error,
    fontSize: 11,
    lineHeight: 16,
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: '#F2BBBB',
    borderRadius: radii.md,
    backgroundColor: '#FFF1F1',
  },
  errorText: {
    flex: 1,
    color: colors.error,
    fontSize: 12,
    lineHeight: 18,
  },
  stateCard: {
    minHeight: 150,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.md,
    padding: spacing.lg,
    borderRadius: radii.lg,
  },
  stateTitle: {
    color: colors.textPrimary,
    fontSize: 16,
    fontWeight: '700',
    textAlign: 'center',
  },
  stateText: {
    color: colors.textSecondary,
    fontSize: 13,
    lineHeight: 19,
    textAlign: 'center',
  },
});
