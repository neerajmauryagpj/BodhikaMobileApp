import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { AlertCircle, Receipt, WalletCards } from 'lucide-react-native';
import {
  feeManagementApi,
  type FeeLedger,
  type FeePaymentRecord,
  type FamilyFeeLedger,
} from '@/core/api/fee-management-api';
import { cardSurface } from '@/design-system/card-style';
import { colors, radii, spacing } from '@/design-system/tokens';
import type { PortalRole, PortalSection } from '@/features/portal/portal-content';

const amount = new Intl.NumberFormat(undefined, { maximumFractionDigits: 2 });

export function FeeLedgerContent({
  role,
  section,
}: {
  role: PortalRole;
  section: Extract<PortalSection, 'fees' | 'payment-history'>;
}) {
  const ledgerQuery = useQuery<FeeLedger | FamilyFeeLedger>({
    queryKey: ['finance', 'fee-ledger', role],
    queryFn: () => role === 'parent'
      ? feeManagementApi.parentLedger()
      : feeManagementApi.studentLedger(),
  });

  if (ledgerQuery.isPending) {
    return (
      <View style={[cardSurface, styles.stateCard]}>
        <ActivityIndicator color={colors.royalBlue} />
        <Text style={styles.stateText}>Loading fee records…</Text>
      </View>
    );
  }

  if (ledgerQuery.isError) {
    return (
      <Pressable
        accessibilityRole="button"
        onPress={() => void ledgerQuery.refetch()}
        style={[cardSurface, styles.stateCard]}
      >
        <AlertCircle color={colors.error} size={22} />
        <Text style={styles.stateTitle}>Fee records unavailable</Text>
        <Text style={styles.stateText}>Tap to try again.</Text>
      </Pressable>
    );
  }

  if ('student' in ledgerQuery.data) {
    if (!ledgerQuery.data.linked || !ledgerQuery.data.student) {
      return <EmptyState title="Student account not linked" />;
    }

    return (
      <LedgerCard ledger={ledgerQuery.data} section={section} />
    );
  }

  if (!ledgerQuery.data.linked) {
    return <EmptyState title="Parent account not linked" />;
  }
  if (ledgerQuery.data.children.length === 0) {
    return <EmptyState title="No linked children" />;
  }

  return (
    <View style={styles.content}>
      {ledgerQuery.data.children.map((ledger) => (
        <LedgerCard key={ledger.student?.id} ledger={ledger} section={section} />
      ))}
    </View>
  );
}

function LedgerCard({
  ledger,
  section,
}: {
  ledger: FeeLedger;
  section: 'fees' | 'payment-history';
}) {
  const student = ledger.student;
  if (!student) return null;
  const payments = section === 'fees' ? ledger.payments.slice(0, 5) : ledger.payments;

  return (
    <View style={styles.content}>
      <View style={[cardSurface, styles.summaryCard]}>
        <View style={styles.studentHeading}>
          <View style={styles.iconBox}>
            <WalletCards color={colors.royalBlue} size={20} />
          </View>
          <View style={styles.studentCopy}>
            <Text style={styles.studentName}>{student.full_name}</Text>
            <Text style={styles.studentDetails}>
              {[student.admission_no, student.class].filter(Boolean).join(' · ') || 'Fee account'}
            </Text>
          </View>
        </View>
        <View style={styles.summaryRow}>
          <Summary label="Total due" value={ledger.summary.total_due} />
          <Summary label="Paid" value={ledger.summary.total_paid} />
          <Summary label="Balance" value={ledger.summary.balance} highlight />
        </View>
      </View>

      <View style={styles.sectionHeading}>
        <Text style={styles.sectionTitle}>
          {section === 'fees' ? 'Recent fee records' : 'Payment history'}
        </Text>
        <Text style={styles.sectionCaption}>{ledger.payments.length} records</Text>
      </View>
      {payments.length ? (
        payments.map((payment) => <PaymentCard key={payment.id} payment={payment} />)
      ) : (
        <View style={[cardSurface, styles.stateCard]}>
          <Receipt color={colors.royalBlue} size={22} />
          <Text style={styles.stateTitle}>No fee records yet</Text>
          <Text style={styles.stateText}>The school-recorded fee ledger will appear here.</Text>
        </View>
      )}
      {section === 'fees' && ledger.payments.length > 5 ? (
        <Text style={styles.moreRecords}>
          Open Payment history to view all {ledger.payments.length} records.
        </Text>
      ) : null}
    </View>
  );
}

function PaymentCard({ payment }: { payment: FeePaymentRecord }) {
  return (
    <View style={[cardSurface, styles.paymentCard]}>
      <View style={styles.paymentHeader}>
        <View style={styles.paymentCopy}>
          <Text style={styles.categoryName}>
            {payment.fee_structure?.fee_category?.name ?? 'School fee'}
          </Text>
          <Text style={styles.receipt}>
            {payment.receipt_no} · {payment.payment_date ?? 'Date unavailable'}
          </Text>
        </View>
        <Text style={[styles.status, payment.balance > 0 ? styles.statusDue : styles.statusPaid]}>
          {payment.status}
        </Text>
      </View>
      <View style={styles.amountRow}>
        <Amount label="Due" value={payment.amount_due + payment.fine - payment.discount} />
        <Amount label="Paid" value={payment.amount_paid} />
        <Amount label="Balance" value={Math.max(0, payment.balance)} />
      </View>
      <Text style={styles.method}>
        {payment.method.toUpperCase()}
        {payment.month_year ? ` · ${payment.month_year}` : ''}
      </Text>
    </View>
  );
}

function Summary({
  label,
  value,
  highlight = false,
}: {
  label: string;
  value: number;
  highlight?: boolean;
}) {
  return (
    <View style={styles.summaryItem}>
      <Text style={[styles.summaryValue, highlight && value > 0 ? styles.balanceValue : null]}>
        {amount.format(value)}
      </Text>
      <Text style={styles.summaryLabel}>{label}</Text>
    </View>
  );
}

function Amount({ label, value }: { label: string; value: number }) {
  return (
    <View style={styles.amountItem}>
      <Text style={styles.amountValue}>{amount.format(value)}</Text>
      <Text style={styles.amountLabel}>{label}</Text>
    </View>
  );
}

function EmptyState({ title }: { title: string }) {
  return (
    <View style={[cardSurface, styles.stateCard]}>
      <WalletCards color={colors.royalBlue} size={22} />
      <Text style={styles.stateTitle}>{title}</Text>
      <Text style={styles.stateText}>
        Ask your school administrator to link the correct school profile.
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  content: {
    gap: spacing.md,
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
    fontSize: 13,
    lineHeight: 19,
    textAlign: 'center',
  },
  summaryCard: {
    gap: spacing.md,
    padding: spacing.md,
    borderRadius: radii.lg,
  },
  studentHeading: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  iconBox: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radii.md,
    backgroundColor: colors.blueTint,
  },
  studentCopy: {
    flex: 1,
    gap: 2,
  },
  studentName: {
    color: colors.textPrimary,
    fontSize: 15,
    fontWeight: '700',
  },
  studentDetails: {
    color: colors.textSecondary,
    fontSize: 12,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingTop: spacing.md,
  },
  summaryItem: {
    gap: 3,
  },
  summaryValue: {
    color: colors.textPrimary,
    fontSize: 14,
    fontWeight: '700',
  },
  balanceValue: {
    color: colors.error,
  },
  summaryLabel: {
    color: colors.textSecondary,
    fontSize: 11,
  },
  sectionHeading: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: spacing.xs,
  },
  sectionTitle: {
    color: colors.textPrimary,
    fontSize: 15,
    fontWeight: '700',
  },
  sectionCaption: {
    color: colors.textSecondary,
    fontSize: 12,
  },
  paymentCard: {
    gap: spacing.sm,
    padding: spacing.md,
    borderRadius: radii.md,
  },
  paymentHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  paymentCopy: {
    flex: 1,
    gap: 3,
  },
  categoryName: {
    color: colors.textPrimary,
    fontSize: 14,
    fontWeight: '700',
  },
  receipt: {
    color: colors.textSecondary,
    fontSize: 11,
  },
  status: {
    alignSelf: 'flex-start',
    overflow: 'hidden',
    borderRadius: radii.pill,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    fontSize: 10,
    fontWeight: '700',
    textTransform: 'capitalize',
  },
  statusDue: {
    color: colors.error,
    backgroundColor: '#FCE9E7',
  },
  statusPaid: {
    color: colors.success,
    backgroundColor: colors.mintTint,
  },
  amountRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingTop: spacing.sm,
  },
  amountItem: {
    gap: 2,
  },
  amountValue: {
    color: colors.textPrimary,
    fontSize: 12,
    fontWeight: '700',
  },
  amountLabel: {
    color: colors.textSecondary,
    fontSize: 10,
  },
  method: {
    color: colors.textSecondary,
    fontSize: 10,
    fontWeight: '600',
  },
  moreRecords: {
    color: colors.textSecondary,
    fontSize: 12,
    textAlign: 'center',
  },
});
