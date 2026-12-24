import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardTypeOptions,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ChevronDown } from 'lucide-react-native';
import {
  hrOrganizationApi,
  type HrOrganizationResource,
} from '@/core/api/hr-organization-api';
import { AppButton } from '@/design-system/components/AppButton';
import { cardSurface } from '@/design-system/card-style';
import { colors, radii, spacing } from '@/design-system/tokens';
import { SchoolDirectoryPageFrame } from '@/features/school-directory/SchoolDirectoryPageFrame';
import {
  schoolSetupErrorMessage,
  schoolSetupValidationErrors,
} from '@/features/school-setup/school-setup-error';

function isResource(value: string | undefined): value is HrOrganizationResource {
  return value === 'departments' || value === 'designations';
}

export default function HrOrganizationFormRoute() {
  const { resource: resourceParam, id: idParam } = useLocalSearchParams<{
    resource?: string;
    id?: string;
  }>();
  const parsedId = idParam === undefined ? null : Number(idParam);

  if (
    !isResource(resourceParam)
    || (parsedId !== null && (!Number.isSafeInteger(parsedId) || parsedId < 1))
  ) {
    return (
      <SchoolDirectoryPageFrame title="HR Setup">
        <StateCard title="Form unavailable" message="Return to the HR Setup list and try again." />
      </SchoolDirectoryPageFrame>
    );
  }

  return <HrOrganizationForm resource={resourceParam} recordId={parsedId} />;
}

function HrOrganizationForm({
  resource,
  recordId,
}: {
  resource: HrOrganizationResource;
  recordId: number | null;
}) {
  const title = resource === 'departments' ? 'Department' : 'Designation';
  const queryClient = useQueryClient();
  const [values, setValues] = useState({ name: '', code: '', department_id: '', description: '' });
  const [departmentLabel, setDepartmentLabel] = useState<string | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState('');
  const createPermissions = useQuery({
    queryKey: ['hr-organization', resource, 'create-capabilities'],
    queryFn: async () => (await hrOrganizationApi.list(resource, { page: 1, per_page: 1 })).capabilities,
    enabled: recordId === null,
  });
  const editingRecord = useQuery({
    queryKey: ['hr-organization', resource, recordId],
    queryFn: () => {
      if (recordId === null) throw new Error('A record ID is required.');
      return hrOrganizationApi.get(resource, recordId);
    },
    enabled: recordId !== null,
  });

  useEffect(() => {
    if (!editingRecord.data) return;
    setValues({
      name: editingRecord.data.name,
      code: 'code' in editingRecord.data ? editingRecord.data.code ?? '' : '',
      department_id: 'department_id' in editingRecord.data && editingRecord.data.department_id
        ? String(editingRecord.data.department_id)
        : '',
      description: editingRecord.data.description ?? '',
    });
    if ('department' in editingRecord.data) {
      setDepartmentLabel(editingRecord.data.department?.name ?? null);
    }
  }, [editingRecord.data]);

  const save = useMutation({
    mutationFn: async () => {
      if (resource === 'departments') {
        const payload = {
          name: values.name.trim(),
          code: values.code.trim() || null,
          description: values.description.trim() || null,
        };
        return recordId === null
          ? hrOrganizationApi.create('departments', payload)
          : hrOrganizationApi.update('departments', recordId, payload);
      }

      const payload = {
        name: values.name.trim(),
        department_id: values.department_id ? Number(values.department_id) : null,
        description: values.description.trim() || null,
      };
      return recordId === null
        ? hrOrganizationApi.create('designations', payload)
        : hrOrganizationApi.update('designations', recordId, payload);
    },
    onSuccess: async (record) => {
      await queryClient.invalidateQueries({ queryKey: ['hr-organization', resource] });
      router.replace({
        pathname: '/hr-setup/[resource]/[id]',
        params: { resource, id: String(record.id) },
      });
    },
    onError: (error) => {
      setErrors(schoolSetupValidationErrors(error));
      setFormError(schoolSetupErrorMessage(error, 'The record could not be saved. Check the fields and try again.'));
    },
  });

  const updateField = (field: keyof typeof values, value: string) => {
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
    if (!values.name.trim()) nextErrors.name = `${title} name is required.`;
    if (values.name.length > 100) nextErrors.name = 'Name must be 100 characters or fewer.';
    if (resource === 'departments' && values.code.length > 20) {
      nextErrors.code = 'Code must be 20 characters or fewer.';
    }
    if (values.description.length > 500) {
      nextErrors.description = 'Description must be 500 characters or fewer.';
    }
    setErrors(nextErrors);
    setFormError('');
    if (Object.keys(nextErrors).length) return;
    save.mutate();
  };

  const canSubmit = recordId === null
    ? createPermissions.data?.can_create
    : editingRecord.data?.capabilities?.can_edit;
  const accessLoading = recordId === null ? createPermissions.isPending : editingRecord.isPending;
  const accessError = recordId === null ? createPermissions.error : editingRecord.error;

  if (accessLoading) {
    return (
      <SchoolDirectoryPageFrame title={`${recordId === null ? 'Add' : 'Edit'} ${title}`}>
        <StateCard loading title="Checking access" message="Loading the HR setup form." />
      </SchoolDirectoryPageFrame>
    );
  }

  if (accessError) {
    return (
      <SchoolDirectoryPageFrame title={`${recordId === null ? 'Add' : 'Edit'} ${title}`}>
        <StateCard
          title="Could not load form"
          message={schoolSetupErrorMessage(accessError, 'Please try again.')}
          actionLabel="Go back"
          onAction={() => router.back()}
        />
      </SchoolDirectoryPageFrame>
    );
  }

  if (!canSubmit) {
    return (
      <SchoolDirectoryPageFrame title={`${recordId === null ? 'Add' : 'Edit'} ${title}`}>
        <StateCard
          title="Read-only access"
          message={`Your account does not have permission to ${recordId === null ? 'create' : 'edit'} ${title.toLowerCase()} records.`}
          actionLabel="Go back"
          onAction={() => router.back()}
        />
      </SchoolDirectoryPageFrame>
    );
  }

  return (
    <SchoolDirectoryPageFrame title={`${recordId === null ? 'Add' : 'Edit'} ${title}`}>
      <View style={[cardSurface, styles.formCard]}>
        <Text style={styles.formIntro}>
          {recordId === null ? `Add a ${title.toLowerCase()} to your school.` : `Update this ${title.toLowerCase()} record.`}
        </Text>
        <FormField
          error={errors.name}
          label={`${title} name`}
          onChangeText={(value) => updateField('name', value)}
          value={values.name}
        />
        {resource === 'departments' ? (
          <FormField
            error={errors.code}
            label="Department code (optional)"
            onChangeText={(value) => updateField('code', value)}
            value={values.code}
          />
        ) : (
          <DepartmentPicker
            error={errors.department_id}
            onChange={(id, name) => {
              updateField('department_id', id === null ? '' : String(id));
              setDepartmentLabel(name);
            }}
            selectedLabel={departmentLabel}
            value={values.department_id ? Number(values.department_id) : null}
          />
        )}
        <FormField
          error={errors.description}
          label="Description (optional)"
          multiline
          onChangeText={(value) => updateField('description', value)}
          value={values.description}
        />
        {formError ? (
          <View style={styles.errorBanner}>
            <Text style={styles.errorText}>{formError}</Text>
          </View>
        ) : null}
        <AppButton
          label={recordId === null ? `Create ${title}` : 'Save changes'}
          loading={save.isPending}
          onPress={submit}
        />
      </View>
    </SchoolDirectoryPageFrame>
  );
}

function DepartmentPicker({
  value,
  selectedLabel,
  error,
  onChange,
}: {
  value: number | null;
  selectedLabel: string | null;
  error?: string;
  onChange: (id: number | null, name: string | null) => void;
}) {
  const [visible, setVisible] = useState(false);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const departments = useQuery({
    queryKey: ['hr-organization', 'departments', 'picker', search, page],
    queryFn: () => hrOrganizationApi.list('departments', {
      search: search || undefined,
      page,
      per_page: 100,
    }),
    enabled: visible,
  });

  return (
    <>
      <View style={styles.field}>
        <Text style={styles.label}>Department (optional)</Text>
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ expanded: visible }}
          onPress={() => setVisible(true)}
          style={[styles.selector, error ? styles.inputError : null]}
        >
          <Text style={value ? styles.selectedText : styles.placeholder}>
            {value ? selectedLabel ?? `Department ${value}` : 'Select a department'}
          </Text>
          <ChevronDown color={colors.textSecondary} size={18} />
        </Pressable>
        {error ? <Text style={styles.errorText}>{error}</Text> : null}
      </View>
      <Modal animationType="slide" onRequestClose={() => setVisible(false)} transparent visible={visible}>
        <View style={styles.modalOverlay}>
          <Pressable
            accessibilityLabel="Close department options"
            accessibilityRole="button"
            onPress={() => setVisible(false)}
            style={StyleSheet.absoluteFill}
          />
          <View style={styles.sheet}>
            <View style={styles.sheetHeading}>
              <Text style={styles.sheetTitle}>Select a department</Text>
              <Pressable accessibilityRole="button" onPress={() => setVisible(false)}>
                <Text style={styles.closeText}>Close</Text>
              </Pressable>
            </View>
            <TextInput
              accessibilityLabel="Search departments"
              onChangeText={(value) => {
                setSearch(value);
                setPage(1);
              }}
              placeholder="Search departments"
              placeholderTextColor={colors.placeholder}
              style={styles.searchInput}
              value={search}
            />
            {value !== null ? (
              <Pressable
                accessibilityRole="button"
                onPress={() => {
                  onChange(null, null);
                  setVisible(false);
                }}
                style={styles.clearButton}
              >
                <Text style={styles.clearText}>No department</Text>
              </Pressable>
            ) : null}
            {departments.isPending ? (
              <View style={styles.pickerState}>
                <ActivityIndicator color={colors.royalBlue} />
                <Text style={styles.pickerStateText}>Loading departments…</Text>
              </View>
            ) : departments.isError ? (
              <View style={styles.pickerState}>
                <Text style={styles.pickerError}>
                  {schoolSetupErrorMessage(departments.error, 'Could not load departments.')}
                </Text>
                <AppButton label="Try again" onPress={() => void departments.refetch()} variant="secondary" />
              </View>
            ) : departments.data?.data.length ? (
              <ScrollView contentContainerStyle={styles.departmentList} keyboardShouldPersistTaps="handled">
                {departments.data.data.map((department) => (
                  <Pressable
                    key={department.id}
                    accessibilityRole="button"
                    onPress={() => {
                      onChange(department.id, department.name);
                      setVisible(false);
                    }}
                    style={styles.departmentOption}
                  >
                    <Text style={styles.departmentName}>{department.name}</Text>
                    <Text style={styles.departmentMeta}>
                      {department.code || `${department.staff_count} staff`}
                    </Text>
                  </Pressable>
                ))}
              </ScrollView>
            ) : (
              <View style={styles.pickerState}>
                <Text style={styles.pickerStateText}>No departments found.</Text>
              </View>
            )}
            {departments.data && departments.data.meta.last_page > 1 ? (
              <View style={styles.pickerPagination}>
                <Pressable
                  accessibilityRole="button"
                  disabled={departments.data.meta.current_page <= 1}
                  onPress={() => setPage((current) => Math.max(1, current - 1))}
                  style={styles.pageButton}
                >
                  <Text style={styles.clearText}>Previous</Text>
                </Pressable>
                <Text style={styles.pickerStateText}>
                  {departments.data.meta.current_page} / {departments.data.meta.last_page}
                </Text>
                <Pressable
                  accessibilityRole="button"
                  disabled={departments.data.meta.current_page >= departments.data.meta.last_page}
                  onPress={() => setPage((current) => current + 1)}
                  style={styles.pageButton}
                >
                  <Text style={styles.clearText}>Next</Text>
                </Pressable>
              </View>
            ) : null}
          </View>
        </View>
      </Modal>
    </>
  );
}

function FormField({
  label,
  value,
  onChangeText,
  error,
  keyboardType,
  multiline = false,
}: {
  label: string;
  value: string;
  onChangeText: (value: string) => void;
  error?: string;
  keyboardType?: KeyboardTypeOptions;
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
        placeholderTextColor={colors.placeholder}
        style={[styles.input, multiline ? styles.multiline : null, error ? styles.inputError : null]}
        value={value}
      />
      {error ? <Text style={styles.errorText}>{error}</Text> : null}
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

const styles = StyleSheet.create({
  formCard: { gap: spacing.md, padding: spacing.lg },
  formIntro: { color: colors.textSecondary, fontSize: 13, lineHeight: 19 },
  field: { gap: spacing.xs },
  label: { color: colors.textPrimary, fontSize: 12, fontWeight: '600' },
  input: {
    minHeight: 48,
    paddingHorizontal: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.md,
    backgroundColor: colors.white,
    color: colors.textPrimary,
  },
  multiline: { minHeight: 96, paddingTop: spacing.md, textAlignVertical: 'top' },
  inputError: { borderColor: colors.error },
  errorText: { color: colors.error, fontSize: 11 },
  errorBanner: { padding: spacing.md, borderRadius: radii.md, backgroundColor: '#FEF3F2' },
  selector: {
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.md,
    backgroundColor: colors.white,
  },
  selectedText: { color: colors.textPrimary, fontSize: 14 },
  placeholder: { color: colors.placeholder, fontSize: 14 },
  modalOverlay: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(9,24,44,0.45)' },
  sheet: {
    maxHeight: '82%',
    gap: spacing.md,
    padding: spacing.lg,
    paddingBottom: spacing.xl,
    borderTopLeftRadius: radii.lg,
    borderTopRightRadius: radii.lg,
    backgroundColor: colors.background,
  },
  sheetHeading: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  sheetTitle: { color: colors.textPrimary, fontSize: 18, fontWeight: '700' },
  closeText: { color: colors.royalBlue, fontWeight: '700' },
  searchInput: {
    minHeight: 46,
    paddingHorizontal: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.md,
    backgroundColor: colors.white,
    color: colors.textPrimary,
  },
  clearButton: { alignSelf: 'flex-start', paddingVertical: spacing.xs },
  clearText: { color: colors.royalBlue, fontSize: 12, fontWeight: '700' },
  departmentList: { gap: spacing.xs },
  departmentOption: {
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.md,
    borderRadius: radii.md,
    backgroundColor: colors.white,
  },
  departmentName: { color: colors.textPrimary, fontSize: 14, fontWeight: '600' },
  departmentMeta: { color: colors.textSecondary, fontSize: 12 },
  pickerPagination: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  pageButton: { paddingVertical: spacing.xs, paddingHorizontal: spacing.sm },
  pickerState: { minHeight: 120, alignItems: 'center', justifyContent: 'center', gap: spacing.sm },
  pickerStateText: { color: colors.textSecondary, fontSize: 13, textAlign: 'center' },
  pickerError: { color: colors.error, fontSize: 13, textAlign: 'center' },
  stateCard: { alignItems: 'center', gap: spacing.sm, padding: spacing.lg },
  stateTitle: { color: colors.textPrimary, fontSize: 15, fontWeight: '700', textAlign: 'center' },
  stateText: { color: colors.textSecondary, fontSize: 13, lineHeight: 19, textAlign: 'center' },
});
