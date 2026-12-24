import { useEffect, useState } from 'react';
import { router, useLocalSearchParams } from 'expo-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ActivityIndicator,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { ChevronDown } from 'lucide-react-native';
import { AppButton } from '@/design-system/components/AppButton';
import { DatePickerField } from '@/design-system/components/DatePickerField';
import { cardSurface } from '@/design-system/card-style';
import { colors, radii, spacing } from '@/design-system/tokens';
import {
  staffDirectoryApi,
  studentDirectoryApi,
  type SchoolDirectoryRecord,
  type SchoolDirectoryResource,
  type StaffDirectoryWriteData,
  type StudentDirectoryWriteData,
} from '@/core/api/school-directory-api';
import { schoolSetupApi } from '@/core/api/school-setup-api';
import { SchoolDirectoryPageFrame } from '@/features/school-directory/SchoolDirectoryPageFrame';
import { schoolDirectoryErrorMessage, schoolDirectoryValidationErrors } from '@/features/school-directory/school-directory-error';
import { SchoolSetupClassPicker } from '@/features/school-setup/SchoolSetupClassPicker';
import { useAuthStore } from '@/stores/auth-store';

type FormValues = Record<string, string>;
type Option = { label: string; value: string };

const genders = [
  { label: 'Male', value: 'male' },
  { label: 'Female', value: 'female' },
  { label: 'Other', value: 'other' },
] as const;

const studentStatuses = [
  { label: 'Active', value: 'active' },
  { label: 'Alumni', value: 'alumni' },
  { label: 'Transferred', value: 'transferred' },
  { label: 'Inactive', value: 'inactive' },
] as const;

const staffStatuses = [
  { label: 'Active', value: 'active' },
  { label: 'On leave', value: 'on_leave' },
  { label: 'Resigned', value: 'resigned' },
  { label: 'Terminated', value: 'terminated' },
] as const;

const relations = ['Father', 'Mother', 'Guardian', 'Uncle', 'Aunt', 'Sibling']
  .map((value) => ({ label: value, value }));

function isDirectoryResource(value: string | undefined): value is SchoolDirectoryResource {
  return value === 'students' || value === 'staff';
}

export default function SchoolDirectoryFormRoute() {
  const { resource, id } = useLocalSearchParams<{ resource?: string; id?: string }>();

  if (!isDirectoryResource(resource)) {
    return (
      <SchoolDirectoryPageFrame title="School Directory">
        <StateCard title="Form unavailable" message="Return to the directory and select a record type." />
      </SchoolDirectoryPageFrame>
    );
  }

  const recordId = id === undefined ? null : Number(id);
  if (recordId !== null && (!Number.isSafeInteger(recordId) || recordId < 1)) {
    return (
      <SchoolDirectoryPageFrame title="School Directory">
        <StateCard title="Form unavailable" message="The selected record identifier is invalid." />
      </SchoolDirectoryPageFrame>
    );
  }

  return (
    <SchoolDirectoryForm
      key={`${resource}-${recordId ?? 'new'}`}
      resource={resource}
      recordId={recordId}
    />
  );
}

function SchoolDirectoryForm({
  resource,
  recordId,
}: {
  resource: SchoolDirectoryResource;
  recordId: number | null;
}) {
  const role = useAuthStore((state) => state.user?.role);
  const canManage = role === 'school-admin';
  const queryClient = useQueryClient();
  const [values, setValues] = useState<FormValues>(() => initialValues(resource));
  const [classLabel, setClassLabel] = useState<string | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState('');
  const editingRecord = useQuery<SchoolDirectoryRecord>({
    queryKey: ['school-directory', resource, 'detail', recordId],
    queryFn: async (): Promise<SchoolDirectoryRecord> => {
      if (recordId === null) throw new Error('A record ID is required.');
      return resource === 'students'
        ? studentDirectoryApi.get(recordId)
        : staffDirectoryApi.get(recordId);
    },
    enabled: canManage && recordId !== null,
  });
  const classId = positiveInteger(values.class_id);
  const departmentId = positiveInteger(values.department_id);
  const sections = useQuery({
    queryKey: ['school-directory-form', 'sections', classId],
    queryFn: () =>
      schoolSetupApi.list('sections', {
        class_id: classId ?? undefined,
        per_page: 100,
      }),
    enabled: canManage && resource === 'students' && classId !== null,
  });
  const departments = useQuery({
    queryKey: ['school-directory-form', 'departments'],
    queryFn: () => staffDirectoryApi.departments({ per_page: 100 }),
    enabled: canManage && resource === 'staff',
  });
  const designations = useQuery({
    queryKey: ['school-directory-form', 'designations', departmentId],
    queryFn: () =>
      staffDirectoryApi.designations({
        department_id: departmentId ?? undefined,
        per_page: 100,
      }),
    enabled: canManage && resource === 'staff',
  });

  useEffect(() => {
    const record = editingRecord.data;
    if (!record) return;

    if ('school_class' in record) {
      setValues({
        ...initialValues('students'),
        first_name: record.first_name ?? record.full_name.split(' ')[0] ?? '',
        last_name: record.last_name ?? '',
        gender: record.gender ?? 'male',
        date_of_birth: record.date_of_birth ?? '',
        blood_group: record.blood_group ?? '',
        religion: record.religion ?? '',
        nationality: record.nationality ?? '',
        phone: record.phone ?? '',
        email: record.email ?? '',
        address: record.address ?? '',
        category: record.category ?? 'general',
        status: record.status,
        admission_date: record.admission_date ?? '',
        previous_school: record.previous_school ?? '',
        roll_no: record.roll_no ?? '',
        class_id: record.school_class ? String(record.school_class.id) : '',
        section_id: record.section ? String(record.section.id) : '',
        'guardian.name': record.guardian?.name ?? '',
        'guardian.relation': record.guardian?.relation ?? 'Father',
        'guardian.phone': record.guardian?.phone ?? '',
        'guardian.email': record.guardian?.email ?? '',
        'guardian.occupation': record.guardian?.occupation ?? '',
        'guardian.address': record.guardian?.address ?? '',
      });
      setClassLabel(record.school_class?.name ?? null);
      return;
    }

    setValues({
      ...initialValues('staff'),
      first_name: record.first_name ?? record.full_name.split(' ')[0] ?? '',
      last_name: record.last_name ?? '',
      gender: record.gender ?? 'male',
      date_of_birth: record.date_of_birth ?? '',
      blood_group: record.blood_group ?? '',
      religion: record.religion ?? '',
      nationality: record.nationality ?? '',
      phone: record.phone ?? '',
      email: record.email ?? '',
      address: record.address ?? '',
      department_id: record.department ? String(record.department.id) : '',
      designation_id: record.designation ? String(record.designation.id) : '',
      joining_date: record.joining_date ?? '',
      status: record.status,
      notes: record.notes ?? '',
      salary_type: record.salary_type ?? '',
      salary: record.salary ?? '',
    });
  }, [editingRecord.data]);

  const save = useMutation({
    mutationFn: async (): Promise<SchoolDirectoryRecord> => {
      if (resource === 'students') {
        const payload = studentPayload(values);
        if (!payload) throw new Error('Complete the required Student fields before saving.');
        return recordId === null
          ? studentDirectoryApi.create(payload)
          : studentDirectoryApi.update(recordId, payload);
      }

      const payload = staffPayload(values);
      if (!payload) throw new Error('Complete the required Staff fields before saving.');
      return recordId === null
        ? staffDirectoryApi.create(payload)
        : staffDirectoryApi.update(recordId, payload);
    },
    onSuccess: async (record) => {
      await queryClient.invalidateQueries({
        queryKey: ['school-directory', resource],
      });
      router.replace({
        pathname: '/school-directory/[resource]/[id]',
        params: { resource, id: String(record.id) },
      });
    },
    onError: (error) => {
      setErrors(schoolDirectoryValidationErrors(error));
      setFormError(
        schoolDirectoryErrorMessage(error, 'The record could not be saved. Check the fields and try again.'),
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
    save.mutate();
  };

  const title = `${recordId === null ? 'Add' : 'Edit'} ${resource === 'students' ? 'Student' : 'Staff'}`;

  if (!canManage) {
    return (
      <SchoolDirectoryPageFrame title={title}>
        <StateCard
          title="Read-only access"
          message="Only School Admin accounts can add or edit these records."
          actionLabel="Go back"
          onAction={() => router.back()}
        />
      </SchoolDirectoryPageFrame>
    );
  }

  if (recordId !== null && editingRecord.isPending) {
    return (
      <SchoolDirectoryPageFrame title={title}>
        <StateCard loading title="Loading record" message="Connecting securely to your school." />
      </SchoolDirectoryPageFrame>
    );
  }

  if (recordId !== null && editingRecord.isError) {
    return (
      <SchoolDirectoryPageFrame title={title}>
        <StateCard
          title="Could not load record"
          message={schoolDirectoryErrorMessage(editingRecord.error, 'Please try again.')}
          actionLabel="Retry"
          onAction={() => void editingRecord.refetch()}
        />
      </SchoolDirectoryPageFrame>
    );
  }

  return (
    <SchoolDirectoryPageFrame title={title}>
      <Text style={styles.formIntro}>
        {recordId === null
          ? `Enter the ${resource === 'students' ? 'student' : 'staff member'} information below.`
          : 'Update the record fields and save your changes.'}
      </Text>

      {resource === 'students' ? (
        <StudentFields
          values={values}
          errors={errors}
          classLabel={classLabel}
          sections={sections.data?.data.map((section) => ({
            label: section.name,
            value: String(section.id),
          })) ?? []}
          sectionsLoading={sections.isLoading}
          sectionsError={sections.isError}
          retrySections={() => void sections.refetch()}
          onClassChange={(id, label) => {
            updateField('class_id', id === null ? '' : String(id));
            updateField('section_id', '');
            setClassLabel(label);
          }}
          onChange={updateField}
        />
      ) : (
        <StaffFields
          values={values}
          errors={errors}
          departments={departments.data?.data.map((department) => ({
            label: department.name,
            value: String(department.id),
          })) ?? []}
          designations={designations.data?.data.map((designation) => ({
            label: designation.name,
            value: String(designation.id),
          })) ?? []}
          departmentsLoading={departments.isLoading}
          designationsLoading={designations.isLoading}
          departmentError={departments.isError}
          designationError={designations.isError}
          retryDepartments={() => void departments.refetch()}
          retryDesignations={() => void designations.refetch()}
          onChange={updateField}
        />
      )}

      {formError ? <Text style={styles.formError}>{formError}</Text> : null}
      {save.isPending ? (
        <View style={styles.saving}>
          <ActivityIndicator color={colors.royalBlue} />
          <Text style={styles.savingText}>Saving securely…</Text>
        </View>
      ) : null}
      <View style={styles.actions}>
        <AppButton
          label="Cancel"
          onPress={() => router.back()}
          style={styles.actionButton}
          variant="secondary"
          disabled={save.isPending}
        />
        <AppButton
          label={save.isPending ? 'Saving…' : 'Save'}
          onPress={submit}
          style={styles.actionButton}
          disabled={save.isPending}
        />
      </View>
    </SchoolDirectoryPageFrame>
  );
}

function StudentFields({
  values,
  errors,
  classLabel,
  sections,
  sectionsLoading,
  sectionsError,
  retrySections,
  onClassChange,
  onChange,
}: {
  values: FormValues;
  errors: Record<string, string>;
  classLabel: string | null;
  sections: Option[];
  sectionsLoading: boolean;
  sectionsError: boolean;
  retrySections: () => void;
  onClassChange: (id: number | null, label: string | null) => void;
  onChange: (field: string, value: string) => void;
}) {
  return (
    <>
      <FormSection title="Personal information">
        <TextField label="First name" field="first_name" required values={values} errors={errors} onChange={onChange} />
        <TextField label="Last name" field="last_name" values={values} errors={errors} onChange={onChange} />
        <OptionPicker label="Gender" value={values.gender} options={[...genders]} onChange={(value) => onChange('gender', value)} error={errors.gender} />
        <DatePickerField
          label="Date of birth"
          value={values.date_of_birth ?? ''}
          onChange={(value) => onChange('date_of_birth', value)}
          error={errors.date_of_birth}
          allowClear
        />
        <TextField label="Blood group" field="blood_group" values={values} errors={errors} onChange={onChange} />
        <TextField label="Religion" field="religion" values={values} errors={errors} onChange={onChange} />
        <TextField label="Nationality" field="nationality" values={values} errors={errors} onChange={onChange} />
        <TextField label="Phone" field="phone" keyboardType="phone-pad" values={values} errors={errors} onChange={onChange} />
        <TextField label="Email" field="email" keyboardType="email-address" values={values} errors={errors} onChange={onChange} />
        <OptionPicker
          label="Category"
          value={values.category}
          options={[
            { label: 'General', value: 'general' },
            { label: 'Disabled', value: 'disabled' },
            { label: 'Quota', value: 'quota' },
          ]}
          onChange={(value) => onChange('category', value)}
          error={errors.category}
        />
        <OptionPicker label="Status" value={values.status} options={[...studentStatuses]} onChange={(value) => onChange('status', value)} error={errors.status} />
        <TextField label="Address" field="address" multiline values={values} errors={errors} onChange={onChange} />
      </FormSection>

      <FormSection title="Class assignment">
        <SchoolSetupClassPicker
          label="Class"
          value={positiveInteger(values.class_id)}
          selectedLabel={classLabel}
          onChange={onClassChange}
          error={errors.class_id}
        />
        <OptionPicker
          label="Section"
          value={values.section_id}
          options={sections}
          placeholder={values.class_id ? 'Select section' : 'Select a class first'}
          allowClear
          loading={sectionsLoading}
          disabled={!values.class_id}
          onChange={(value) => onChange('section_id', value)}
          error={errors.section_id}
        />
        {sectionsError ? (
          <InlineRetry message="Could not load sections." onRetry={retrySections} />
        ) : null}
        <TextField label="Roll number" field="roll_no" values={values} errors={errors} onChange={onChange} />
        <DatePickerField
          label="Admission date"
          value={values.admission_date ?? ''}
          onChange={(value) => onChange('admission_date', value)}
          error={errors.admission_date}
          allowClear
        />
        <TextField label="Previous school" field="previous_school" values={values} errors={errors} onChange={onChange} />
      </FormSection>

      <FormSection title="Guardian information">
        <TextField label="Guardian name" field="guardian.name" required values={values} errors={errors} onChange={onChange} />
        <OptionPicker
          label="Relation"
          value={values['guardian.relation']}
          options={relations}
          onChange={(value) => onChange('guardian.relation', value)}
          error={errors['guardian.relation']}
        />
        <TextField label="Phone" field="guardian.phone" keyboardType="phone-pad" values={values} errors={errors} onChange={onChange} />
        <TextField label="Email" field="guardian.email" keyboardType="email-address" values={values} errors={errors} onChange={onChange} />
        <TextField label="Occupation" field="guardian.occupation" values={values} errors={errors} onChange={onChange} />
        <TextField label="Address" field="guardian.address" multiline values={values} errors={errors} onChange={onChange} />
      </FormSection>
    </>
  );
}

function StaffFields({
  values,
  errors,
  departments,
  designations,
  departmentsLoading,
  designationsLoading,
  departmentError,
  designationError,
  retryDepartments,
  retryDesignations,
  onChange,
}: {
  values: FormValues;
  errors: Record<string, string>;
  departments: Option[];
  designations: Option[];
  departmentsLoading: boolean;
  designationsLoading: boolean;
  departmentError: boolean;
  designationError: boolean;
  retryDepartments: () => void;
  retryDesignations: () => void;
  onChange: (field: string, value: string) => void;
}) {
  return (
    <>
      <FormSection title="Personal information">
        <TextField label="First name" field="first_name" required values={values} errors={errors} onChange={onChange} />
        <TextField label="Last name" field="last_name" values={values} errors={errors} onChange={onChange} />
        <OptionPicker label="Gender" value={values.gender} options={[...genders]} onChange={(value) => onChange('gender', value)} error={errors.gender} />
        <DatePickerField
          label="Date of birth"
          value={values.date_of_birth ?? ''}
          onChange={(value) => onChange('date_of_birth', value)}
          error={errors.date_of_birth}
          allowClear
        />
        <TextField label="Blood group" field="blood_group" values={values} errors={errors} onChange={onChange} />
        <TextField label="Religion" field="religion" values={values} errors={errors} onChange={onChange} />
        <TextField label="Nationality" field="nationality" values={values} errors={errors} onChange={onChange} />
        <TextField label="Phone" field="phone" keyboardType="phone-pad" values={values} errors={errors} onChange={onChange} />
        <TextField label="Email" field="email" keyboardType="email-address" values={values} errors={errors} onChange={onChange} />
        <TextField label="Address" field="address" multiline values={values} errors={errors} onChange={onChange} />
      </FormSection>

      <FormSection title="Employment details">
        <OptionPicker
          label="Department"
          value={values.department_id}
          options={departments}
          placeholder="Select department"
          allowClear
          loading={departmentsLoading}
          onChange={(value) => {
            onChange('department_id', value);
            onChange('designation_id', '');
          }}
          error={errors.department_id}
        />
        {departmentError ? (
          <InlineRetry message="Could not load departments." onRetry={retryDepartments} />
        ) : null}
        <OptionPicker
          label="Designation"
          value={values.designation_id}
          options={designations}
          placeholder="Select designation"
          allowClear
          loading={designationsLoading}
          onChange={(value) => onChange('designation_id', value)}
          error={errors.designation_id}
        />
        {designationError ? (
          <InlineRetry message="Could not load designations." onRetry={retryDesignations} />
        ) : null}
        <DatePickerField
          label="Joining date"
          value={values.joining_date ?? ''}
          onChange={(value) => onChange('joining_date', value)}
          error={errors.joining_date}
          allowClear
        />
        <OptionPicker label="Status" value={values.status} options={[...staffStatuses]} onChange={(value) => onChange('status', value)} error={errors.status} />
        <OptionPicker
          label="Salary type"
          value={values.salary_type}
          options={[
            { label: 'Fixed', value: 'fixed' },
            { label: 'Hourly', value: 'hourly' },
          ]}
          onChange={(value) => onChange('salary_type', value)}
          error={errors.salary_type}
        />
        <TextField label="Salary" field="salary" keyboardType="decimal-pad" values={values} errors={errors} onChange={onChange} />
        <TextField label="Internal notes" field="notes" multiline values={values} errors={errors} onChange={onChange} />
      </FormSection>
    </>
  );
}

function FormSection({ title, children }: React.PropsWithChildren<{ title: string }>) {
  return (
    <View style={[cardSurface, styles.formSection]}>
      <Text style={styles.sectionTitle}>{title}</Text>
      <View style={styles.fields}>{children}</View>
    </View>
  );
}

function TextField({
  label,
  field,
  required = false,
  multiline = false,
  keyboardType,
  values,
  errors,
  onChange,
}: {
  label: string;
  field: string;
  required?: boolean;
  multiline?: boolean;
  keyboardType?: 'default' | 'email-address' | 'phone-pad' | 'decimal-pad';
  values: FormValues;
  errors: Record<string, string>;
  onChange: (field: string, value: string) => void;
}) {
  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}{required ? ' *' : ''}</Text>
      <TextInput
        accessibilityLabel={label}
        autoCapitalize={keyboardType === 'email-address' ? 'none' : 'sentences'}
        keyboardType={keyboardType ?? 'default'}
        multiline={multiline}
        onChangeText={(value) => onChange(field, value)}
        placeholder={label}
        placeholderTextColor={colors.placeholder}
        style={[styles.input, multiline ? styles.multilineInput : null]}
        value={values[field] ?? ''}
      />
      {errors[field] ? <Text style={styles.fieldError}>{errors[field]}</Text> : null}
    </View>
  );
}

function OptionPicker({
  label,
  value,
  options,
  placeholder = 'Select',
  allowClear = false,
  disabled = false,
  loading = false,
  error,
  onChange,
}: {
  label: string;
  value: string;
  options: readonly Option[];
  placeholder?: string;
  allowClear?: boolean;
  disabled?: boolean;
  loading?: boolean;
  error?: string;
  onChange: (value: string) => void;
}) {
  const [visible, setVisible] = useState(false);
  const selectedLabel = options.find((option) => option.value === value)?.label;
  const choices = allowClear ? [{ label: 'Not assigned', value: '' }, ...options] : options;

  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ disabled: disabled || loading, expanded: visible }}
        disabled={disabled || loading}
        onPress={() => setVisible(true)}
        style={[styles.optionButton, error ? styles.inputError : null, disabled ? styles.disabled : null]}
      >
        <Text style={selectedLabel ? styles.optionText : styles.placeholder}>
          {selectedLabel ?? (loading ? 'Loading options…' : placeholder)}
        </Text>
        <ChevronDown color={colors.textSecondary} size={18} />
      </Pressable>
      {error ? <Text style={styles.fieldError}>{error}</Text> : null}
      <Modal
        animationType="slide"
        onRequestClose={() => setVisible(false)}
        transparent
        visible={visible}
      >
        <View style={styles.modalOverlay}>
          <Pressable
            accessibilityLabel={`Close ${label} options`}
            accessibilityRole="button"
            onPress={() => setVisible(false)}
            style={StyleSheet.absoluteFill}
          />
          <View style={styles.optionSheet}>
            <View style={styles.sheetHeading}>
              <Text style={styles.sheetTitle}>{label}</Text>
              <Pressable accessibilityRole="button" onPress={() => setVisible(false)}>
                <Text style={styles.closeText}>Close</Text>
              </Pressable>
            </View>
            <ScrollView contentContainerStyle={styles.optionList}>
              {choices.map((option) => (
                <Pressable
                  key={`${option.value}-${option.label}`}
                  accessibilityRole="button"
                  onPress={() => {
                    onChange(option.value);
                    setVisible(false);
                  }}
                  style={styles.optionRow}
                >
                  <Text style={styles.optionText}>{option.label}</Text>
                </Pressable>
              ))}
              {choices.length === 0 ? (
                <Text style={styles.emptyOptions}>No options available.</Text>
              ) : null}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </View>
  );
}

function InlineRetry({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <View style={styles.inlineRetry}>
      <Text style={styles.fieldError}>{message}</Text>
      <Pressable accessibilityRole="button" onPress={onRetry}>
        <Text style={styles.retryText}>Try again</Text>
      </Pressable>
    </View>
  );
}

function StateCard({
  title,
  message,
  loading = false,
  actionLabel,
  onAction,
}: {
  title: string;
  message: string;
  loading?: boolean;
  actionLabel?: string;
  onAction?: () => void;
}) {
  return (
    <View style={[cardSurface, styles.stateCard]}>
      {loading ? <ActivityIndicator color={colors.royalBlue} /> : null}
      <Text style={styles.stateTitle}>{title}</Text>
      <Text style={styles.stateText}>{message}</Text>
      {actionLabel && onAction ? (
        <AppButton label={actionLabel} onPress={onAction} variant="secondary" />
      ) : null}
    </View>
  );
}

function initialValues(resource: SchoolDirectoryResource): FormValues {
  if (resource === 'students') {
    return {
      first_name: '',
      last_name: '',
      gender: 'male',
      date_of_birth: '',
      blood_group: '',
      religion: '',
      nationality: 'Bangladeshi',
      phone: '',
      email: '',
      address: '',
      category: 'general',
      status: 'active',
      admission_date: '',
      previous_school: '',
      roll_no: '',
      class_id: '',
      section_id: '',
      'guardian.name': '',
      'guardian.relation': 'Father',
      'guardian.phone': '',
      'guardian.email': '',
      'guardian.occupation': '',
      'guardian.address': '',
    };
  }

  return {
    first_name: '',
    last_name: '',
    gender: 'male',
    date_of_birth: '',
    blood_group: '',
    religion: '',
    nationality: 'Bangladeshi',
    phone: '',
    email: '',
    address: '',
    department_id: '',
    designation_id: '',
    joining_date: '',
    salary_type: 'fixed',
    salary: '',
    status: 'active',
    notes: '',
  };
}

function validateValues(resource: SchoolDirectoryResource, values: FormValues): Record<string, string> {
  const errors: Record<string, string> = {};
  if (!values.first_name.trim()) errors.first_name = 'First name is required.';
  if (!isGender(values.gender)) errors.gender = 'Select a valid gender.';
  if (resource === 'students') {
    if (!isStudentStatus(values.status)) errors.status = 'Select a valid status.';
    if (!isStudentCategory(values.category)) errors.category = 'Select a category.';
    if (!positiveInteger(values.class_id)) errors.class_id = 'Select a class.';
    if (!values['guardian.name']?.trim()) errors['guardian.name'] = 'Guardian name is required.';
    if (!values['guardian.relation']?.trim()) errors['guardian.relation'] = 'Select a relation.';
  } else {
    if (!isStaffStatus(values.status)) errors.status = 'Select a valid status.';
    if (!isSalaryType(values.salary_type)) errors.salary_type = 'Select a salary type.';
    if (values.salary.trim() && (!Number.isFinite(Number(values.salary)) || Number(values.salary) < 0)) {
      errors.salary = 'Enter a valid non-negative salary.';
    }
  }
  return errors;
}

function studentPayload(values: FormValues): StudentDirectoryWriteData | null {
  const gender = parseGender(values.gender);
  const category = parseStudentCategory(values.category);
  const status = parseStudentStatus(values.status);
  const classId = positiveInteger(values.class_id);
  const guardianName = values['guardian.name']?.trim();
  const guardianRelation = values['guardian.relation']?.trim();
  if (!gender || !category || !status || !classId || !guardianName || !guardianRelation) return null;

  return {
    first_name: values.first_name.trim(),
    last_name: nullable(values.last_name),
    gender,
    date_of_birth: nullable(values.date_of_birth),
    blood_group: nullable(values.blood_group),
    religion: nullable(values.religion),
    nationality: nullable(values.nationality),
    phone: nullable(values.phone),
    email: nullable(values.email),
    address: nullable(values.address),
    category,
    status,
    admission_date: nullable(values.admission_date),
    previous_school: nullable(values.previous_school),
    roll_no: nullable(values.roll_no),
    class_id: classId,
    section_id: positiveInteger(values.section_id),
    guardian: {
      name: guardianName,
      relation: guardianRelation,
      phone: nullable(values['guardian.phone']),
      email: nullable(values['guardian.email']),
      occupation: nullable(values['guardian.occupation']),
      address: nullable(values['guardian.address']),
    },
  };
}

function staffPayload(values: FormValues): StaffDirectoryWriteData | null {
  const gender = parseGender(values.gender);
  const status = parseStaffStatus(values.status);
  const salaryType = parseSalaryType(values.salary_type);
  if (!gender || !status || !salaryType) return null;
  const salary = values.salary.trim() ? Number(values.salary) : null;
  if (salary !== null && (!Number.isFinite(salary) || salary < 0)) return null;

  return {
    first_name: values.first_name.trim(),
    last_name: nullable(values.last_name),
    gender,
    date_of_birth: nullable(values.date_of_birth),
    blood_group: nullable(values.blood_group),
    religion: nullable(values.religion),
    nationality: nullable(values.nationality),
    phone: nullable(values.phone),
    email: nullable(values.email),
    address: nullable(values.address),
    department_id: positiveInteger(values.department_id),
    designation_id: positiveInteger(values.designation_id),
    joining_date: nullable(values.joining_date),
    status,
    notes: nullable(values.notes),
    salary_type: salaryType,
    salary,
  };
}

function positiveInteger(value: string): number | null {
  const parsed = Number(value);
  return Number.isSafeInteger(parsed) && parsed > 0 ? parsed : null;
}

function nullable(value: string | undefined): string | null {
  const normalized = value?.trim() ?? '';
  return normalized === '' ? null : normalized;
}

function isGender(value: string): value is StudentDirectoryWriteData['gender'] {
  return value === 'male' || value === 'female' || value === 'other';
}

function parseGender(value: string): StudentDirectoryWriteData['gender'] | null {
  return isGender(value) ? value : null;
}

function isStudentStatus(value: string): boolean {
  return isStudentStatuses(value);
}

function isStudentStatuses(value: string): value is StudentDirectoryWriteData['status'] {
  return value === 'active' || value === 'alumni' || value === 'transferred' || value === 'inactive';
}

function parseStudentStatus(value: string): StudentDirectoryWriteData['status'] | null {
  return isStudentStatuses(value) ? value : null;
}

function isStudentCategory(value: string): value is StudentDirectoryWriteData['category'] {
  return value === 'general' || value === 'disabled' || value === 'quota';
}

function parseStudentCategory(value: string): StudentDirectoryWriteData['category'] | null {
  return isStudentCategory(value) ? value : null;
}

function isStaffStatus(value: string): value is StaffDirectoryWriteData['status'] {
  return value === 'active' || value === 'resigned' || value === 'terminated' || value === 'on_leave';
}

function parseStaffStatus(value: string): StaffDirectoryWriteData['status'] | null {
  return isStaffStatus(value) ? value : null;
}

function isSalaryType(value: string): value is 'fixed' | 'hourly' {
  return value === 'fixed' || value === 'hourly';
}

function parseSalaryType(value: string): 'fixed' | 'hourly' | null {
  return isSalaryType(value) ? value : null;
}

const styles = StyleSheet.create({
  formIntro: {
    color: colors.textSecondary,
    fontSize: 13,
    lineHeight: 19,
  },
  formSection: {
    gap: spacing.md,
    padding: spacing.md,
  },
  sectionTitle: {
    color: colors.textPrimary,
    fontSize: 16,
    fontWeight: '700',
  },
  fields: {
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
    minHeight: 46,
    paddingHorizontal: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.md,
    backgroundColor: colors.white,
    color: colors.textPrimary,
    fontSize: 14,
  },
  multilineInput: {
    minHeight: 84,
    paddingTop: spacing.md,
    textAlignVertical: 'top',
  },
  inputError: {
    borderColor: colors.error,
  },
  fieldError: {
    color: colors.error,
    fontSize: 11,
  },
  optionButton: {
    minHeight: 46,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.md,
    backgroundColor: colors.white,
  },
  optionText: {
    color: colors.textPrimary,
    fontSize: 14,
  },
  placeholder: {
    color: colors.placeholder,
    fontSize: 14,
  },
  disabled: {
    opacity: 0.55,
  },
  modalOverlay: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(9,24,44,0.45)',
  },
  optionSheet: {
    maxHeight: '82%',
    gap: spacing.md,
    padding: spacing.lg,
    paddingBottom: spacing.xl,
    borderTopLeftRadius: radii.lg,
    borderTopRightRadius: radii.lg,
    backgroundColor: colors.background,
  },
  sheetHeading: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sheetTitle: {
    color: colors.textPrimary,
    fontSize: 18,
    fontWeight: '700',
  },
  closeText: {
    color: colors.royalBlue,
    fontWeight: '700',
  },
  optionList: {
    gap: spacing.xs,
  },
  optionRow: {
    minHeight: 46,
    justifyContent: 'center',
    paddingHorizontal: spacing.md,
    borderRadius: radii.md,
    backgroundColor: colors.white,
  },
  emptyOptions: {
    padding: spacing.md,
    color: colors.textSecondary,
    textAlign: 'center',
  },
  inlineRetry: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  retryText: {
    color: colors.royalBlue,
    fontSize: 12,
    fontWeight: '700',
  },
  formError: {
    color: colors.error,
    fontSize: 13,
    textAlign: 'center',
  },
  saving: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
  },
  savingText: {
    color: colors.textSecondary,
    fontSize: 12,
  },
  actions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: spacing.sm,
  },
  actionButton: {
    flex: 1,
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
});
