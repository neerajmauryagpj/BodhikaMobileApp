import { Link, router } from 'expo-router';
import {
  ArrowUpRight,
  Bell,
  BookOpen,
  CalendarDays,
  ChartNoAxesCombined,
  CheckCheck,
  ClipboardCheck,
  FileClock,
  GraduationCap,
  IndianRupee,
  ListChecks,
  Megaphone,
  UserRound,
  UsersRound,
  WalletCards,
} from 'lucide-react-native';
import {
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaView } from 'react-native-safe-area-context';
import { PortalTabBar } from '@/features/portal/PortalTabBar';
import type { PortalSection } from '@/features/portal/portal-content';
import type { MobileRole } from '@/types/auth';
import { colors, radii, spacing } from '@/design-system/tokens';

type DashboardRole = Exclude<MobileRole, 'principal'>;

interface Metric {
  label: string;
  icon: typeof UsersRound;
}

interface Shortcut {
  label: string;
  icon: typeof UsersRound;
  section?: PortalSection;
}

interface DashboardContent {
  roleLabel: string;
  greeting: string;
  description: string;
  metrics: Metric[];
  sectionTitle: string;
  sectionDescription: string;
  emptyTitle: string;
  emptyDescription: string;
  shortcutsTitle: string;
  shortcuts: Shortcut[];
}

const dashboardContent: Record<DashboardRole, DashboardContent> = {
  parent: {
    roleLabel: 'Parent',
    greeting: 'Your family, in one place',
    description: 'Stay close to your child’s school day.',
    metrics: [
      { label: 'Linked children', icon: UsersRound },
      { label: 'Attendance', icon: CheckCheck },
      { label: 'Fees due', icon: WalletCards },
      { label: 'New notices', icon: Megaphone },
    ],
    sectionTitle: 'Your children',
    sectionDescription: 'Student profiles linked to your account',
    emptyTitle: 'Student profiles will appear here',
    emptyDescription:
      'Sign in with your school account to see linked children and their school updates.',
    shortcutsTitle: 'Keep up with school',
    shortcuts: [
      { label: 'Student profile', icon: UserRound, section: 'profile' },
      { label: 'Attendance', icon: ClipboardCheck, section: 'attendance' },
      { label: 'Fees', icon: WalletCards, section: 'fees' },
      { label: 'Payment history', icon: FileClock, section: 'payment-history' },
      { label: 'Timetable', icon: CalendarDays, section: 'timetable' },
      { label: 'Homework', icon: BookOpen, section: 'homework' },
      { label: 'Results', icon: ChartNoAxesCombined, section: 'results' },
      { label: 'Notice board', icon: Megaphone, section: 'notices' },
      { label: 'Notifications', icon: Bell, section: 'notifications' },
    ],
  },
  student: {
    roleLabel: 'Student',
    greeting: 'Make today count',
    description: 'Your learning day, all in one place.',
    metrics: [
      { label: 'Attendance', icon: CheckCheck },
      { label: 'Homework due', icon: ListChecks },
      { label: 'Latest results', icon: ChartNoAxesCombined },
      { label: 'New notices', icon: Megaphone },
    ],
    sectionTitle: 'Today’s timetable',
    sectionDescription: 'Your classes and schedule',
    emptyTitle: 'Your schedule will appear here',
    emptyDescription:
      'Your class timetable and upcoming lessons will load after you sign in.',
    shortcutsTitle: 'Your learning',
    shortcuts: [
      { label: 'Student profile', icon: UserRound, section: 'profile' },
      { label: 'Attendance', icon: ClipboardCheck, section: 'attendance' },
      { label: 'Fees', icon: WalletCards, section: 'fees' },
      { label: 'Payment history', icon: FileClock, section: 'payment-history' },
      { label: 'Timetable', icon: CalendarDays, section: 'timetable' },
      { label: 'Homework', icon: BookOpen, section: 'homework' },
      { label: 'Results', icon: ChartNoAxesCombined, section: 'results' },
      { label: 'Notice board', icon: Megaphone, section: 'notices' },
      { label: 'Notifications', icon: Bell, section: 'notifications' },
    ],
  },
  teacher: {
    roleLabel: 'Teacher',
    greeting: 'Ready for the school day?',
    description: 'Your classes and teaching tools.',
    metrics: [
      { label: 'My classes', icon: GraduationCap },
      { label: 'Students', icon: UsersRound },
      { label: 'Attendance', icon: ClipboardCheck },
      { label: 'Homework', icon: BookOpen },
    ],
    sectionTitle: 'My classes',
    sectionDescription: 'Classes assigned to your account',
    emptyTitle: 'Your classes will appear here',
    emptyDescription:
      'Sign in to see assigned classes, student rosters, and today’s lessons.',
    shortcutsTitle: 'Teaching tools',
    shortcuts: [
      { label: 'Mark attendance', icon: ClipboardCheck },
      { label: 'Homework', icon: BookOpen },
      { label: 'Enter marks', icon: ChartNoAxesCombined },
      { label: 'Timetable', icon: CalendarDays },
    ],
  },
  'school-admin': {
    roleLabel: 'School Admin',
    greeting: 'Your school at a glance',
    description: 'A clear view of your school operations.',
    metrics: [
      { label: 'Students', icon: GraduationCap },
      { label: 'Teachers', icon: UsersRound },
      { label: 'Fees due', icon: WalletCards },
      { label: 'Attendance', icon: ClipboardCheck },
    ],
    sectionTitle: 'School overview',
    sectionDescription: 'Key updates from your school',
    emptyTitle: 'School insights will appear here',
    emptyDescription:
      'School summaries and reports will load securely for your account.',
    shortcutsTitle: 'Administration',
    shortcuts: [
      { label: 'Students', icon: GraduationCap },
      { label: 'Teachers', icon: UsersRound },
      { label: 'Fee management', icon: IndianRupee },
      { label: 'Attendance reports', icon: ChartNoAxesCombined },
    ],
  },
};

interface DashboardScreenProps {
  role: DashboardRole;
}

export function DashboardScreen({ role }: DashboardScreenProps) {
  const content = dashboardContent[role];

  if (role === 'parent' || role === 'student') {
    return <FamilyDashboardScreen role={role} content={content} />;
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.topBar}>
          <View style={styles.brand}>
            <Image
              accessibilityLabel="BODHIKA"
              source={require('../../../assets/brand/app_icon.png')}
              style={styles.brandIcon}
            />
            <Text style={styles.brandName}>BODHIKA</Text>
          </View>
          <View style={styles.previewBadge}>
            <Text style={styles.previewBadgeText}>PREVIEW</Text>
          </View>
        </View>

        <View style={styles.hero}>
          <View style={styles.heroEyebrow}>
            <View style={styles.heroDot} />
            <Text style={styles.heroEyebrowText}>{content.roleLabel} dashboard</Text>
          </View>
          <Text style={styles.heroTitle}>{content.greeting}</Text>
          <Text style={styles.heroDescription}>{content.description}</Text>
          <View style={styles.heroFootnote}>
            <Bell color={colors.white} size={15} />
            <Text style={styles.heroFootnoteText}>
              Connect the approved API to load account data
            </Text>
          </View>
        </View>

        <View style={styles.metricsGrid}>
          {content.metrics.map((metric) => (
            <MetricCard key={metric.label} metric={metric} />
          ))}
        </View>

        <View style={styles.sectionHeader}>
          <View>
            <Text style={styles.sectionTitle}>{content.sectionTitle}</Text>
            <Text style={styles.sectionDescription}>
              {content.sectionDescription}
            </Text>
          </View>
          <View style={styles.sectionIcon}>
            {role === 'teacher' ? (
              <GraduationCap color={colors.royalBlue} size={20} />
            ) : (
              <UsersRound color={colors.royalBlue} size={19} />
            )}
          </View>
        </View>

        <View style={styles.emptyPanel}>
          <View style={styles.emptyIcon}>
            {role === 'teacher' ? (
              <GraduationCap color={colors.royalBlue} size={23} />
            ) : (
              <ChartNoAxesCombined color={colors.royalBlue} size={23} />
            )}
          </View>
          <Text style={styles.emptyTitle}>{content.emptyTitle}</Text>
          <Text style={styles.emptyDescription}>{content.emptyDescription}</Text>
          <Text style={styles.dataNotice}>Preview only · no account data</Text>
        </View>

        <View style={styles.sectionHeader}>
          <View>
            <Text style={styles.sectionTitle}>{content.shortcutsTitle}</Text>
            <Text style={styles.sectionDescription}>
              Preview the available screens
            </Text>
          </View>
          <ArrowUpRight color={colors.textSecondary} size={18} />
        </View>

        <View style={styles.shortcutsGrid}>
          {content.shortcuts.map((shortcut) => (
            <ShortcutCard
              key={shortcut.section ?? shortcut.label}
              role={role}
              shortcut={shortcut}
            />
          ))}
        </View>

        <Link href="/dashboard-preview" asChild>
          <Text accessibilityRole="link" style={styles.switchPreview}>
            Preview another dashboard
          </Text>
        </Link>
      </ScrollView>
    </SafeAreaView>
  );
}

function FamilyDashboardScreen({
  role,
  content,
}: {
  role: 'parent' | 'student';
  content: DashboardContent;
}) {
  const portalShortcuts = content.shortcuts.filter(
    (shortcut): shortcut is Shortcut & { section: PortalSection } =>
      shortcut.section !== undefined,
  );

  return (
    <SafeAreaView edges={['top']} style={styles.familySafeArea}>
      <StatusBar style="light" />
      <View style={styles.familyLayout}>
        <View style={styles.familyHeader}>
          <View style={styles.familyTopBar}>
            <View style={styles.familyBrand}>
              <Image
                accessibilityLabel="BODHIKA"
                source={require('../../../assets/brand/app_icon.png')}
                style={styles.familyBrandIcon}
              />
              <Text style={styles.familyBrandName}>BODHIKA</Text>
            </View>
            <Pressable
              accessibilityLabel="Open notifications preview"
              accessibilityRole="button"
              onPress={() =>
                router.push({
                  pathname: '/portal-preview',
                  params: { role, section: 'notifications' },
                })
              }
              style={styles.notificationButton}
            >
              <Bell color={colors.white} size={20} />
              <View style={styles.notificationDot} />
            </Pressable>
          </View>
          <Text style={styles.familyEyebrow}>YOUR SCHOOL DAY</Text>
          <Text style={styles.familyGreeting}>
            {role === 'parent'
              ? 'Your family, in one place'
              : 'Your learning day, in one place'}
          </Text>
          <View style={styles.familyRoleBadge}>
            <Text style={styles.familyRoleBadgeText}>
              {content.roleLabel} preview · no account data
            </Text>
          </View>
        </View>

        <ScrollView
          contentContainerStyle={styles.familyScrollContent}
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.familySectionHeader}>
            <View>
              <Text style={styles.familySectionTitle}>Quick access</Text>
              <Text style={styles.familySectionCaption}>
                Your school services
              </Text>
            </View>
            <View style={styles.quickAccessMark}>
              <ArrowUpRight color={colors.royalBlue} size={17} />
            </View>
          </View>

          <View style={styles.familyFeatureGrid}>
            {portalShortcuts.map((shortcut, index) => (
              <FamilyFeatureCard
                key={shortcut.section}
                index={index}
                role={role}
                shortcut={shortcut}
              />
            ))}
          </View>

          <View style={styles.familySectionHeader}>
            <View>
              <Text style={styles.familySectionTitle}>
                {content.sectionTitle}
              </Text>
              <Text style={styles.familySectionCaption}>
                {content.sectionDescription}
              </Text>
            </View>
            <CalendarDays color={colors.royalBlue} size={19} />
          </View>

          <View style={styles.familyEmptyCard}>
            <View style={styles.familyEmptyIcon}>
              {role === 'parent' ? (
                <UsersRound color={colors.royalBlue} size={22} />
              ) : (
                <CalendarDays color={colors.royalBlue} size={22} />
              )}
            </View>
            <Text style={styles.familyEmptyTitle}>{content.emptyTitle}</Text>
            <Text style={styles.familyEmptyDescription}>
              {content.emptyDescription}
            </Text>
            <Text style={styles.familyEmptyNote}>
              Connect the approved API to load account information.
            </Text>
          </View>

          <Pressable
            accessibilityRole="button"
            onPress={() => router.push('/dashboard-preview')}
            style={styles.otherDashboardsButton}
          >
            <Text style={styles.otherDashboardsText}>
              Explore other dashboard previews
            </Text>
          </Pressable>
        </ScrollView>

        <PortalTabBar role={role} />
      </View>
    </SafeAreaView>
  );
}

function FamilyFeatureCard({
  role,
  shortcut,
  index,
}: {
  role: 'parent' | 'student';
  shortcut: Shortcut & { section: PortalSection };
  index: number;
}) {
  const Icon = shortcut.icon;
  const tone = index % 4;

  return (
    <Pressable
      accessibilityRole="button"
      onPress={() =>
        router.push({
          pathname: '/portal-preview',
          params: { role, section: shortcut.section },
        })
      }
      style={({ pressed }) => [
        styles.familyFeatureCard,
        pressed ? styles.familyFeatureCardPressed : null,
      ]}
    >
      <View
        style={[
          styles.familyFeatureIcon,
          tone === 1
            ? styles.orangeFeatureIcon
            : tone === 2
              ? styles.paleFeatureIcon
              : null,
        ]}
      >
        <Icon
          color={tone === 1 ? colors.saffron : colors.royalBlue}
          size={21}
          strokeWidth={2.2}
        />
      </View>
      <Text numberOfLines={2} style={styles.familyFeatureLabel}>
        {shortcut.label}
      </Text>
    </Pressable>
  );
}

function MetricCard({ metric }: { metric: Metric }) {
  const Icon = metric.icon;

  return (
    <View style={styles.metricCard}>
      <View style={styles.metricTop}>
        <Text style={styles.metricValue}>—</Text>
        <View style={styles.metricIcon}>
          <Icon color={colors.royalBlue} size={17} />
        </View>
      </View>
      <Text style={styles.metricLabel}>{metric.label}</Text>
      <Text style={styles.metricCaption}>After API connection</Text>
    </View>
  );
}

function ShortcutCard({
  role,
  shortcut,
}: {
  role: DashboardRole;
  shortcut: Shortcut;
}) {
  const Icon = shortcut.icon;
  const content = (
    <>
      <View style={styles.shortcutIcon}>
        <Icon color={colors.royalBlue} size={19} />
      </View>
      <Text style={styles.shortcutLabel}>{shortcut.label}</Text>
      <Text style={styles.shortcutCaption}>
        {shortcut.section ? 'Preview screen' : 'Available after sign-in'}
      </Text>
    </>
  );

  if (
    (role === 'parent' || role === 'student') &&
    shortcut.section
  ) {
    return (
      <Pressable
        accessibilityRole="button"
        onPress={() =>
          router.push({
            pathname: '/portal-preview',
            params: { role, section: shortcut.section },
          })
        }
        style={({ pressed }) => [
          styles.shortcutCard,
          pressed ? styles.shortcutCardPressed : null,
        ]}
      >
        {content}
      </Pressable>
    );
  }

  return <View style={styles.shortcutCard}>{content}</View>;
}

const styles = StyleSheet.create({
  familySafeArea: {
    flex: 1,
    backgroundColor: colors.navy,
  },
  familyLayout: {
    flex: 1,
    backgroundColor: colors.background,
  },
  familyHeader: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
    paddingBottom: spacing.xl,
    borderBottomLeftRadius: 24,
    borderBottomRightRadius: 24,
    backgroundColor: colors.navy,
  },
  familyTopBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.lg,
  },
  familyBrand: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  familyBrandIcon: {
    width: 34,
    height: 34,
    borderRadius: radii.sm,
  },
  familyBrandName: {
    color: colors.white,
    fontSize: 16,
    fontWeight: '800',
    letterSpacing: 1.2,
  },
  notificationButton: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radii.pill,
    backgroundColor: 'rgba(255,255,255,0.12)',
  },
  notificationDot: {
    position: 'absolute',
    top: 8,
    right: 9,
    width: 7,
    height: 7,
    borderRadius: radii.pill,
    backgroundColor: colors.saffron,
  },
  familyEyebrow: {
    color: colors.white,
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 1.1,
    opacity: 0.72,
  },
  familyGreeting: {
    color: colors.white,
    fontSize: 24,
    lineHeight: 30,
    fontWeight: '700',
    marginTop: spacing.xs,
  },
  familyRoleBadge: {
    alignSelf: 'flex-start',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    marginTop: spacing.md,
    borderRadius: radii.pill,
    backgroundColor: 'rgba(255,255,255,0.12)',
  },
  familyRoleBadgeText: {
    color: colors.white,
    fontSize: 10,
    fontWeight: '600',
  },
  familyScrollContent: {
    flexGrow: 1,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.xl,
    paddingBottom: spacing.xl,
  },
  familySectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.md,
  },
  familySectionTitle: {
    color: colors.textPrimary,
    fontSize: 17,
    fontWeight: '700',
  },
  familySectionCaption: {
    color: colors.textSecondary,
    fontSize: 12,
    marginTop: spacing.xs,
  },
  quickAccessMark: {
    width: 34,
    height: 34,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radii.sm,
    backgroundColor: colors.blueTint,
  },
  familyFeatureGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    rowGap: spacing.md,
    marginBottom: spacing.xxl,
  },
  familyFeatureCard: {
    width: '31.5%',
    minHeight: 94,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.xs,
    paddingVertical: spacing.md,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.white,
    elevation: 1,
  },
  familyFeatureCardPressed: {
    borderColor: colors.royalBlue,
    backgroundColor: colors.blueTint,
  },
  familyFeatureIcon: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radii.md,
    backgroundColor: colors.blueTint,
    marginBottom: spacing.sm,
  },
  orangeFeatureIcon: {
    backgroundColor: colors.orangeTint,
  },
  paleFeatureIcon: {
    backgroundColor: colors.mintTint,
  },
  familyFeatureLabel: {
    color: colors.textPrimary,
    fontSize: 11,
    lineHeight: 15,
    fontWeight: '600',
    textAlign: 'center',
  },
  familyEmptyCard: {
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.xl,
    borderRadius: radii.md,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.border,
  },
  familyEmptyIcon: {
    width: 46,
    height: 46,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radii.md,
    backgroundColor: colors.blueTint,
    marginBottom: spacing.md,
  },
  familyEmptyTitle: {
    color: colors.textPrimary,
    fontSize: 14,
    fontWeight: '700',
    textAlign: 'center',
  },
  familyEmptyDescription: {
    color: colors.textSecondary,
    fontSize: 12,
    lineHeight: 18,
    textAlign: 'center',
    marginTop: spacing.sm,
  },
  familyEmptyNote: {
    color: colors.royalBlue,
    fontSize: 11,
    fontWeight: '600',
    textAlign: 'center',
    marginTop: spacing.md,
  },
  otherDashboardsButton: {
    alignItems: 'center',
    paddingVertical: spacing.lg,
  },
  otherDashboardsText: {
    color: colors.royalBlue,
    fontSize: 13,
    fontWeight: '700',
  },
  safeArea: {
    flex: 1,
    backgroundColor: colors.background,
  },
  scrollContent: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
    paddingBottom: spacing.xxxl,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.lg,
  },
  brand: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  brandIcon: {
    width: 36,
    height: 36,
    borderRadius: radii.sm,
  },
  brandName: {
    color: colors.navy,
    fontSize: 16,
    fontWeight: '800',
    letterSpacing: 1.4,
  },
  previewBadge: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radii.pill,
    backgroundColor: colors.orangeTint,
  },
  previewBadgeText: {
    color: colors.navy,
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.8,
  },
  hero: {
    overflow: 'hidden',
    padding: spacing.xl,
    borderRadius: radii.lg,
    backgroundColor: colors.navy,
  },
  heroEyebrow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginBottom: spacing.lg,
  },
  heroDot: {
    width: 8,
    height: 8,
    borderRadius: radii.pill,
    backgroundColor: colors.saffron,
  },
  heroEyebrowText: {
    color: colors.white,
    fontSize: 12,
    fontWeight: '600',
    opacity: 0.85,
  },
  heroTitle: {
    color: colors.white,
    fontSize: 25,
    lineHeight: 31,
    fontWeight: '700',
    letterSpacing: -0.5,
  },
  heroDescription: {
    color: colors.white,
    fontSize: 14,
    lineHeight: 21,
    opacity: 0.82,
    marginTop: spacing.sm,
  },
  heroFootnote: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingTop: spacing.lg,
    marginTop: spacing.lg,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.18)',
  },
  heroFootnoteText: {
    flex: 1,
    color: colors.white,
    fontSize: 12,
    lineHeight: 17,
    opacity: 0.9,
  },
  metricsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.md,
    marginTop: spacing.lg,
    marginBottom: spacing.xxl,
  },
  metricCard: {
    width: '48%',
    minHeight: 118,
    flexGrow: 1,
    padding: spacing.md,
    borderRadius: radii.md,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.border,
  },
  metricTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  metricValue: {
    color: colors.navy,
    fontSize: 27,
    fontWeight: '700',
  },
  metricIcon: {
    width: 32,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radii.sm,
    backgroundColor: colors.blueTint,
  },
  metricLabel: {
    color: colors.textPrimary,
    fontSize: 13,
    fontWeight: '600',
    marginTop: spacing.xs,
  },
  metricCaption: {
    color: colors.textSecondary,
    fontSize: 10,
    marginTop: spacing.xs,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.md,
  },
  sectionTitle: {
    color: colors.textPrimary,
    fontSize: 17,
    fontWeight: '700',
  },
  sectionDescription: {
    color: colors.textSecondary,
    fontSize: 12,
    marginTop: spacing.xs,
  },
  sectionIcon: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radii.sm,
    backgroundColor: colors.blueTint,
  },
  emptyPanel: {
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.xl,
    marginBottom: spacing.xxl,
    borderRadius: radii.md,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.border,
  },
  emptyIcon: {
    width: 48,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radii.md,
    backgroundColor: colors.blueTint,
  },
  emptyTitle: {
    color: colors.textPrimary,
    fontSize: 14,
    fontWeight: '700',
    textAlign: 'center',
    marginTop: spacing.md,
  },
  emptyDescription: {
    color: colors.textSecondary,
    fontSize: 12,
    lineHeight: 18,
    textAlign: 'center',
    marginTop: spacing.sm,
  },
  dataNotice: {
    color: colors.royalBlue,
    fontSize: 11,
    fontWeight: '600',
    marginTop: spacing.md,
  },
  shortcutsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.md,
    marginBottom: spacing.lg,
  },
  shortcutCard: {
    width: '48%',
    flexGrow: 1,
    minHeight: 112,
    padding: spacing.md,
    borderRadius: radii.md,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.border,
  },
  shortcutCardPressed: {
    borderColor: colors.royalBlue,
    backgroundColor: colors.blueTint,
  },
  shortcutIcon: {
    width: 34,
    height: 34,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radii.sm,
    backgroundColor: colors.blueTint,
  },
  shortcutLabel: {
    color: colors.textPrimary,
    fontSize: 13,
    fontWeight: '600',
    marginTop: spacing.sm,
  },
  shortcutCaption: {
    color: colors.textSecondary,
    fontSize: 10,
    marginTop: spacing.xs,
  },
  switchPreview: {
    color: colors.royalBlue,
    fontSize: 13,
    fontWeight: '700',
    textAlign: 'center',
    paddingVertical: spacing.md,
  },
});
