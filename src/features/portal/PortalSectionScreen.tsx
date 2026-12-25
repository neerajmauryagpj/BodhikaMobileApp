import { router, useLocalSearchParams } from 'expo-router';
import { ArrowLeft, ChevronRight } from 'lucide-react-native';
import { StatusBar } from 'expo-status-bar';
import {
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { PortalTabBar } from '@/features/portal/PortalTabBar';
import { AttendanceHistoryContent } from '@/features/academic/AttendanceHistoryContent';
import { ExaminationResultsContent } from '@/features/academic/ExaminationResultsContent';
import { TimetableContent } from '@/features/academic/TimetableContent';
import { FeeLedgerContent } from '@/features/portal/FeeLedgerContent';
import { LearningPortalContent } from '@/features/portal/LearningPortalContent';
import { ProfileScreen } from '@/features/profile/ProfileScreen';
import {
  portalContent,
  portalRoleLabels,
  portalSections,
  type PortalRole,
  type PortalSection,
} from '@/features/portal/portal-content';
import { colors, radii, spacing } from '@/design-system/tokens';
import { cardSurface } from '@/design-system/card-style';

const dashboardRoutes: Record<PortalRole, string> = {
  parent: '/dashboard-preview/parent',
  student: '/dashboard-preview/student',
};

function isPortalRole(value: string | undefined): value is PortalRole {
  return value === 'parent' || value === 'student';
}

function isPortalSection(value: string | undefined): value is PortalSection {
  return portalSections.some((section) => section === value);
}

export default function PortalSectionScreen() {
  const { role: roleParam, section: sectionParam } = useLocalSearchParams<{
    role?: string;
    section?: string;
  }>();

  if (!isPortalRole(roleParam) || !isPortalSection(sectionParam)) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.invalidState}>
          <Text style={styles.title}>Section unavailable</Text>
          <Text style={styles.description}>
            Choose a parent or student section from its dashboard.
          </Text>
          <Pressable
            accessibilityRole="button"
            onPress={() => router.replace('/dashboard-preview')}
            style={styles.primaryButton}
          >
            <Text style={styles.primaryButtonText}>Choose a dashboard</Text>
          </Pressable>
        </View>
      </SafeAreaView>
    );
  }

  if (sectionParam === 'profile') {
    return <ProfileScreen />;
  }

  return <PortalContent role={roleParam} section={sectionParam} />;
}

function PortalContent({
  role,
  section,
}: {
  role: PortalRole;
  section: PortalSection;
}) {
  const content = portalContent[role][section];
  const Icon = content.icon;

  return (
    <SafeAreaView edges={['top']} style={styles.safeArea}>
      <StatusBar style="light" />
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        style={styles.body}
      >
        <View style={styles.topBar}>
          <Pressable
            accessibilityLabel="Back to dashboard"
            accessibilityRole="button"
            onPress={() => router.replace(dashboardRoutes[role])}
            style={styles.backButton}
          >
            <ArrowLeft color={colors.white} size={19} />
          </Pressable>
          <View style={styles.brand}>
            <Image
              accessibilityLabel="BODHIKA"
              source={require('../../../assets/brand/app_icon.png')}
              style={styles.brandIcon}
            />
            <Text style={styles.brandName}>BODHIKA</Text>
          </View>
          <View style={styles.roleBadge}>
            <Text style={styles.roleBadgeText}>
              {portalRoleLabels[role]}
            </Text>
          </View>
        </View>

        <View style={styles.heading}>
          <View style={styles.headingIcon}>
            <Icon color={colors.royalBlue} size={23} />
          </View>
          <Text style={styles.title}>{content.label}</Text>
          <Text style={styles.description}>{content.description}</Text>
        </View>

        {section === 'attendance' ? (
          <AttendanceHistoryContent role={role} />
        ) : role === 'student' && section === 'timetable' ? (
          <TimetableContent role="student" />
        ) : section === 'results' ? (
          <ExaminationResultsContent role={role} />
        ) : section === 'fees' || section === 'payment-history' ? (
          <FeeLedgerContent role={role} section={section} />
        ) : section === 'homework' ? (
          <LearningPortalContent role={role} />
        ) : (
          <>
            <View style={[cardSurface, styles.accountNotice]}>
              <Text style={styles.accountNoticeTitle}>Account section</Text>
              <Text style={styles.accountNoticeText}>
                This section is ready for its approved API integration and does
                not display mock school records.
              </Text>
            </View>

            <View style={styles.sectionHeader}>
              <View>
                <Text style={styles.sectionTitle}>{content.dataTitle}</Text>
                <Text style={styles.sectionSubtitle}>
                  {content.dataDescription}
                </Text>
              </View>
              <ChevronRight color={colors.textSecondary} size={18} />
            </View>

            <View style={styles.metrics}>
              {content.metrics.map((metric) => (
                <View key={metric} style={[cardSurface, styles.metricCard]}>
                  <Text style={styles.metricValue}>—</Text>
                  <Text style={styles.metricLabel}>{metric}</Text>
                  <Text style={styles.metricCaption}>After sign-in</Text>
                </View>
              ))}
            </View>

            <View style={[cardSurface, styles.emptyPanel]}>
              <View style={styles.emptyIcon}>
                <Icon color={colors.royalBlue} size={24} />
              </View>
              <Text style={styles.emptyTitle}>{content.emptyTitle}</Text>
              <Text style={styles.emptyDescription}>
                {content.emptyDescription}
              </Text>
            </View>
          </>
        )}

        <Pressable
          accessibilityRole="button"
          onPress={() => router.replace(dashboardRoutes[role])}
          style={({ pressed }) => [
            styles.secondaryButton,
            pressed ? styles.secondaryButtonPressed : null,
          ]}
        >
          <Text style={styles.secondaryButtonText}>Back to dashboard</Text>
        </Pressable>
      </ScrollView>
      <PortalTabBar role={role} section={section} />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.navy,
  },
  body: {
    flex: 1,
    backgroundColor: colors.background,
  },
  brand: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginLeft: spacing.md,
  },
  brandIcon: {
    width: 30,
    height: 30,
    borderRadius: radii.sm,
  },
  brandName: {
    color: colors.white,
    fontSize: 14,
    fontWeight: '800',
    letterSpacing: 1,
  },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
    paddingBottom: spacing.xxxl,
  },
  topBar: {
    minHeight: 58,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginHorizontal: -spacing.lg,
    marginTop: -spacing.xl,
    marginBottom: spacing.xl,
    paddingHorizontal: spacing.lg,
    backgroundColor: colors.navy,
  },
  backButton: {
    width: 42,
    height: 42,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radii.pill,
    backgroundColor: 'rgba(255,255,255,0.12)',
  },
  roleBadge: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radii.pill,
    backgroundColor: 'rgba(255,255,255,0.12)',
  },
  roleBadgeText: {
    color: colors.white,
    fontSize: 11,
    fontWeight: '700',
  },
  heading: {
    marginTop: spacing.xxl,
    marginBottom: spacing.xl,
  },
  headingIcon: {
    width: 48,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radii.md,
    backgroundColor: colors.blueTint,
    marginBottom: spacing.lg,
  },
  title: {
    color: colors.textPrimary,
    fontSize: 26,
    lineHeight: 32,
    fontWeight: '700',
  },
  description: {
    color: colors.textSecondary,
    fontSize: 14,
    lineHeight: 21,
    marginTop: spacing.sm,
  },
  accountNotice: {
    padding: spacing.lg,
    borderRadius: radii.lg,
    marginBottom: spacing.xxl,
  },
  accountNoticeTitle: {
    color: colors.navy,
    fontSize: 14,
    fontWeight: '700',
  },
  accountNoticeText: {
    color: colors.navy,
    fontSize: 12,
    lineHeight: 18,
    opacity: 0.85,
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
  sectionSubtitle: {
    color: colors.textSecondary,
    fontSize: 12,
    marginTop: spacing.xs,
  },
  metrics: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
    marginBottom: spacing.xxl,
  },
  metricCard: {
    width: '31%',
    minHeight: 92,
    flexGrow: 1,
    padding: spacing.md,
    borderRadius: radii.lg,
  },
  metricValue: {
    color: colors.navy,
    fontSize: 22,
    fontWeight: '700',
  },
  metricLabel: {
    color: colors.textPrimary,
    fontSize: 11,
    fontWeight: '600',
    marginTop: spacing.xs,
  },
  metricCaption: {
    color: colors.textSecondary,
    fontSize: 10,
    marginTop: spacing.xs,
  },
  emptyPanel: {
    flex: 1,
    minHeight: 220,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.xxl,
    borderRadius: radii.lg,
  },
  emptyIcon: {
    width: 52,
    height: 52,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radii.md,
    backgroundColor: colors.blueTint,
    marginBottom: spacing.lg,
  },
  emptyTitle: {
    color: colors.textPrimary,
    fontSize: 15,
    lineHeight: 21,
    fontWeight: '700',
    textAlign: 'center',
  },
  emptyDescription: {
    color: colors.textSecondary,
    fontSize: 12,
    lineHeight: 18,
    textAlign: 'center',
    marginTop: spacing.sm,
  },
  secondaryButton: {
    minHeight: 50,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radii.md,
    backgroundColor: colors.blueTint,
    marginTop: spacing.xl,
  },
  secondaryButtonPressed: {
    backgroundColor: colors.border,
  },
  secondaryButtonText: {
    color: colors.navy,
    fontSize: 14,
    fontWeight: '700',
  },
  invalidState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.xl,
  },
  primaryButton: {
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.xl,
    marginTop: spacing.xl,
    borderRadius: radii.md,
    backgroundColor: colors.navy,
  },
  primaryButtonText: {
    color: colors.white,
    fontSize: 14,
    fontWeight: '700',
  },
});
