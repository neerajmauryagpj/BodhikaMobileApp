import { useState } from 'react';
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
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CheckCircle2, DollarSign, Plus, Settings2 } from 'lucide-react-native';
import {
  hrOperationsApi,
  type PayrollRecord,
  type SalaryStaffRecord,
} from '@/core/api/hr-operations-api';
import { AppButton } from '@/design-system/components/AppButton';
import { cardSurface, iconTones } from '@/design-system/card-style';
import { colors, radii, spacing } from '@/design-system/tokens';
import { SchoolDirectoryPageFrame } from '@/features/school-directory/SchoolDirectoryPageFrame';
import { schoolSetupErrorMessage, schoolSetupValidationErrors } from '@/features/school-setup/school-setup-error';

type Section = 'payroll' | 'salary';

export default function PayrollOperationsScreen() {
  const [section, setSection] = useState<Section>('payroll');
  const [month, setMonth] = useState('');
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const [salaryStaff, setSalaryStaff] = useState<SalaryStaffRecord | null>(null);
  const [generateOpen, setGenerateOpen] = useState(false);

  const payrolls = useQuery({
    queryKey: ['hr-operations', 'payroll', month, status, page],
    queryFn: () =>
      hrOperationsApi.payrolls({
        month_year: month || undefined,
        status: status || undefined,
        page,
        per_page: 20,
      }),
  });
  const salaries = useQuery({
    queryKey: ['hr-operations', 'salary-structures'],
    queryFn: () => hrOperationsApi.salaryStructures({ per_page: 20 }),
  });

  return (
    <SchoolDirectoryPageFrame title="Payroll">
      <View style={styles.tabs}>
        {(['payroll', 'salary'] as const).map((value) => (
          <Pressable
            key={value}
            accessibilityRole="button"
            accessibilityState={{ selected: section === value }}
            onPress={() => setSection(value)}
            style={[styles.tab, section === value ? styles.tabSelected : null]}
          >
            <Text style={[styles.tabText, section === value ? styles.tabTextSelected : null]}>
              {value === 'payroll' ? 'Payroll Records' : 'Salary Structures'}
            </Text>
          </Pressable>
        ))}
      </View>

      {section === 'payroll' ? (
        <>
          <View style={styles.headingRow}>
            <View style={styles.headingCopy}>
              <Text style={styles.headingTitle}>Monthly Payroll</Text>
              <Text style={styles.headingCaption}>
                {payrolls.data ? `${payrolls.data.meta.total} payroll records` : 'Salary calculation records'}
              </Text>
            </View>
            {payrolls.data?.capabilities.can_generate ? (
              <Pressable
                accessibilityRole="button"
                onPress={() => setGenerateOpen(true)}
                style={styles.addButton}
              >
                <Plus color={colors.white} size={18} />
                <Text style={styles.addButtonText}>Generate</Text>
              </Pressable>
            ) : null}
          </View>

          {payrolls.data?.stats ? (
            <View style={styles.statsRow}>
              <StatCard label="Net Payable" value={payrolls.data.stats.total_net.toLocaleString()} icon={DollarSign} />
              <StatCard label="Paid" value={String(payrolls.data.stats.paid_count)} icon={CheckCircle2} />
              <StatCard label="Generated" value={String(payrolls.data.stats.generated_count)} icon={Settings2} />
            </View>
          ) : null}

          <TextInput
            accessibilityLabel="Filter payroll month"
            onChangeText={(value) => {
              setMonth(/^\d{4}-\d{2}$/.test(value) ? value : '');
              setPage(1);
            }}
            placeholder="Month YYYY-MM"
            placeholderTextColor={colors.placeholder}
            style={styles.filterInput}
          />
          <ScrollView
            horizontal
            contentContainerStyle={styles.chips}
            showsHorizontalScrollIndicator={false}
            style={styles.filterScroll}
          >
            {[
              { value: '', label: 'All' },
              { value: 'draft', label: 'Draft' },
              { value: 'generated', label: 'Generated' },
              { value: 'paid', label: 'Paid' },
            ].map((option) => (
              <Pressable
                key={option.value || 'all'}
                accessibilityRole="button"
                accessibilityState={{ selected: status === option.value }}
                onPress={() => {
                  setStatus(option.value);
                  setPage(1);
                }}
                style={[styles.chip, status === option.value ? styles.chipSelected : null]}
              >
                <Text style={[styles.chipText, status === option.value ? styles.chipTextSelected : null]}>
                  {option.label}
                </Text>
              </Pressable>
            ))}
          </ScrollView>

          {payrolls.isPending ? (
            <StateCard loading title="Loading payroll" message="Connecting securely to your school." />
          ) : payrolls.isError ? (
            <StateCard
              title="Could not load payroll"
              message={schoolSetupErrorMessage(payrolls.error, 'Please try again.')}
              actionLabel="Retry"
              onAction={() => void payrolls.refetch()}
            />
          ) : payrolls.data?.data.length ? (
            <View style={styles.recordList}>
              {payrolls.data.data.map((record, index) => (
                <PayrollCard
                  key={record.id}
                  record={record}
                  index={index}
                  canMarkPaid={Boolean(payrolls.data?.capabilities.can_mark_paid)}
                />
              ))}
            </View>
          ) : (
            <StateCard title="No payroll records" message="Generate payroll for an active month." />
          )}
        </>
      ) : (
        <>
          <View style={styles.headingRow}>
            <View style={styles.headingCopy}>
              <Text style={styles.headingTitle}>Salary Structures</Text>
              <Text style={styles.headingCaption}>
                {salaries.data ? `${salaries.data.meta.total} active staff` : 'Staff compensation'}
              </Text>
            </View>
          </View>
          {salaries.isPending ? (
            <StateCard loading title="Loading salary structures" message="Connecting securely to your school." />
          ) : salaries.isError ? (
            <StateCard
              title="Could not load salaries"
              message={schoolSetupErrorMessage(salaries.error, 'Please try again.')}
              actionLabel="Retry"
              onAction={() => void salaries.refetch()}
            />
          ) : salaries.data?.data.length ? (
            <View style={styles.recordList}>
              {salaries.data.data.map((staff, index) => (
                <SalaryCard
                  key={staff.id}
                  staff={staff}
                  index={index}
                  canEdit={Boolean(salaries.data?.capabilities.can_edit)}
                  onEdit={() => setSalaryStaff(staff)}
                />
              ))}
            </View>
          ) : (
            <StateCard title="No active staff" message="Add active staff before configuring salary structures." />
          )}
        </>
      )}

      {generateOpen ? (
        <GeneratePayrollModal onClose={() => setGenerateOpen(false)} />
      ) : null}
      {salaryStaff ? (
        <SalaryModal staff={salaryStaff} onClose={() => setSalaryStaff(null)} />
      ) : null}
    </SchoolDirectoryPageFrame>
  );
}

function StatCard({
  label,
  value,
  icon: Icon,
}: {
  label: string;
  value: string;
  icon: typeof DollarSign;
}) {
  return (
    <View style={[cardSurface, styles.statCard]}>
      <Icon color={colors.royalBlue} size={17} />
      <Text numberOfLines={1} style={styles.statValue}>{value}</Text>
      <Text numberOfLines={1} style={styles.statLabel}>{label}</Text>
    </View>
  );
}

function PayrollCard({
  record,
  index,
  canMarkPaid,
}: {
  record: PayrollRecord;
  index: number;
  canMarkPaid: boolean;
}) {
  const queryClient = useQueryClient();
  const tone = iconTones[index % iconTones.length];
  const markPaid = useMutation({
    mutationFn: () => hrOperationsApi.markPayrollPaid(record.id),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['hr-operations', 'payroll'] });
    },
  });

  return (
    <View style={[cardSurface, styles.recordCard]}>
      <View style={styles.recordHeader}>
        <View style={[styles.recordIcon, { backgroundColor: tone.backgroundColor }]}>
          <DollarSign color={tone.color} size={19} />
        </View>
        <View style={styles.recordCopy}>
          <Text style={styles.recordName}>{record.staff?.full_name ?? 'Staff member'}</Text>
          <Text style={styles.recordSubtitle}>{record.month_year} · {record.present_days}/{record.working_days} days</Text>
        </View>
        <Text style={styles.netSalary}>{record.net_salary.toLocaleString()}</Text>
      </View>
      <View style={styles.payrollMeta}>
        <Text style={styles.metaText}>Basic {record.basic_salary.toLocaleString()}</Text>
        <Text style={styles.metaText}>Allowances {record.total_allowances.toLocaleString()}</Text>
        <Text style={styles.metaText}>Deductions {record.total_deductions.toLocaleString()}</Text>
      </View>
      {canMarkPaid && record.status !== 'paid' ? (
        <Pressable
          accessibilityRole="button"
          disabled={markPaid.isPending}
          onPress={() => markPaid.mutate()}
          style={styles.paidButton}
        >
          {markPaid.isPending ? (
            <ActivityIndicator color={colors.success} />
          ) : (
            <Text style={styles.paidText}>Mark Paid</Text>
          )}
        </Pressable>
      ) : (
        <View style={[styles.statusBadge, record.status === 'paid' ? styles.paidBadge : null]}>
          <Text style={styles.statusText}>{record.status}</Text>
        </View>
      )}
      {markPaid.isError ? (
        <Text style={styles.errorText}>
          {schoolSetupErrorMessage(markPaid.error, 'The payroll status could not be updated.')}
        </Text>
      ) : null}
    </View>
  );
}

function SalaryCard({
  staff,
  index,
  canEdit,
  onEdit,
}: {
  staff: SalaryStaffRecord;
  index: number;
  canEdit: boolean;
  onEdit: () => void;
}) {
  const tone = iconTones[index % iconTones.length];
  const structure = staff.salary_structure;

  return (
    <View style={[cardSurface, styles.recordCard]}>
      <View style={styles.recordHeader}>
        <View style={[styles.recordIcon, { backgroundColor: tone.backgroundColor }]}>
          <Settings2 color={tone.color} size={19} />
        </View>
        <View style={styles.recordCopy}>
          <Text style={styles.recordName}>{staff.first_name} {staff.last_name}</Text>
          <Text style={styles.recordSubtitle}>{staff.department?.name ?? 'No department'} · {staff.designation?.name ?? 'No designation'}</Text>
        </View>
        {structure ? (
          <Text style={styles.netSalary}>{structure.net_salary.toLocaleString()}</Text>
        ) : (
          <Text style={styles.notSet}>Not set</Text>
        )}
      </View>
      {canEdit ? (
        <Pressable accessibilityRole="button" onPress={onEdit} style={styles.editButton}>
          <Text style={styles.editText}>Configure salary</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

function GeneratePayrollModal({ onClose }: { onClose: () => void }) {
  const queryClient = useQueryClient();
  const [month, setMonth] = useState('');
  const [workingDays, setWorkingDays] = useState('26');
  const [error, setError] = useState('');
  const generate = useMutation({
    mutationFn: () =>
      hrOperationsApi.generatePayroll({
        month_year: month,
        working_days: Number(workingDays),
      }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['hr-operations', 'payroll'] });
      onClose();
    },
    onError: (mutationError) => {
      setError(schoolSetupErrorMessage(mutationError, 'Payroll could not be generated.'));
    },
  });

  const submit = () => {
    setError('');
    if (!/^\d{4}-\d{2}$/.test(month)) {
      setError('Enter a valid month in YYYY-MM format.');
      return;
    }
    if (!/^\d+$/.test(workingDays) || Number(workingDays) < 1 || Number(workingDays) > 31) {
      setError('Working days must be between 1 and 31.');
      return;
    }
    generate.mutate();
  };

  return (
    <Modal animationType="slide" transparent onRequestClose={onClose} visible>
      <View style={styles.modalOverlay}>
        <Pressable accessibilityRole="button" onPress={onClose} style={StyleSheet.absoluteFill} />
        <View style={styles.sheet}>
          <Text style={styles.sheetTitle}>Generate Payroll</Text>
          <FormField label="Month YYYY-MM" value={month} onChangeText={setMonth} />
          <FormField label="Working days" value={workingDays} onChangeText={setWorkingDays} keyboardType="number-pad" />
          {error ? <Text style={styles.errorText}>{error}</Text> : null}
          <AppButton label="Generate Payroll" loading={generate.isPending} onPress={submit} />
        </View>
      </View>
    </Modal>
  );
}

function SalaryModal({
  staff,
  onClose,
}: {
  staff: SalaryStaffRecord;
  onClose: () => void;
}) {
  const queryClient = useQueryClient();
  const [basicSalary, setBasicSalary] = useState(
    staff.salary_structure ? String(staff.salary_structure.basic_salary) : '',
  );
  const [allowances, setAllowances] = useState(
    staff.salary_structure?.allowances?.map((item) => ({ ...item })) ?? [],
  );
  const [deductions, setDeductions] = useState(
    staff.salary_structure?.deductions?.map((item) => ({ ...item })) ?? [],
  );
  const [error, setError] = useState('');
  const [validationErrors, setValidationErrors] = useState<Record<string, string>>({});

  const save = useMutation({
    mutationFn: () =>
      hrOperationsApi.saveSalaryStructure(staff.id, {
        basic_salary: Number(basicSalary),
        allowances,
        deductions,
      }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['hr-operations', 'salary-structures'] });
      onClose();
    },
    onError: (mutationError) => {
      setValidationErrors(schoolSetupValidationErrors(mutationError));
      setError(schoolSetupErrorMessage(mutationError, 'The salary structure could not be saved.'));
    },
  });

  const submit = () => {
    setError('');
    setValidationErrors({});
    if (!/^(\d+(\.\d{1,2})?)$/.test(basicSalary) || Number(basicSalary) < 0) {
      setValidationErrors({ basic_salary: 'Enter a valid basic salary.' });
      return;
    }
    if (
      allowances.some((item) => !item.label.trim() || item.amount < 0)
      || deductions.some((item) => !item.label.trim() || item.amount < 0)
    ) {
      setError('Each allowance and deduction needs a label and a non-negative amount.');
      return;
    }
    save.mutate();
  };

  const updateItem = (
    kind: 'allowances' | 'deductions',
    index: number,
    field: 'label' | 'amount',
    value: string,
  ) => {
    const setter = kind === 'allowances' ? setAllowances : setDeductions;
    setter((current) =>
      current.map((item, itemIndex) =>
        itemIndex === index
          ? {
              ...item,
              [field]: field === 'amount' ? Number(value) : value,
            }
          : item,
      ),
    );
  };

  const itemEditor = (
    kind: 'allowances' | 'deductions',
    items: Array<{ label: string; amount: number }>,
  ) => (
    <View style={styles.componentBlock}>
      <View style={styles.componentHeading}>
        <Text style={styles.componentTitle}>{kind === 'allowances' ? 'Allowances' : 'Deductions'}</Text>
        <Pressable
          accessibilityRole="button"
          onPress={() => {
            const setter = kind === 'allowances' ? setAllowances : setDeductions;
            setter((current) => [...current, { label: '', amount: 0 }]);
          }}
          style={styles.addComponentButton}
        >
          <Text style={styles.addComponentText}>Add</Text>
        </Pressable>
      </View>
      {items.map((item, index) => (
        <View key={index} style={styles.componentRow}>
          <TextInput
            accessibilityLabel={`${kind} label ${index + 1}`}
            onChangeText={(value) => updateItem(kind, index, 'label', value)}
            placeholder="Label"
            placeholderTextColor={colors.placeholder}
            style={[styles.input, styles.componentLabel]}
            value={item.label}
          />
          <TextInput
            accessibilityLabel={`${kind} amount ${index + 1}`}
            keyboardType="decimal-pad"
            onChangeText={(value) => updateItem(kind, index, 'amount', value)}
            placeholder="Amount"
            placeholderTextColor={colors.placeholder}
            style={[styles.input, styles.componentAmount]}
            value={String(item.amount)}
          />
        </View>
      ))}
    </View>
  );

  return (
    <Modal animationType="slide" transparent onRequestClose={onClose} visible>
      <View style={styles.modalOverlay}>
        <Pressable accessibilityRole="button" onPress={onClose} style={StyleSheet.absoluteFill} />
        <View style={styles.sheet}>
          <Text style={styles.sheetTitle}>
            Salary — {staff.first_name} {staff.last_name}
          </Text>
          <ScrollView contentContainerStyle={styles.form} keyboardShouldPersistTaps="handled">
            <FormField
              label="Basic salary"
              value={basicSalary}
              onChangeText={setBasicSalary}
              keyboardType="decimal-pad"
              error={validationErrors.basic_salary}
            />
            {itemEditor('allowances', allowances)}
            {itemEditor('deductions', deductions)}
            {error ? <Text style={styles.errorText}>{error}</Text> : null}
            <AppButton label="Save Salary Structure" loading={save.isPending} onPress={submit} />
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

function FormField({
  label,
  value,
  onChangeText,
  keyboardType,
  error,
}: {
  label: string;
  value: string;
  onChangeText: (value: string) => void;
  keyboardType?: 'number-pad' | 'decimal-pad';
  error?: string;
}) {
  return (
    <View style={styles.field}>
      <Text style={styles.fieldLabel}>{label}</Text>
      <TextInput
        accessibilityLabel={label}
        keyboardType={keyboardType}
        onChangeText={onChangeText}
        placeholderTextColor={colors.placeholder}
        style={[styles.input, error ? styles.inputError : null]}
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
  tabs: {
    height: 48,
    flexGrow: 0,
    flexShrink: 0,
    flexDirection: 'row',
    gap: spacing.xs,
    padding: 4,
    borderRadius: radii.md,
    backgroundColor: '#E9EEF5',
  },
  tab: {
    height: 40,
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radii.sm,
  },
  tabSelected: { backgroundColor: colors.white },
  tabText: { color: colors.textSecondary, fontSize: 12, fontWeight: '700', textAlign: 'center' },
  tabTextSelected: { color: colors.royalBlue },
  headingRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  headingCopy: { flex: 1 },
  headingTitle: { color: colors.textPrimary, fontSize: 20, fontWeight: '700' },
  headingCaption: { marginTop: 2, color: colors.textSecondary, fontSize: 12 },
  addButton: {
    minHeight: 40,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingHorizontal: spacing.md,
    borderRadius: radii.md,
    backgroundColor: colors.royalBlue,
  },
  addButtonText: { color: colors.white, fontSize: 13, fontWeight: '700' },
  statsRow: { flexDirection: 'row', gap: spacing.sm },
  statCard: {
    flex: 1,
    minWidth: 0,
    minHeight: 82,
    justifyContent: 'center',
    gap: 3,
    padding: spacing.sm,
  },
  statValue: { color: colors.textPrimary, fontSize: 16, fontWeight: '800' },
  statLabel: { color: colors.textSecondary, fontSize: 10 },
  filterInput: {
    minHeight: 46,
    paddingHorizontal: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.md,
    backgroundColor: colors.white,
    color: colors.textPrimary,
  },
  filterScroll: { height: 40, flexGrow: 0, flexShrink: 0 },
  chips: { alignItems: 'center', gap: spacing.xs },
  chip: {
    height: 34,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.pill,
    backgroundColor: colors.white,
  },
  chipSelected: { borderColor: colors.royalBlue, backgroundColor: colors.blueTint },
  chipText: { color: colors.textSecondary, fontSize: 12, fontWeight: '700' },
  chipTextSelected: { color: colors.royalBlue },
  recordList: { gap: spacing.sm },
  recordCard: { gap: spacing.sm, padding: spacing.md },
  recordHeader: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  recordIcon: {
    width: 42,
    height: 42,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radii.md,
  },
  recordCopy: { flex: 1 },
  recordName: { color: colors.textPrimary, fontSize: 15, fontWeight: '700' },
  recordSubtitle: { marginTop: 2, color: colors.textSecondary, fontSize: 12 },
  netSalary: { color: colors.royalBlue, fontSize: 15, fontWeight: '800' },
  payrollMeta: { gap: 2 },
  metaText: { color: colors.textSecondary, fontSize: 11 },
  paidButton: {
    minHeight: 40,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radii.md,
    backgroundColor: colors.mintTint,
  },
  paidText: { color: colors.success, fontSize: 12, fontWeight: '700' },
  statusBadge: {
    alignSelf: 'flex-start',
    paddingHorizontal: spacing.sm,
    paddingVertical: 5,
    borderRadius: radii.pill,
    backgroundColor: colors.orangeTint,
  },
  paidBadge: { backgroundColor: colors.mintTint },
  statusText: { color: colors.textPrimary, fontSize: 10, fontWeight: '700', textTransform: 'capitalize' },
  notSet: { color: colors.textSecondary, fontSize: 11, fontWeight: '700' },
  editButton: {
    minHeight: 40,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radii.md,
    backgroundColor: colors.blueTint,
  },
  editText: { color: colors.royalBlue, fontSize: 12, fontWeight: '700' },
  modalOverlay: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(9,24,44,0.45)' },
  sheet: {
    maxHeight: '88%',
    gap: spacing.md,
    padding: spacing.lg,
    paddingBottom: spacing.xl,
    borderTopLeftRadius: radii.lg,
    borderTopRightRadius: radii.lg,
    backgroundColor: colors.background,
  },
  sheetTitle: { color: colors.textPrimary, fontSize: 18, fontWeight: '700' },
  form: { gap: spacing.md },
  field: { gap: spacing.xs },
  fieldLabel: { color: colors.textPrimary, fontSize: 12, fontWeight: '600' },
  input: {
    minHeight: 48,
    paddingHorizontal: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.md,
    backgroundColor: colors.white,
    color: colors.textPrimary,
  },
  inputError: { borderColor: colors.error },
  errorText: { color: colors.error, fontSize: 12, lineHeight: 18 },
  componentBlock: { gap: spacing.xs },
  componentHeading: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  componentTitle: { color: colors.textPrimary, fontSize: 13, fontWeight: '700' },
  addComponentButton: {
    minHeight: 34,
    justifyContent: 'center',
    paddingHorizontal: spacing.md,
    borderRadius: radii.pill,
    backgroundColor: colors.blueTint,
  },
  addComponentText: { color: colors.royalBlue, fontSize: 12, fontWeight: '700' },
  componentRow: { flexDirection: 'row', gap: spacing.sm },
  componentLabel: { flex: 1 },
  componentAmount: { width: 110 },
  stateCard: { alignItems: 'center', gap: spacing.sm, padding: spacing.lg },
  stateTitle: { color: colors.textPrimary, fontSize: 15, fontWeight: '700', textAlign: 'center' },
  stateText: { color: colors.textSecondary, fontSize: 13, lineHeight: 19, textAlign: 'center' },
});
