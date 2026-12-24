import { useEffect, useState } from 'react';
import { router, useLocalSearchParams } from 'expo-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ActivityIndicator,
  KeyboardTypeOptions,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import type {
  SchoolSetupRecord,
  SchoolSetupResource,
  SchoolSetupWriteData,
} from '@/core/api/school-setup-api';
import { schoolSetupApi } from '@/core/api/school-setup-api';
import { DatePickerField } from '@/design-system/components/DatePickerField';
import { TimePickerField } from '@/design-system/components/TimePickerField';
import { useAuthStore } from '@/stores/auth-store';
import { AppButton } from '@/design-system/components/AppButton';
import { cardSurface } from '@/design-system/card-style';
import { colors, radii, spacing } from '@/design-system/tokens';
import { SchoolSetupClassPicker } from '@/features/school-setup/SchoolSetupClassPicker';
import { SchoolSetupPageFrame } from '@/features/school-setup/SchoolSetupPageFrame';
import {
  schoolSetupErrorMessage,
  schoolSetupValidationErrors,
} from '@/features/school-setup/school-setup-error';

const resourceTitles: Record<SchoolSetupResource, string> = {
  classes: 'Class',
  sections: 'Section',
  subjects: 'Subject',
  shifts: 'Shift',
  holidays: 'Holiday',
};

function isSchoolSetupResource(value: string | undefined): value is SchoolSetupResource {
  return value === 'classes'
    || value === 'sections'
    || value === 'subjects'
    || value === 'shifts'
    || value === 'holidays';
}

export default function SchoolSetupFormRoute() {
  const { resource: resourceParam, id: idParam } = useLocalSearchParams<{
    resource?: string;
    id?: string;
  }>();
  const parsedId = idParam === undefined ? null : Number(idParam);

  if (
    !isSchoolSetupResource(resourceParam)
    || (parsedId !== null && (!Number.isSafeInteger(parsedId) || parsedId < 1))
  ) {
    return (
      <SchoolSetupPageFrame title="School Setup">
        <View style={[cardSurface, styles.stateCard]}>
          <Text style={styles.stateTitle}>Form unavailable</Text>
          <Text style={styles.stateText}>Return to the School Setup module list.</Text>
        </View>
      </SchoolSetupPageFrame>
    );
  }

  return <SchoolSetupForm resource={resourceParam} recordId={parsedId} />;
}

function SchoolSetupForm({
  resource,
  recordId,
}: {
  resource: SchoolSetupResource;
  recordId: number | null;
}) {
  const user = useAuthStore((state) => state.user);
  const canManage = user?.role === 'school-admin';
  const queryClient = useQueryClient();
  const [values, setValues] = useState<Record<string, string>>(
    () => initialValues(resource),
  );
  const [classLabel, setClassLabel] = useState<string | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState('');
  const editingRecord = useQuery({
    queryKey: ['school-setup', resource, recordId],
    queryFn: () => {
      if (recordId === null) throw new Error('A record ID is required.');
      return schoolSetupApi.get(resource, recordId);
    },
    enabled: canManage && recordId !== null,
  });

  useEffect(() => {
    if (!editingRecord.data) return;
    const formValues = toFormValues(resource, editingRecord.data);
    setValues(formValues);
    if ('school_class' in editingRecord.data) {
      setClassLabel(editingRecord.data.school_class?.name ?? null);
    }
  }, [editingRecord.data, resource]);

  const save = useMutation({
    mutationFn: (payload: SchoolSetupWriteData) =>
      recordId === null
        ? schoolSetupApi.create(resource, payload)
        : schoolSetupApi.update(resource, recordId, payload),
    onSuccess: async (record) => {
      await queryClient.invalidateQueries({
        queryKey: ['school-setup', resource],
      });
      router.replace({
        pathname: '/school-setup/[resource]/[id]',
        params: { resource, id: String(record.id) },
      });
    },
    onError: (error) => {
      setErrors(schoolSetupValidationErrors(error));
      setFormError(
        schoolSetupErrorMessage(
          error,
          'The record could not be saved. Check the fields and try again.',
        ),
      );
    },
  });

  const updateField = (field: string, value: string) => {
    setValues((current) => ({ ...current, [field]: value }));
    setErrors((current) => {
      const next = { ...current };
      delete next[field];
      return next;
    });
    setFormError('');
  };

  const submit = () => {
    const localErrors = validateValues(resource, values);
    setErrors(localErrors);
    setFormError('');
    if (Object.keys(localErrors).length) return;

    save.mutate(toPayload(resource, values));
  };

  if (!canManage) {
    return (
      <SchoolSetupPageFrame title={`${resourceTitles[resource]} form`}>
        <View style={[cardSurface, styles.stateCard]}>
          <Text style={styles.stateTitle}>Read-only access</Text>
          <Text style={styles.stateText}>
            Only authorized School Admin accounts can create or edit these records.
          </Text>
          <AppButton label="Go back" onPress={() => router.back()} variant="secondary" />
        </View>
      </SchoolSetupPageFrame>
    );
  }

  if (recordId !== null && editingRecord.isLoading) {
    return (
      <SchoolSetupPageFrame title={`Edit ${resourceTitles[resource]}`}>
        <View style={[cardSurface, styles.stateCard]}>
          <ActivityIndicator color={colors.royalBlue} />
          <Text style={styles.stateText}>Loading record…</Text>
        </View>
      </SchoolSetupPageFrame>
    );
  }

  if (recordId !== null && editingRecord.isError) {
    return (
      <SchoolSetupPageFrame title={`Edit ${resourceTitles[resource]}`}>
        <View style={[cardSurface, styles.stateCard]}>
          <Text style={styles.stateTitle}>Could not load record</Text>
          <Text style={styles.stateText}>
            {schoolSetupErrorMessage(editingRecord.error, 'Please try again.')}
          </Text>
          <AppButton
            label="Try again"
            onPress={() => void editingRecord.refetch()}
            variant="secondary"
          />
        </View>
      </SchoolSetupPageFrame>
    );
  }

  return (
    <SchoolSetupPageFrame
      title={`${recordId === null ? 'Add' : 'Edit'} ${resourceTitles[resource]}`}
    >
      <View style={[cardSurface, styles.formCard]}>
        <Text style={styles.formIntro}>
          {recordId === null
            ? `Add a ${resourceTitles[resource].toLowerCase()} using the school's existing setup fields.`
            : `Update this ${resourceTitles[resource].toLowerCase()} record.`}
        </Text>

        <FormField
          error={errors.name}
          label={`${resourceTitles[resource]} name`}
          onChangeText={(value) => updateField('name', value)}
          value={values.name ?? ''}
        />

        {resource === 'classes' ? (
          <>
            <FormField
              error={errors.numeric_name}
              keyboardType="number-pad"
              label="Order (numeric)"
              onChangeText={(value) => updateField('numeric_name', value)}
              value={values.numeric_name ?? ''}
            />
            <FormField
              error={errors.capacity}
              keyboardType="number-pad"
              label="Capacity"
              onChangeText={(value) => updateField('capacity', value)}
              value={values.capacity ?? '0'}
            />
          </>
        ) : null}

        {resource === 'sections' ? (
          <>
            <SchoolSetupClassPicker
              error={errors.class_id}
              label="Class"
              onChange={(value, label) => {
                updateField('class_id', value === null ? '' : String(value));
                setClassLabel(label);
              }}
              selectedLabel={classLabel}
              value={values.class_id ? Number(values.class_id) : null}
            />
            <FormField
              error={errors.capacity}
              keyboardType="number-pad"
              label="Capacity"
              onChangeText={(value) => updateField('capacity', value)}
              value={values.capacity ?? '0'}
            />
          </>
        ) : null}

        {resource === 'subjects' ? (
          <>
            <SchoolSetupClassPicker
              error={errors.class_id}
              label="Class"
              onChange={(value, label) => {
                updateField('class_id', value === null ? '' : String(value));
                setClassLabel(label);
              }}
              selectedLabel={classLabel}
              value={values.class_id ? Number(values.class_id) : null}
            />
            <FormField
              error={errors.code}
              label="Subject code (optional)"
              onChangeText={(value) => updateField('code', value)}
              value={values.code ?? ''}
            />
            <View style={styles.field}>
              <Text style={styles.label}>Subject type</Text>
              <View style={styles.choiceRow}>
                {(['theory', 'practical'] as const).map((type) => (
                  <Pressable
                    key={type}
                    accessibilityRole="radio"
                    accessibilityState={{ checked: values.type === type }}
                    onPress={() => updateField('type', type)}
                    style={[
                      styles.choice,
                      values.type === type ? styles.choiceSelected : null,
                    ]}
                  >
                    <Text
                      style={[
                        styles.choiceText,
                        values.type === type ? styles.choiceTextSelected : null,
                      ]}
                    >
                      {type === 'theory' ? 'Theory' : 'Practical'}
                    </Text>
                  </Pressable>
                ))}
              </View>
              {errors.type ? <Text style={styles.errorText}>{errors.type}</Text> : null}
            </View>
            <FormField
              error={errors.full_marks}
              keyboardType="number-pad"
              label="Full marks"
              onChangeText={(value) => updateField('full_marks', value)}
              value={values.full_marks ?? '100'}
            />
            <FormField
              error={errors.pass_marks}
              keyboardType="number-pad"
              label="Pass marks"
              onChangeText={(value) => updateField('pass_marks', value)}
              value={values.pass_marks ?? '33'}
            />
          </>
        ) : null}

        {resource === 'shifts' ? (
          <>
            <TimePickerField
              error={errors.start_time}
              label="Start time"
              onChange={(value) => updateField('start_time', value)}
              value={values.start_time ?? ''}
            />
            <TimePickerField
              error={errors.end_time}
              label="End time"
              onChange={(value) => updateField('end_time', value)}
              value={values.end_time ?? ''}
            />
          </>
        ) : null}

        {resource === 'holidays' ? (
          <>
            <DatePickerField
              error={errors.date}
              label="Holiday date"
              onChange={(value) => updateField('date', value)}
              value={values.date ?? ''}
            />
            <FormField
              error={errors.description}
              label="Description (optional)"
              multiline
              onChangeText={(value) => updateField('description', value)}
              value={values.description ?? ''}
            />
          </>
        ) : null}

        {formError ? (
          <View style={styles.errorBanner}>
            <Text style={styles.errorText}>{formError}</Text>
          </View>
        ) : null}
        <AppButton
          label={recordId === null ? `Create ${resourceTitles[resource]}` : 'Save changes'}
          loading={save.isPending}
          onPress={submit}
        />
      </View>
    </SchoolSetupPageFrame>
  );
}

function FormField({
  label,
  value,
  onChangeText,
  error,
  keyboardType,
  placeholder,
  multiline = false,
}: {
  label: string;
  value: string;
  onChangeText: (value: string) => void;
  error?: string;
  keyboardType?: KeyboardTypeOptions;
  placeholder?: string;
  multiline?: boolean;
}) {
  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        accessibilityLabel={label}
        keyboardType={keyboardType}
        multiline={multiline}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={colors.placeholder}
        style={[styles.input, multiline ? styles.multiline : null, error ? styles.inputError : null]}
        value={value}
      />
      {error ? <Text style={styles.errorText}>{error}</Text> : null}
    </View>
  );
}

function initialValues(resource: SchoolSetupResource): Record<string, string> {
  switch (resource) {
    case 'classes':
      return { name: '', numeric_name: '', capacity: '0' };
    case 'sections':
      return { class_id: '', name: '', capacity: '0' };
    case 'subjects':
      return {
        class_id: '',
        name: '',
        code: '',
        type: 'theory',
        full_marks: '100',
        pass_marks: '33',
      };
    case 'shifts':
      return { name: '', start_time: '08:00', end_time: '14:00' };
    case 'holidays':
      return { name: '', date: '', description: '' };
  }
}

function toFormValues(
  resource: SchoolSetupResource,
  record: SchoolSetupRecord,
): Record<string, string> {
  switch (resource) {
    case 'classes':
      if (!('sections_count' in record)) return initialValues(resource);
      return {
        name: record.name,
        numeric_name: record.numeric_name === null ? '' : String(record.numeric_name),
        capacity: String(record.capacity),
      };
    case 'sections':
      if (!('school_class' in record) || !('capacity' in record)) {
        return initialValues(resource);
      }
      return {
        class_id: String(record.class_id),
        name: record.name,
        capacity: String(record.capacity),
      };
    case 'subjects':
      if (!('type' in record)) return initialValues(resource);
      return {
        class_id: String(record.class_id),
        name: record.name,
        code: record.code ?? '',
        type: record.type,
        full_marks: String(record.full_marks),
        pass_marks: String(record.pass_marks),
      };
    case 'shifts':
      if (!('start_time' in record)) return initialValues(resource);
      return {
        name: record.name,
        start_time: record.start_time,
        end_time: record.end_time,
      };
    case 'holidays':
      if (!('date' in record)) return initialValues(resource);
      return {
        name: record.name,
        date: record.date,
        description: record.description ?? '',
      };
  }
}

function validateValues(
  resource: SchoolSetupResource,
  values: Record<string, string>,
): Record<string, string> {
  const errors: Record<string, string> = {};
  if (!values.name?.trim()) errors.name = 'Name is required.';

  if (resource === 'classes' || resource === 'sections') {
    if (resource === 'sections' && !positiveInteger(values.class_id)) {
      errors.class_id = 'Select a class.';
    }
    if (!nonNegativeInteger(values.capacity)) {
      errors.capacity = 'Enter a whole number zero or greater.';
    }
  }

  if (resource === 'classes' && values.numeric_name && !positiveInteger(values.numeric_name)) {
    errors.numeric_name = 'Enter a positive whole number.';
  }

  if (resource === 'subjects') {
    if (!positiveInteger(values.class_id)) errors.class_id = 'Select a class.';
    if (values.code && values.code.length > 20) errors.code = 'Code must be 20 characters or fewer.';
    if (!positiveInteger(values.full_marks)) errors.full_marks = 'Enter a positive whole number.';
    if (!positiveInteger(values.pass_marks)) errors.pass_marks = 'Enter a positive whole number.';
  }

  if (resource === 'shifts') {
    const timePattern = /^([01]\d|2[0-3]):[0-5]\d$/;
    if (!timePattern.test(values.start_time ?? '')) errors.start_time = 'Use a valid HH:MM time.';
    if (!timePattern.test(values.end_time ?? '')) errors.end_time = 'Use a valid HH:MM time.';
    if (
      timePattern.test(values.start_time ?? '')
      && timePattern.test(values.end_time ?? '')
      && values.end_time < values.start_time
    ) {
      errors.end_time = 'End time cannot be earlier than start time.';
    }
  }

  if (resource === 'holidays' && !validDate(values.date ?? '')) {
    errors.date = 'Enter a valid date in YYYY-MM-DD format.';
  }
  if (resource === 'holidays' && (values.description?.length ?? 0) > 300) {
    errors.description = 'Description must be 300 characters or fewer.';
  }

  return errors;
}

function positiveInteger(value: string | undefined): boolean {
  return value !== undefined && /^\d+$/.test(value) && Number(value) > 0;
}

function nonNegativeInteger(value: string | undefined): boolean {
  return value !== undefined && /^\d+$/.test(value);
}

function validDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(date.valueOf()) && date.toISOString().slice(0, 10) === value;
}

function toPayload(
  resource: SchoolSetupResource,
  values: Record<string, string>,
): SchoolSetupWriteData {
  switch (resource) {
    case 'classes':
      return {
        name: values.name.trim(),
        numeric_name: values.numeric_name ? Number(values.numeric_name) : null,
        capacity: Number(values.capacity),
      };
    case 'sections':
      return {
        class_id: Number(values.class_id),
        name: values.name.trim(),
        capacity: Number(values.capacity),
      };
    case 'subjects':
      return {
        class_id: Number(values.class_id),
        name: values.name.trim(),
        code: values.code?.trim() || null,
        type: values.type === 'practical' ? 'practical' : 'theory',
        full_marks: Number(values.full_marks),
        pass_marks: Number(values.pass_marks),
      };
    case 'shifts':
      return {
        name: values.name.trim(),
        start_time: values.start_time,
        end_time: values.end_time,
      };
    case 'holidays':
      return {
        name: values.name.trim(),
        date: values.date,
        description: values.description?.trim() || null,
      };
  }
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
    minHeight: 92,
    paddingTop: spacing.md,
    textAlignVertical: 'top',
  },
  errorText: {
    color: colors.error,
    fontSize: 11,
    lineHeight: 16,
  },
  choiceRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  choice: {
    flex: 1,
    minHeight: 42,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.md,
    backgroundColor: colors.white,
  },
  choiceSelected: {
    borderColor: colors.royalBlue,
    backgroundColor: colors.blueTint,
  },
  choiceText: {
    color: colors.textSecondary,
    fontSize: 12,
    fontWeight: '600',
  },
  choiceTextSelected: {
    color: colors.royalBlue,
  },
  errorBanner: {
    padding: spacing.md,
    borderRadius: radii.md,
    backgroundColor: '#FDEDEC',
  },
  stateCard: {
    minHeight: 180,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.md,
    padding: spacing.xl,
  },
  stateTitle: {
    color: colors.textPrimary,
    fontSize: 16,
    fontWeight: '700',
    textAlign: 'center',
  },
  stateText: {
    color: colors.textSecondary,
    fontSize: 12,
    lineHeight: 18,
    textAlign: 'center',
  },
});
