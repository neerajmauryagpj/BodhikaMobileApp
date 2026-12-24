import { useState } from 'react';
import { useLocalSearchParams } from 'expo-router';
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
import {
  AlertCircle,
  CheckCircle2,
  Clock3,
  Plus,
  Receipt,
  Tag,
  WalletCards,
} from 'lucide-react-native';
import {
  feeManagementApi,
  type FeeCategoryRecord,
  type FeePaymentRecord,
  type FeeStructureRecord,
} from '@/core/api/fee-management-api';
import { AcademicSelectField } from '@/features/academic/AcademicSelectField';
import { FinanceDateField } from '@/features/finance/FinanceDateField';
import { AppButton } from '@/design-system/components/AppButton';
import { cardSurface, iconTones } from '@/design-system/card-style';
import { colors, radii, spacing } from '@/design-system/tokens';
import { SchoolDirectoryPageFrame } from '@/features/school-directory/SchoolDirectoryPageFrame';
import { schoolSetupErrorMessage } from '@/features/school-setup/school-setup-error';

type FinanceTab = 'payments' | 'structures' | 'categories';
type FinanceForm = Record<string, string>;

const tabLabels: Record<FinanceTab, string> = {
  payments: 'Payments',
  structures: 'Structures',
  categories: 'Categories',
};

const today = new Date().toISOString().slice(0, 10);
const numberFormat = new Intl.NumberFormat(undefined, { maximumFractionDigits: 2 });

function isFinanceTab(value: string | undefined): value is FinanceTab {
  return value === 'payments' || value === 'structures' || value === 'categories';
}

export default function FinanceManagementScreen() {
  const { tab: tabParam } = useLocalSearchParams<{ tab?: string }>();
  const [tab, setTab] = useState<FinanceTab>(() => isFinanceTab(tabParam) ? tabParam : 'payments');
  const [page, setPage] = useState(1);
  const [formOpen, setFormOpen] = useState(false);
  const [form, setForm] = useState<FinanceForm>({});
  const queryClient = useQueryClient();
  const categories = useQuery({
    queryKey: ['finance', 'categories', page],
    queryFn: () => feeManagementApi.categories({ page, per_page: 25 }),
  });
  const structures = useQuery({
    queryKey: ['finance', 'structures', page],
    queryFn: () => feeManagementApi.structures({ page, per_page: 25 }),
  });
  const payments = useQuery({
    queryKey: ['finance', 'payments', page],
    queryFn: () => feeManagementApi.payments({ page, per_page: 25 }),
  });
  const canManage = Boolean(
    categories.data?.capabilities.can_manage || structures.data?.capabilities.can_manage,
  );
  const canCollect = Boolean(payments.data?.capabilities.can_collect);
  const classes = useQuery({
    queryKey: ['finance', 'class-options'],
    queryFn: feeManagementApi.classes,
    enabled: tab === 'structures' && canManage,
  });
  const students = useQuery({
    queryKey: ['finance', 'student-options', form.student_search?.trim() ?? ''],
    queryFn: () => feeManagementApi.students({ search: form.student_search?.trim() || undefined }),
    enabled: tab === 'payments' && canCollect,
  });

  const saveMutation = useMutation({
    mutationFn: async () => {
      if (tab === 'categories') {
        return feeManagementApi.createCategory({
          name: form.name?.trim() ?? '',
          type: form.type?.trim() || 'other',
          description: form.description?.trim() || undefined,
        });
      }
      if (tab === 'structures') {
        return feeManagementApi.createStructure({
          class_id: Number(form.class_id),
          fee_category_id: Number(form.fee_category_id),
          academic_year: form.academic_year?.trim() ?? '',
          amount: Number(form.amount),
          due_date: form.due_date?.trim() || null,
          frequency: form.frequency?.trim() || 'monthly',
          description: form.description?.trim() || undefined,
        });
      }
      return feeManagementApi.collectPayment({
        student_id: Number(form.student_id),
        fee_structure_id: Number(form.fee_structure_id),
        amount_paid: Number(form.amount_paid),
        discount: Number(form.discount || 0),
        fine: Number(form.fine || 0),
        payment_date: form.payment_date?.trim() || today,
        month_year: form.month_year?.trim() || undefined,
        method: form.method?.trim() || 'cash',
        note: form.note?.trim() || undefined,
      });
    },
    onSuccess: async () => {
      setFormOpen(false);
      setForm({});
      setPage(1);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['finance', 'categories'] }),
        queryClient.invalidateQueries({ queryKey: ['finance', 'structures'] }),
        queryClient.invalidateQueries({ queryKey: ['finance', 'payments'] }),
        queryClient.invalidateQueries({ queryKey: ['finance', 'fee-ledger'] }),
      ]);
    },
  });

  const canAdd = tab === 'payments' ? canCollect : canManage;
  const isLoading = categories.isPending || structures.isPending || payments.isPending
    || (tab === 'structures' && canManage && classes.isPending)
    || (tab === 'payments' && canCollect && students.isPending);
  const queryError = categories.error ?? structures.error ?? payments.error
    ?? (tab === 'structures' ? classes.error : null)
    ?? (tab === 'payments' ? students.error : null);
  const formFields = getFormFields(
    tab,
    classes.data ?? [],
    categories.data?.data ?? [],
    students.data ?? [],
    structures.data?.data.filter((structure) => structure.is_active) ?? [],
    form.student_id ?? '',
  );

  function openForm() {
    setForm(
      tab === 'payments'
        ? { payment_date: today, method: 'cash' }
        : tab === 'structures'
          ? { frequency: 'monthly' }
          : { type: 'other' },
    );
    saveMutation.reset();
    setFormOpen(true);
  }

  function save() {
    saveMutation.mutate();
  }

  return (
    <SchoolDirectoryPageFrame title="Finance Management">
      <View style={styles.tabs}>
        {(['payments', 'structures', 'categories'] as const).map((value) => (
          <Pressable
            key={value}
            accessibilityRole="button"
            accessibilityState={{ selected: tab === value }}
            onPress={() => {
              setTab(value);
              setPage(1);
            }}
            style={[styles.tab, tab === value ? styles.tabSelected : null]}
          >
            <Text style={[styles.tabText, tab === value ? styles.tabTextSelected : null]}>
              {tabLabels[value]}
            </Text>
          </Pressable>
        ))}
      </View>

      <View style={styles.headingRow}>
        <View style={styles.headingCopy}>
          <Text style={styles.headingTitle}>{tabLabels[tab]}</Text>
          <Text style={styles.headingCaption}>
            {tab === 'payments'
              ? `${payments.data?.meta.total ?? 0} recorded receipts`
              : tab === 'structures'
                ? `${structures.data?.meta.total ?? 0} class fee structures`
                : `${categories.data?.meta.total ?? 0} fee categories`}
          </Text>
        </View>
        {canAdd ? (
          <Pressable accessibilityRole="button" onPress={openForm} style={styles.addButton}>
            <Plus color={colors.white} size={17} />
            <Text style={styles.addButtonText}>
              {tab === 'payments' ? 'Collect' : 'Add'}
            </Text>
          </Pressable>
        ) : null}
      </View>

      {tab === 'payments' && payments.data?.stats ? (
        <View style={styles.statsRow}>
          <StatCard
            label="Collected"
            value={numberFormat.format(payments.data.stats.total_collected)}
            icon={CheckCircle2}
            tone={0}
          />
          <StatCard
            label="Outstanding"
            value={numberFormat.format(payments.data.stats.total_outstanding)}
            icon={Clock3}
            tone={1}
          />
          <StatCard
            label="Receipts"
            value={String(payments.data.stats.paid_count)}
            icon={Receipt}
            tone={2}
          />
        </View>
      ) : null}

      {isLoading ? (
        <View style={[cardSurface, styles.stateCard]}>
          <ActivityIndicator color={colors.royalBlue} />
          <Text style={styles.stateText}>Loading finance records…</Text>
        </View>
      ) : queryError ? (
        <View style={[cardSurface, styles.stateCard]}>
          <AlertCircle color={colors.error} size={22} />
          <Text style={styles.stateTitle}>Finance data unavailable</Text>
          <Text style={styles.stateText}>
            {schoolSetupErrorMessage(queryError, 'Try again after checking the school connection and permissions.')}
          </Text>
        </View>
      ) : tab === 'payments' ? (
        <PaymentList payments={payments.data?.data ?? []} />
      ) : tab === 'structures' ? (
        <StructureList structures={structures.data?.data ?? []} />
      ) : (
        <CategoryList categories={categories.data?.data ?? []} />
      )}
      <FinancePagination
        currentPage={page}
        lastPage={tab === 'payments'
          ? payments.data?.meta.last_page ?? 1
          : tab === 'structures'
            ? structures.data?.meta.last_page ?? 1
            : categories.data?.meta.last_page ?? 1}
        onChange={setPage}
      />

      <Modal
        animationType="slide"
        onRequestClose={() => setFormOpen(false)}
        transparent
        visible={formOpen}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>
              {tab === 'payments' ? 'Record fee payment' : `Add ${tab === 'structures' ? 'structure' : 'category'}`}
            </Text>
            <Text style={styles.modalCaption}>
              {tab === 'payments'
                ? 'This records a payment received by the school; it does not initiate an online checkout.'
                : 'Enter the identifiers and values used by the school fee setup.'}
            </Text>
            <ScrollView
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
              style={styles.formFields}
            >
              {formFields.map((field) => (
                <View key={field.key} style={styles.field}>
                  <Text style={styles.fieldLabel}>{field.label}</Text>
                  {field.type === 'select' ? (
                    <AcademicSelectField
                      label={field.label}
                      onChange={(value) => setForm((current) => ({
                        ...current,
                        [field.key]: value,
                        ...(field.key === 'student_id' ? { fee_structure_id: '' } : {}),
                      }))}
                      options={field.options ?? []}
                      placeholder={field.placeholder}
                      value={form[field.key] ?? ''}
                    />
                  ) : field.type === 'date' || field.type === 'month' ? (
                    <FinanceDateField
                      label={field.label}
                      monthOnly={field.type === 'month'}
                      onChange={(value) => setForm((current) => ({ ...current, [field.key]: value }))}
                      value={form[field.key] ?? ''}
                    />
                  ) : (
                    <TextInput
                      accessibilityLabel={field.label}
                      autoCapitalize="none"
                      keyboardType={field.numeric ? 'decimal-pad' : 'default'}
                      onChangeText={(value) => setForm((current) => ({
                        ...current,
                        [field.key]: value,
                        ...(field.key === 'student_search'
                          ? { student_id: '', fee_structure_id: '' }
                          : {}),
                      }))}
                      placeholder={field.placeholder}
                      placeholderTextColor={colors.placeholder}
                      style={styles.input}
                      value={form[field.key] ?? ''}
                    />
                  )}
                </View>
              ))}
            </ScrollView>
            {saveMutation.error ? (
              <Text style={styles.errorText}>
                {schoolSetupErrorMessage(saveMutation.error, 'Could not save this finance record.')}
              </Text>
            ) : null}
            <View style={styles.modalActions}>
              <AppButton
                label="Cancel"
                onPress={() => setFormOpen(false)}
                style={styles.modalActionButton}
                variant="secondary"
              />
              <AppButton
                disabled={saveMutation.isPending}
                label={saveMutation.isPending ? 'Saving…' : 'Save'}
                onPress={save}
                style={styles.modalActionButton}
              />
            </View>
          </View>
        </View>
      </Modal>
    </SchoolDirectoryPageFrame>
  );
}

interface FinanceField {
  key: string;
  label: string;
  placeholder: string;
  type: 'text' | 'select' | 'date' | 'month';
  numeric?: boolean;
  options?: Array<{ value: string; label: string }>;
}

function getFormFields(
  tab: FinanceTab,
  classes: Array<{ id: number; name: string }>,
  categories: FeeCategoryRecord[],
  students: Array<{ id: number; full_name: string; admission_no: string | null; class_id: number; class: string | null }>,
  structures: FeeStructureRecord[],
  selectedStudentId: string,
): FinanceField[] {
  if (tab === 'categories') {
    return [
      { key: 'name', label: 'Category name', placeholder: 'Tuition', type: 'text' },
      {
        key: 'type',
        label: 'Type',
        placeholder: 'Select fee type',
        type: 'select',
        options: ['tuition', 'transport', 'library', 'exam', 'hostel', 'sports', 'other']
          .map((value) => ({ value, label: value.replace('_', ' ') })),
      },
      { key: 'description', label: 'Description', placeholder: 'Optional', type: 'text' },
    ];
  }
  if (tab === 'structures') {
    return [
      {
        key: 'class_id',
        label: 'Class',
        placeholder: 'Select class',
        type: 'select',
        options: classes.map((record) => ({ value: String(record.id), label: record.name })),
      },
      {
        key: 'fee_category_id',
        label: 'Fee category',
        placeholder: 'Select category',
        type: 'select',
        options: categories.filter((category) => category.is_active)
          .map((record) => ({ value: String(record.id), label: record.name })),
      },
      { key: 'academic_year', label: 'Academic year', placeholder: '2026-2027', type: 'text' },
      { key: 'amount', label: 'Amount', placeholder: '0.00', type: 'text', numeric: true },
      {
        key: 'frequency',
        label: 'Frequency',
        placeholder: 'Select frequency',
        type: 'select',
        options: ['monthly', 'quarterly', 'annual', 'one_time']
          .map((value) => ({ value, label: value.replace('_', ' ') })),
      },
      { key: 'due_date', label: 'Due date (optional)', placeholder: 'Select date', type: 'date' },
    ];
  }
  const selectedStudent = students.find((student) => String(student.id) === selectedStudentId);
  return [
    { key: 'student_search', label: 'Find student', placeholder: 'Name or admission number', type: 'text' },
    {
      key: 'student_id',
      label: 'Student',
      placeholder: 'Select student',
      type: 'select',
      options: students.map((record) => ({
        value: String(record.id),
        label: `${record.full_name}${record.admission_no ? ` · ${record.admission_no}` : ''}`,
      })),
    },
    {
      key: 'fee_structure_id',
      label: 'Fee structure',
      placeholder: 'Select fee structure',
      type: 'select',
      options: structures
        .filter((record) => !selectedStudent || record.class_id === selectedStudent.class_id)
        .map((record) => ({
          value: String(record.id),
          label: `${record.fee_category?.name ?? 'Fee'} · ${record.school_class?.name ?? 'Class'} · ${numberFormat.format(record.amount)}`,
        })),
    },
    { key: 'amount_paid', label: 'Amount received', placeholder: '0.00', type: 'text', numeric: true },
    { key: 'discount', label: 'Discount (optional)', placeholder: '0.00', type: 'text', numeric: true },
    { key: 'fine', label: 'Fine (optional)', placeholder: '0.00', type: 'text', numeric: true },
    { key: 'payment_date', label: 'Payment date', placeholder: today, type: 'date' },
    { key: 'month_year', label: 'Fee month (optional)', placeholder: 'Select month', type: 'month' },
    {
      key: 'method',
      label: 'Payment method',
      placeholder: 'Select payment method',
      type: 'select',
      options: ['cash', 'card', 'online', 'bkash', 'nagad', 'rocket']
        .map((value) => ({ value, label: value.toUpperCase() })),
    },
    { key: 'note', label: 'Note (optional)', placeholder: 'Optional receipt note', type: 'text' },
  ];
}

function PaymentList({ payments }: { payments: FeePaymentRecord[] }) {
  if (!payments.length) return <EmptyState title="No fee payments recorded" />;
  return (
    <View style={styles.list}>
      {payments.map((payment) => (
        <View key={payment.id} style={[cardSurface, styles.recordCard]}>
          <View style={styles.recordHeader}>
            <View style={styles.recordIcon}><Receipt color={colors.royalBlue} size={18} /></View>
            <View style={styles.recordCopy}>
              <Text style={styles.recordTitle}>{payment.student?.full_name ?? 'Student'}</Text>
              <Text style={styles.recordCaption}>
                {payment.receipt_no} · {payment.payment_date ?? 'No date'}
              </Text>
            </View>
            <Text style={[styles.status, payment.balance > 0 ? styles.dueStatus : styles.paidStatus]}>
              {payment.status}
            </Text>
          </View>
          <View style={styles.recordDetails}>
            <Text style={styles.recordCaption}>
              {payment.fee_structure?.fee_category?.name ?? 'Fee'} · {payment.method.toUpperCase()}
            </Text>
            <Text style={styles.recordAmount}>
              Paid {numberFormat.format(payment.amount_paid)} · Balance {numberFormat.format(payment.balance)}
            </Text>
          </View>
        </View>
      ))}
    </View>
  );
}

function StructureList({ structures }: { structures: FeeStructureRecord[] }) {
  if (!structures.length) return <EmptyState title="No fee structures configured" />;
  return (
    <View style={styles.list}>
      {structures.map((structure) => (
        <View key={structure.id} style={[cardSurface, styles.recordCard]}>
          <View style={styles.recordHeader}>
            <View style={styles.recordIcon}><WalletCards color={colors.royalBlue} size={18} /></View>
            <View style={styles.recordCopy}>
              <Text style={styles.recordTitle}>{structure.fee_category?.name ?? 'Fee'}</Text>
              <Text style={styles.recordCaption}>
                {structure.school_class?.name ?? `Class ${structure.class_id}`} · {structure.academic_year}
              </Text>
            </View>
            <Text style={styles.recordAmount}>{numberFormat.format(structure.amount)}</Text>
          </View>
          <Text style={styles.recordCaption}>
            {structure.frequency} · {structure.is_active ? 'Active' : 'Inactive'}
            {structure.due_date ? ` · Due ${structure.due_date}` : ''}
          </Text>
        </View>
      ))}
    </View>
  );
}

function CategoryList({ categories }: { categories: FeeCategoryRecord[] }) {
  if (!categories.length) return <EmptyState title="No fee categories configured" />;
  return (
    <View style={styles.list}>
      {categories.map((category) => (
        <View key={category.id} style={[cardSurface, styles.recordCard]}>
          <View style={styles.recordHeader}>
            <View style={styles.recordIcon}><Tag color={colors.royalBlue} size={18} /></View>
            <View style={styles.recordCopy}>
              <Text style={styles.recordTitle}>{category.name}</Text>
              <Text style={styles.recordCaption}>
                {category.type} · {category.fee_structures_count} structures
              </Text>
            </View>
            <Text style={[styles.status, category.is_active ? styles.paidStatus : styles.dueStatus]}>
              {category.is_active ? 'Active' : 'Inactive'}
            </Text>
          </View>
          {category.description ? <Text style={styles.recordCaption}>{category.description}</Text> : null}
        </View>
      ))}
    </View>
  );
}

function StatCard({
  label,
  value,
  icon: Icon,
  tone,
}: {
  label: string;
  value: string;
  icon: typeof WalletCards;
  tone: number;
}) {
  const iconTone = iconTones[tone % iconTones.length];
  return (
    <View style={[cardSurface, styles.statCard]}>
      <View style={[styles.statIcon, { backgroundColor: iconTone.backgroundColor }]}>
        <Icon color={iconTone.color} size={17} />
      </View>
      <Text numberOfLines={1} style={styles.statValue}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

function EmptyState({ title }: { title: string }) {
  return (
    <View style={[cardSurface, styles.stateCard]}>
      <WalletCards color={colors.royalBlue} size={22} />
      <Text style={styles.stateTitle}>{title}</Text>
      <Text style={styles.stateText}>Fee records will appear here after they are entered by the school.</Text>
    </View>
  );
}

function FinancePagination({
  currentPage,
  lastPage,
  onChange,
}: {
  currentPage: number;
  lastPage: number;
  onChange: (page: number) => void;
}) {
  if (lastPage <= 1) return null;

  return (
    <View style={styles.pagination}>
      <Pressable
        accessibilityLabel="Previous finance page"
        accessibilityRole="button"
        disabled={currentPage <= 1}
        onPress={() => onChange(currentPage - 1)}
        style={[styles.pageButton, currentPage <= 1 ? styles.pageButtonDisabled : null]}
      >
        <Text style={styles.pageButtonText}>Previous</Text>
      </Pressable>
      <Text style={styles.pageLabel}>{currentPage} / {lastPage}</Text>
      <Pressable
        accessibilityLabel="Next finance page"
        accessibilityRole="button"
        disabled={currentPage >= lastPage}
        onPress={() => onChange(currentPage + 1)}
        style={[styles.pageButton, currentPage >= lastPage ? styles.pageButtonDisabled : null]}
      >
        <Text style={styles.pageButtonText}>Next</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  tabs: {
    flexDirection: 'row',
    alignSelf: 'flex-start',
    gap: spacing.xs,
    padding: spacing.xs,
    borderRadius: radii.md,
    backgroundColor: '#E9EEF4',
  },
  tab: {
    minHeight: 34,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.md,
    borderRadius: radii.sm,
  },
  tabSelected: {
    backgroundColor: colors.white,
  },
  tabText: {
    color: colors.textSecondary,
    fontSize: 12,
    fontWeight: '600',
  },
  tabTextSelected: {
    color: colors.navy,
  },
  headingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
    marginTop: spacing.xs,
  },
  headingCopy: {
    flex: 1,
    gap: 2,
  },
  headingTitle: {
    color: colors.textPrimary,
    fontSize: 18,
    fontWeight: '700',
  },
  headingCaption: {
    color: colors.textSecondary,
    fontSize: 12,
  },
  addButton: {
    minHeight: 38,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingHorizontal: spacing.md,
    borderRadius: radii.md,
    backgroundColor: colors.royalBlue,
  },
  addButtonText: {
    color: colors.white,
    fontSize: 12,
    fontWeight: '700',
  },
  statsRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  statCard: {
    flex: 1,
    minWidth: 0,
    gap: spacing.xs,
    padding: spacing.sm,
    borderRadius: radii.md,
  },
  statIcon: {
    width: 30,
    height: 30,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radii.sm,
  },
  statValue: {
    color: colors.textPrimary,
    fontSize: 14,
    fontWeight: '700',
  },
  statLabel: {
    color: colors.textSecondary,
    fontSize: 10,
  },
  list: {
    gap: spacing.sm,
  },
  pagination: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
    marginTop: spacing.xs,
  },
  pageButton: {
    minHeight: 36,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.md,
    borderRadius: radii.sm,
    backgroundColor: colors.blueTint,
  },
  pageButtonDisabled: {
    opacity: 0.45,
  },
  pageButtonText: {
    color: colors.royalBlue,
    fontSize: 12,
    fontWeight: '700',
  },
  pageLabel: {
    color: colors.textSecondary,
    fontSize: 12,
  },
  recordCard: {
    gap: spacing.sm,
    padding: spacing.md,
    borderRadius: radii.md,
  },
  recordHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  recordIcon: {
    width: 34,
    height: 34,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radii.sm,
    backgroundColor: colors.blueTint,
  },
  recordCopy: {
    flex: 1,
    gap: 2,
  },
  recordTitle: {
    color: colors.textPrimary,
    fontSize: 13,
    fontWeight: '700',
  },
  recordCaption: {
    color: colors.textSecondary,
    fontSize: 11,
  },
  recordDetails: {
    gap: 4,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingTop: spacing.sm,
  },
  recordAmount: {
    color: colors.textPrimary,
    fontSize: 12,
    fontWeight: '700',
  },
  status: {
    overflow: 'hidden',
    borderRadius: radii.pill,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    fontSize: 10,
    fontWeight: '700',
    textTransform: 'capitalize',
  },
  dueStatus: {
    color: colors.error,
    backgroundColor: '#FCE9E7',
  },
  paidStatus: {
    color: colors.success,
    backgroundColor: colors.mintTint,
  },
  stateCard: {
    minHeight: 140,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    padding: spacing.lg,
    borderRadius: radii.lg,
  },
  stateTitle: {
    color: colors.textPrimary,
    fontSize: 15,
    fontWeight: '700',
    textAlign: 'center',
  },
  stateText: {
    color: colors.textSecondary,
    fontSize: 12,
    lineHeight: 18,
    textAlign: 'center',
  },
  modalBackdrop: {
    flex: 1,
    justifyContent: 'flex-end',
    paddingTop: spacing.xl,
    backgroundColor: 'rgba(5, 24, 48, 0.56)',
  },
  modalCard: {
    maxHeight: '90%',
    gap: spacing.md,
    padding: spacing.lg,
    borderTopLeftRadius: radii.lg,
    borderTopRightRadius: radii.lg,
    backgroundColor: colors.white,
  },
  modalTitle: {
    color: colors.textPrimary,
    fontSize: 18,
    fontWeight: '700',
  },
  modalCaption: {
    color: colors.textSecondary,
    fontSize: 12,
    lineHeight: 18,
  },
  formFields: {
    flexShrink: 1,
  },
  field: {
    gap: spacing.xs,
  },
  fieldLabel: {
    color: colors.textPrimary,
    fontSize: 12,
    fontWeight: '600',
  },
  input: {
    minHeight: 42,
    paddingHorizontal: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.sm,
    color: colors.textPrimary,
    fontSize: 13,
  },
  errorText: {
    color: colors.error,
    fontSize: 12,
  },
  modalActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: spacing.sm,
    paddingTop: spacing.sm,
  },
  modalActionButton: {
    flex: 1,
  },
});
