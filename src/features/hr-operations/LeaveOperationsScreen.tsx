import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CalendarDays, Check, ChevronDown, Plus, Settings, X } from 'lucide-react-native';
import {
  hrOperationsApi,
  type LeaveRequestRecord,
  type LeaveTypeRecord,
} from '@/core/api/hr-operations-api';
import { staffDirectoryApi } from '@/core/api/school-directory-api';
import { AppButton } from '@/design-system/components/AppButton';
import { DatePickerField } from '@/design-system/components/DatePickerField';
import { cardSurface, iconTones } from '@/design-system/card-style';
import { colors, radii, spacing } from '@/design-system/tokens';
import { SchoolDirectoryPageFrame } from '@/features/school-directory/SchoolDirectoryPageFrame';
import { schoolSetupErrorMessage, schoolSetupValidationErrors } from '@/features/school-setup/school-setup-error';

type Section = 'requests' | 'types';

export default function LeaveOperationsScreen() {
  const [section, setSection] = useState<Section>('requests');
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const [typeModal, setTypeModal] = useState<{ id: number | null } | null>(null);
  const [leaveModal, setLeaveModal] = useState(false);

  const leaves = useQuery({
    queryKey: ['hr-operations', 'leaves', status, page],
    queryFn: () =>
      hrOperationsApi.leaves({
        status: status || undefined,
        page,
        per_page: 20,
      }),
  });
  const types = useQuery({
    queryKey: ['hr-operations', 'leave-types'],
    queryFn: () => hrOperationsApi.leaveTypes({ per_page: 100 }),
  });

  return (
    <SchoolDirectoryPageFrame title="Leave Management">
      <View style={styles.tabs}>
        {(['requests', 'types'] as const).map((value) => (
          <Pressable
            key={value}
            accessibilityRole="button"
            accessibilityState={{ selected: section === value }}
            onPress={() => setSection(value)}
            style={[styles.tab, section === value ? styles.tabSelected : null]}
          >
            <Text style={[styles.tabText, section === value ? styles.tabTextSelected : null]}>
              {value === 'requests' ? 'Leave Requests' : 'Leave Types'}
            </Text>
          </Pressable>
        ))}
      </View>

      {section === 'requests' ? (
        <>
          <View style={styles.headingRow}>
            <View style={styles.headingCopy}>
              <Text style={styles.headingTitle}>Leave Requests</Text>
              <Text style={styles.headingCaption}>
                {leaves.data ? `${leaves.data.meta.total} records` : 'Team leave workflow'}
              </Text>
            </View>
            {leaves.data?.capabilities.can_apply ? (
              <Pressable
                accessibilityRole="button"
                onPress={() => setLeaveModal(true)}
                style={styles.addButton}
              >
                <Plus color={colors.white} size={18} />
                <Text style={styles.addButtonText}>Add</Text>
              </Pressable>
            ) : null}
          </View>

          <ScrollView
            horizontal
            contentContainerStyle={styles.chips}
            showsHorizontalScrollIndicator={false}
            style={styles.filterScroll}
          >
            {[
              { value: '', label: 'All' },
              { value: 'pending', label: 'Pending' },
              { value: 'approved', label: 'Approved' },
              { value: 'rejected', label: 'Rejected' },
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

          {leaves.isPending ? (
            <StateCard loading title="Loading leave requests" message="Connecting securely to your school." />
          ) : leaves.isError ? (
            <StateCard
              title="Could not load leave requests"
              message={schoolSetupErrorMessage(leaves.error, 'Please try again.')}
              actionLabel="Retry"
              onAction={() => void leaves.refetch()}
            />
          ) : leaves.data?.data.length ? (
            <>
              <View style={styles.recordList}>
                {leaves.data.data.map((leave, index) => (
                  <LeaveRecordCard
                    key={leave.id}
                    leave={leave}
                    index={index}
                    canApprove={Boolean(leaves.data?.capabilities.can_approve)}
                    canCancel={Boolean(leaves.data?.capabilities.can_apply)}
                  />
                ))}
              </View>
              {leaves.data.meta.last_page > 1 ? (
                <Pagination
                  page={leaves.data.meta.current_page}
                  lastPage={leaves.data.meta.last_page}
                  onPageChange={setPage}
                />
              ) : null}
            </>
          ) : (
            <StateCard title="No leave requests" message="There are no requests for the selected status." />
          )}
        </>
      ) : (
        <>
          <View style={styles.headingRow}>
            <View style={styles.headingCopy}>
              <Text style={styles.headingTitle}>Leave Types</Text>
              <Text style={styles.headingCaption}>
                {types.data ? `${types.data.meta.total} configured types` : 'Leave policies'}
              </Text>
            </View>
            {types.data?.capabilities.can_manage_types ? (
              <Pressable
                accessibilityRole="button"
                onPress={() => setTypeModal({ id: null })}
                style={styles.addButton}
              >
                <Plus color={colors.white} size={18} />
                <Text style={styles.addButtonText}>Add</Text>
              </Pressable>
            ) : null}
          </View>

          {types.isPending ? (
            <StateCard loading title="Loading leave types" message="Connecting securely to your school." />
          ) : types.isError ? (
            <StateCard
              title="Could not load leave types"
              message={schoolSetupErrorMessage(types.error, 'Please try again.')}
              actionLabel="Retry"
              onAction={() => void types.refetch()}
            />
          ) : types.data?.data.length ? (
            <View style={styles.recordList}>
              {types.data.data.map((type, index) => (
                <LeaveTypeCard
                  key={type.id}
                  type={type}
                  index={index}
                  canManage={Boolean(types.data?.capabilities.can_manage_types)}
                  onEdit={() => setTypeModal({ id: type.id })}
                />
              ))}
            </View>
          ) : (
            <StateCard title="No leave types" message="Create a leave type to start submitting requests." />
          )}
        </>
      )}

      {typeModal ? (
        <LeaveTypeModal
          leaveTypeId={typeModal.id}
          onClose={() => setTypeModal(null)}
        />
      ) : null}
      {leaveModal ? (
        <LeaveApplyModal
          canApprove={Boolean(leaves.data?.capabilities.can_approve)}
          onClose={() => setLeaveModal(false)}
        />
      ) : null}
    </SchoolDirectoryPageFrame>
  );
}

function LeaveRecordCard({
  leave,
  index,
  canApprove,
  canCancel,
}: {
  leave: LeaveRequestRecord;
  index: number;
  canApprove: boolean;
  canCancel: boolean;
}) {
  const queryClient = useQueryClient();
  const [note, setNote] = useState('');
  const action = useMutation({
    mutationFn: (value: 'approved' | 'rejected') =>
      hrOperationsApi.actionLeave(leave.id, value, note),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['hr-operations', 'leaves'] });
    },
  });
  const cancel = useMutation({
    mutationFn: () => hrOperationsApi.cancelLeave(leave.id),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['hr-operations', 'leaves'] });
    },
  });
  const tone = iconTones[index % iconTones.length];

  const confirmCancel = () => {
    Alert.alert('Cancel leave request?', 'Only this pending request will be removed.', [
      { text: 'Keep', style: 'cancel' },
      { text: 'Cancel Request', style: 'destructive', onPress: () => cancel.mutate() },
    ]);
  };

  return (
    <View style={[cardSurface, styles.recordCard]}>
      <View style={styles.recordHeader}>
        <View style={[styles.recordIcon, { backgroundColor: tone.backgroundColor }]}>
          <CalendarDays color={tone.color} size={19} />
        </View>
        <View style={styles.recordCopy}>
          <Text style={styles.recordName}>{leave.staff?.full_name ?? 'Staff member'}</Text>
          <Text style={styles.recordSubtitle}>
            {leave.leave_type?.name ?? 'Leave'} · {leave.days} {leave.days === 1 ? 'day' : 'days'}
          </Text>
        </View>
        <View style={[styles.statusBadge, stylesStatus(leave.status)]}>
          <Text style={styles.statusText}>{leave.status}</Text>
        </View>
      </View>
      <Text style={styles.recordDates}>{leave.start_date} — {leave.end_date}</Text>
      {leave.reason ? <Text style={styles.recordReason}>{leave.reason}</Text> : null}
      {canApprove && leave.status === 'pending' ? (
        <View style={styles.approvalActions}>
          <TextInput
            accessibilityLabel="Approval note"
            onChangeText={setNote}
            placeholder="Optional note"
            placeholderTextColor={colors.placeholder}
            style={styles.noteInput}
            value={note}
          />
          <View style={styles.actionRow}>
            <Pressable
              accessibilityRole="button"
              onPress={() => action.mutate('approved')}
              style={styles.approveButton}
            >
              <Check color={colors.success} size={16} />
              <Text style={styles.approveText}>Approve</Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              onPress={() => action.mutate('rejected')}
              style={styles.rejectButton}
            >
              <X color={colors.error} size={16} />
              <Text style={styles.rejectText}>Reject</Text>
            </Pressable>
          </View>
          {(action.isError || cancel.isError) ? (
            <Text style={styles.errorText}>
              {schoolSetupErrorMessage(action.error ?? cancel.error, 'The request could not be updated.')}
            </Text>
          ) : null}
        </View>
      ) : null}
      {canCancel && leave.status === 'pending' && !canApprove ? (
        <Pressable accessibilityRole="button" onPress={confirmCancel} style={styles.cancelButton}>
          <Text style={styles.cancelText}>Cancel request</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

function LeaveTypeCard({
  type,
  index,
  canManage,
  onEdit,
}: {
  type: LeaveTypeRecord;
  index: number;
  canManage: boolean;
  onEdit: () => void;
}) {
  const tone = iconTones[index % iconTones.length];
  const queryClient = useQueryClient();
  const remove = useMutation({
    mutationFn: () => hrOperationsApi.deleteLeaveType(type.id),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['hr-operations', 'leave-types'] });
    },
  });

  const confirmDelete = () => {
    Alert.alert('Delete leave type?', 'Leave types with existing requests cannot be deleted.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: () => remove.mutate() },
    ]);
  };

  return (
    <View style={[cardSurface, styles.recordCard]}>
      <View style={styles.recordHeader}>
        <View style={[styles.recordIcon, { backgroundColor: tone.backgroundColor }]}>
          <Settings color={tone.color} size={19} />
        </View>
        <View style={styles.recordCopy}>
          <Text style={styles.recordName}>{type.name}</Text>
          <Text style={styles.recordSubtitle}>
            {type.max_days_per_year > 0 ? `${type.max_days_per_year} days/year` : 'No annual limit'} · {type.is_paid ? 'Paid' : 'Unpaid'}
          </Text>
        </View>
        <View style={[styles.statusBadge, type.is_active ? stylesStatus('approved') : stylesStatus('rejected')]}>
          <Text style={styles.statusText}>{type.is_active ? 'Active' : 'Inactive'}</Text>
        </View>
      </View>
      {type.description ? <Text style={styles.recordReason}>{type.description}</Text> : null}
      {canManage ? (
        <View style={styles.actionRow}>
          <Pressable accessibilityRole="button" onPress={onEdit} style={styles.approveButton}>
            <Text style={styles.approveText}>Edit</Text>
          </Pressable>
          <Pressable accessibilityRole="button" onPress={confirmDelete} style={styles.rejectButton}>
            <Text style={styles.rejectText}>Delete</Text>
          </Pressable>
        </View>
      ) : null}
      {remove.isError ? (
        <Text style={styles.errorText}>
          {schoolSetupErrorMessage(remove.error, 'The leave type could not be deleted.')}
        </Text>
      ) : null}
    </View>
  );
}

function LeaveTypeModal({
  leaveTypeId,
  onClose,
}: {
  leaveTypeId: number | null;
  onClose: () => void;
}) {
  const queryClient = useQueryClient();
  const [name, setName] = useState('');
  const [maxDays, setMaxDays] = useState('0');
  const [paid, setPaid] = useState(true);
  const [active, setActive] = useState(true);
  const [description, setDescription] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState('');

  const editing = useQuery({
    queryKey: ['hr-operations', 'leave-types', 'edit', leaveTypeId],
    queryFn: async () => {
      const page = await hrOperationsApi.leaveTypes({ per_page: 100 });
      return page.data.find((type) => type.id === leaveTypeId) ?? null;
    },
    enabled: leaveTypeId !== null,
  });

  useEffect(() => {
    if (!editing.data) return;
    setName(editing.data.name);
    setMaxDays(String(editing.data.max_days_per_year));
    setPaid(editing.data.is_paid);
    setActive(editing.data.is_active);
    setDescription(editing.data.description ?? '');
  }, [editing.data]);

  const save = useMutation({
    mutationFn: () => {
      const payload = {
        name: name.trim(),
        max_days_per_year: Number(maxDays),
        is_paid: paid,
        description: description.trim() || null,
        is_active: active,
      };
      return leaveTypeId === null
        ? hrOperationsApi.createLeaveType(payload)
        : hrOperationsApi.updateLeaveType(leaveTypeId, payload);
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['hr-operations', 'leave-types'] });
      onClose();
    },
    onError: (mutationError) => {
      setErrors(schoolSetupValidationErrors(mutationError));
      setError(schoolSetupErrorMessage(mutationError, 'The leave type could not be saved.'));
    },
  });

  const submit = () => {
    const nextErrors: Record<string, string> = {};
    if (!name.trim()) nextErrors.name = 'Name is required.';
    if (!/^\d+$/.test(maxDays) || Number(maxDays) > 365) {
      nextErrors.max_days_per_year = 'Enter a whole number from 0 to 365.';
    }
    setErrors(nextErrors);
    setError('');
    if (Object.keys(nextErrors).length) return;
    save.mutate();
  };

  return (
    <>
      <Modal animationType="slide" transparent onRequestClose={onClose} visible>
        <View style={styles.modalOverlay}>
          <Pressable accessibilityRole="button" onPress={onClose} style={StyleSheet.absoluteFill} />
          <View style={styles.sheet}>
            <View style={styles.sheetHeading}>
              <Text style={styles.sheetTitle}>
                {leaveTypeId === null ? 'Add Leave Type' : 'Edit Leave Type'}
              </Text>
              <Pressable accessibilityRole="button" onPress={onClose}>
                <Text style={styles.closeText}>Close</Text>
              </Pressable>
            </View>
            {leaveTypeId !== null && editing.isPending ? (
              <View style={styles.sheetLoading}>
                <ActivityIndicator color={colors.royalBlue} />
              </View>
            ) : (
              <View style={styles.form}>
                <FormField
                  label="Leave type name"
                  value={name}
                  onChangeText={setName}
                  error={errors.name}
                />
                <FormField
                  label="Maximum days per year (0 = unlimited)"
                  value={maxDays}
                  onChangeText={setMaxDays}
                  keyboardType="number-pad"
                  error={errors.max_days_per_year}
                />
                <FormField
                  label="Description"
                  value={description}
                  onChangeText={setDescription}
                  multiline
                  error={errors.description}
                />
                <View style={styles.toggleRow}>
                  <Pressable accessibilityRole="button" onPress={() => setPaid((value) => !value)} style={styles.toggle}>
                    <View style={[styles.toggleIndicator, paid ? styles.toggleOn : null]} />
                    <Text style={styles.toggleText}>Paid leave</Text>
                  </Pressable>
                  <Pressable accessibilityRole="button" onPress={() => setActive((value) => !value)} style={styles.toggle}>
                    <View style={[styles.toggleIndicator, active ? styles.toggleOn : null]} />
                    <Text style={styles.toggleText}>Active</Text>
                  </Pressable>
                </View>
                {error ? <Text style={styles.errorText}>{error}</Text> : null}
                <AppButton
                  label={leaveTypeId === null ? 'Create Leave Type' : 'Save changes'}
                  loading={save.isPending}
                  onPress={submit}
                />
              </View>
            )}
          </View>
        </View>
      </Modal>
    </>
  );
}

function LeaveApplyModal({
  canApprove,
  onClose,
}: {
  canApprove: boolean;
  onClose: () => void;
}) {
  const queryClient = useQueryClient();
  const [staffId, setStaffId] = useState('');
  const [staffLabel, setStaffLabel] = useState('');
  const [typeId, setTypeId] = useState('');
  const [typeLabel, setTypeLabel] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [reason, setReason] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState('');
  const [selection, setSelection] = useState<'staff' | 'type' | null>(null);
  const types = useQuery({
    queryKey: ['hr-operations', 'leave-types', 'apply'],
    queryFn: () => hrOperationsApi.leaveTypes({ active: true, per_page: 100 }),
  });
  const staff = useQuery({
    queryKey: ['hr-operations', 'staff', 'apply'],
    queryFn: () => staffDirectoryApi.list({ status: 'active', per_page: 100 }),
    enabled: canApprove,
  });

  const save = useMutation({
    mutationFn: () =>
      hrOperationsApi.applyLeave({
        staff_id: staffId ? Number(staffId) : undefined,
        leave_type_id: Number(typeId),
        start_date: startDate,
        end_date: endDate,
        reason: reason.trim() || undefined,
      }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['hr-operations', 'leaves'] });
      onClose();
    },
    onError: (mutationError) => {
      setErrors(schoolSetupValidationErrors(mutationError));
      setError(schoolSetupErrorMessage(mutationError, 'The leave request could not be submitted.'));
    },
  });

  const submit = () => {
    const nextErrors: Record<string, string> = {};
    if (canApprove && !staffId) nextErrors.staff_id = 'Select a staff member.';
    if (!typeId) nextErrors.leave_type_id = 'Select a leave type.';
    if (!startDate) nextErrors.start_date = 'Start date is required.';
    if (!endDate) nextErrors.end_date = 'End date is required.';
    if (startDate && endDate && endDate < startDate) nextErrors.end_date = 'End date must not precede start date.';
    setErrors(nextErrors);
    setError('');
    if (Object.keys(nextErrors).length) return;
    save.mutate();
  };

  return (
    <>
      <Modal animationType="slide" transparent onRequestClose={onClose} visible>
      <View style={styles.modalOverlay}>
        <Pressable accessibilityRole="button" onPress={onClose} style={StyleSheet.absoluteFill} />
        <View style={styles.sheet}>
          <View style={styles.sheetHeading}>
            <Text style={styles.sheetTitle}>Submit Leave Request</Text>
            <Pressable accessibilityRole="button" onPress={onClose}>
              <Text style={styles.closeText}>Close</Text>
            </Pressable>
          </View>
          <View style={styles.form}>
            {canApprove ? (
              <>
                <Pressable
                  accessibilityRole="button"
                  accessibilityState={{ expanded: selection === 'staff' }}
                  onPress={() => setSelection('staff')}
                  style={[styles.selector, errors.staff_id ? styles.inputError : null]}
                >
                  <Text style={staffId ? styles.selectorValue : styles.selectorPlaceholder}>
                    {staffLabel || 'Select staff member'}
                  </Text>
                  <ChevronDown color={colors.textSecondary} size={18} />
                </Pressable>
                {errors.staff_id ? <Text style={styles.errorText}>{errors.staff_id}</Text> : null}
              </>
            ) : null}
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ expanded: selection === 'type' }}
              onPress={() => setSelection('type')}
              style={[styles.selector, errors.leave_type_id ? styles.inputError : null]}
            >
              <Text style={typeId ? styles.selectorValue : styles.selectorPlaceholder}>
                {typeLabel || 'Select leave type'}
              </Text>
              <ChevronDown color={colors.textSecondary} size={18} />
            </Pressable>
            {errors.leave_type_id ? <Text style={styles.errorText}>{errors.leave_type_id}</Text> : null}
            <DatePickerField label="Start date" value={startDate} onChange={setStartDate} error={errors.start_date} />
            <DatePickerField label="End date" value={endDate} onChange={setEndDate} error={errors.end_date} />
            <FormField
              label="Reason"
              value={reason}
              onChangeText={setReason}
              multiline
              error={errors.reason}
            />
            {error ? <Text style={styles.errorText}>{error}</Text> : null}
            <AppButton label="Submit Leave" loading={save.isPending} onPress={submit} />
          </View>
        </View>
      </View>
      </Modal>
      <OptionModal
        visible={selection === 'staff'}
        title="Select staff"
        loading={staff.isPending}
        error={staff.isError ? schoolSetupErrorMessage(staff.error, 'Could not load staff.') : undefined}
        options={(staff.data?.data ?? []).map((record) => ({
          id: record.id,
          label: record.full_name,
          meta: record.emp_id ?? undefined,
        }))}
        onSelect={(id, label) => {
          setStaffId(String(id));
          setStaffLabel(label);
          setErrors((current) => {
            const next = { ...current };
            delete next.staff_id;
            return next;
          });
          setSelection(null);
        }}
        onClose={() => setSelection(null)}
      />
      <OptionModal
        visible={selection === 'type'}
        title="Select leave type"
        loading={types.isPending}
        error={types.isError ? schoolSetupErrorMessage(types.error, 'Could not load leave types.') : undefined}
        options={(types.data?.data ?? []).map((record) => ({
          id: record.id,
          label: record.name,
          meta: record.is_paid ? 'Paid' : 'Unpaid',
        }))}
        onSelect={(id, label) => {
          setTypeId(String(id));
          setTypeLabel(label);
          setErrors((current) => {
            const next = { ...current };
            delete next.leave_type_id;
            return next;
          });
          setSelection(null);
        }}
        onClose={() => setSelection(null)}
      />
    </>
  );
}

function OptionModal({
  visible,
  title,
  loading,
  error,
  options,
  onSelect,
  onClose,
}: {
  visible: boolean;
  title: string;
  loading: boolean;
  error?: string;
  options: Array<{ id: number; label: string; meta?: string }>;
  onSelect: (id: number, label: string) => void;
  onClose: () => void;
}) {
  return (
    <Modal animationType="slide" transparent visible={visible} onRequestClose={onClose}>
      <View style={styles.modalOverlay}>
        <Pressable accessibilityRole="button" onPress={onClose} style={StyleSheet.absoluteFill} />
        <View style={styles.smallSheet}>
          <View style={styles.sheetHeading}>
            <Text style={styles.sheetTitle}>{title}</Text>
            <Pressable accessibilityRole="button" onPress={onClose}>
              <Text style={styles.closeText}>Close</Text>
            </Pressable>
          </View>
          {loading ? (
            <View style={styles.sheetLoading}><ActivityIndicator color={colors.royalBlue} /></View>
          ) : error ? (
            <Text style={styles.errorText}>{error}</Text>
          ) : (
            <ScrollView contentContainerStyle={styles.optionsList}>
              {options.map((option) => (
                <Pressable
                  key={option.id}
                  accessibilityRole="button"
                  onPress={() => onSelect(option.id, option.label)}
                  style={styles.option}
                >
                  <Text style={styles.optionLabel}>{option.label}</Text>
                  {option.meta ? <Text style={styles.optionMeta}>{option.meta}</Text> : null}
                </Pressable>
              ))}
            </ScrollView>
          )}
        </View>
      </View>
    </Modal>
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
  keyboardType?: 'number-pad';
  multiline?: boolean;
}) {
  return (
    <View style={styles.field}>
      <Text style={styles.fieldLabel}>{label}</Text>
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

function Pagination({
  page,
  lastPage,
  onPageChange,
}: {
  page: number;
  lastPage: number;
  onPageChange: (page: number) => void;
}) {
  return (
    <View style={styles.pagination}>
      <Pressable
        accessibilityRole="button"
        disabled={page <= 1}
        onPress={() => onPageChange(Math.max(1, page - 1))}
        style={styles.pageButton}
      >
        <Text style={styles.pageButtonText}>Previous</Text>
      </Pressable>
      <Text style={styles.pageText}>{page} / {lastPage}</Text>
      <Pressable
        accessibilityRole="button"
        disabled={page >= lastPage}
        onPress={() => onPageChange(Math.min(lastPage, page + 1))}
        style={styles.pageButton}
      >
        <Text style={styles.pageButtonText}>Next</Text>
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

function stylesStatus(status: string) {
  if (status === 'approved') return { backgroundColor: colors.mintTint };
  if (status === 'rejected') return { backgroundColor: '#FEF3F2' };
  return { backgroundColor: colors.orangeTint };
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
  statusBadge: { paddingHorizontal: spacing.sm, paddingVertical: 5, borderRadius: radii.pill },
  statusText: { color: colors.textPrimary, fontSize: 10, fontWeight: '700', textTransform: 'capitalize' },
  recordDates: { color: colors.royalBlue, fontSize: 12, fontWeight: '700' },
  recordReason: { color: colors.textSecondary, fontSize: 12, lineHeight: 18 },
  approvalActions: { gap: spacing.sm },
  noteInput: {
    minHeight: 42,
    paddingHorizontal: spacing.sm,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.md,
    backgroundColor: colors.white,
    color: colors.textPrimary,
  },
  actionRow: { flexDirection: 'row', gap: spacing.sm },
  approveButton: {
    minHeight: 40,
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    borderRadius: radii.md,
    backgroundColor: colors.mintTint,
  },
  approveText: { color: colors.success, fontSize: 12, fontWeight: '700' },
  rejectButton: {
    minHeight: 40,
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    borderRadius: radii.md,
    backgroundColor: '#FEF3F2',
  },
  rejectText: { color: colors.error, fontSize: 12, fontWeight: '700' },
  cancelButton: {
    minHeight: 40,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.error,
    borderRadius: radii.md,
  },
  cancelText: { color: colors.error, fontSize: 12, fontWeight: '700' },
  pagination: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  pageButton: {
    minHeight: 40,
    justifyContent: 'center',
    paddingHorizontal: spacing.md,
    borderRadius: radii.md,
    backgroundColor: colors.blueTint,
  },
  pageButtonText: { color: colors.royalBlue, fontSize: 12, fontWeight: '700' },
  pageText: { color: colors.textSecondary, fontSize: 12 },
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
  smallSheet: {
    maxHeight: '60%',
    gap: spacing.md,
    padding: spacing.lg,
    borderTopLeftRadius: radii.lg,
    borderTopRightRadius: radii.lg,
    backgroundColor: colors.background,
  },
  sheetHeading: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  sheetTitle: { color: colors.textPrimary, fontSize: 18, fontWeight: '700' },
  closeText: { color: colors.royalBlue, fontWeight: '700' },
  sheetLoading: { minHeight: 120, alignItems: 'center', justifyContent: 'center' },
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
  multiline: { minHeight: 90, paddingTop: spacing.md, textAlignVertical: 'top' },
  inputError: { borderColor: colors.error },
  errorText: { color: colors.error, fontSize: 12, lineHeight: 18 },
  toggleRow: { flexDirection: 'row', gap: spacing.md },
  toggle: { flex: 1, minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  toggleIndicator: { width: 18, height: 18, borderWidth: 2, borderColor: colors.border, borderRadius: 9 },
  toggleOn: { borderColor: colors.royalBlue, backgroundColor: colors.royalBlue },
  toggleText: { color: colors.textPrimary, fontSize: 12, fontWeight: '600' },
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
  selectorValue: { color: colors.textPrimary, fontSize: 14 },
  selectorPlaceholder: { color: colors.placeholder, fontSize: 14 },
  optionsList: { gap: spacing.xs },
  option: {
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.md,
    borderRadius: radii.md,
    backgroundColor: colors.white,
  },
  optionLabel: { color: colors.textPrimary, fontSize: 14, fontWeight: '600' },
  optionMeta: { color: colors.textSecondary, fontSize: 12 },
  stateCard: { alignItems: 'center', gap: spacing.sm, padding: spacing.lg },
  stateTitle: { color: colors.textPrimary, fontSize: 15, fontWeight: '700', textAlign: 'center' },
  stateText: { color: colors.textSecondary, fontSize: 13, lineHeight: 19, textAlign: 'center' },
});
