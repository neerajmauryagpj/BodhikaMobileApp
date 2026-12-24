import { router } from 'expo-router';
import {
  CalendarDays,
  ChevronLeft,
} from 'lucide-react-native';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AdminTabBar } from '@/features/admin/AdminTabBar';
import { cardSurface, iconTones } from '@/design-system/card-style';
import { colors, radii, spacing } from '@/design-system/tokens';
import { schoolSetupModules } from '@/features/school-setup/school-setup-modules';

export function SchoolSetupDashboardScreen() {
  return (
    <SafeAreaView edges={['top']} style={styles.safeArea}>
      <StatusBar style="light" />
      <View style={styles.header}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Back to modules"
          onPress={() => router.replace('/admin-modules')}
          style={styles.backButton}
        >
          <ChevronLeft color={colors.white} size={22} />
        </Pressable>
        <View style={styles.headerText}>
          <Text style={styles.eyebrow}>SCHOOL CONFIGURATION</Text>
          <Text style={styles.headerTitle}>School Setup</Text>
        </View>
        <CalendarDays color={colors.white} size={22} />
      </View>

      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.intro}>
          <Text style={styles.introTitle}>Foundations for learning</Text>
          <Text style={styles.introText}>
            Manage the classes, sections, subjects, schedules, and holidays used
            across your school.
          </Text>
        </View>

        {schoolSetupModules.map(({ resource, label, summary, icon: Icon }, index) => {
          const tone = iconTones[index % iconTones.length];

          return (
            <Pressable
              key={resource}
              accessibilityRole="button"
              onPress={() =>
                router.push({
                  pathname: '/school-setup/[resource]',
                  params: { resource },
                })
              }
              style={({ pressed }) => [
                cardSurface,
                styles.moduleCard,
                pressed ? styles.moduleCardPressed : null,
              ]}
            >
              <View
                style={[
                  styles.moduleIcon,
                  { backgroundColor: tone.backgroundColor },
                ]}
              >
                <Icon color={tone.color} size={22} />
              </View>
              <View style={styles.moduleCopy}>
                <Text style={styles.moduleTitle}>{label}</Text>
                <Text style={styles.moduleSummary}>{summary}</Text>
              </View>
              <Text style={styles.arrow}>›</Text>
            </Pressable>
          );
        })}
      </ScrollView>

      <AdminTabBar activeTab="manage" />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.navy,
  },
  header: {
    minHeight: 82,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    backgroundColor: colors.navy,
  },
  headerText: {
    flex: 1,
  },
  backButton: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radii.pill,
    backgroundColor: 'rgba(255,255,255,0.12)',
  },
  eyebrow: {
    color: colors.white,
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.9,
    opacity: 0.72,
  },
  headerTitle: {
    color: colors.white,
    fontSize: 20,
    fontWeight: '700',
    marginTop: 2,
  },
  content: {
    flexGrow: 1,
    gap: spacing.md,
    padding: spacing.lg,
    paddingBottom: spacing.xxl,
    backgroundColor: colors.background,
  },
  intro: {
    paddingTop: spacing.sm,
    paddingBottom: spacing.xs,
  },
  introTitle: {
    color: colors.textPrimary,
    fontSize: 21,
    fontWeight: '700',
  },
  introText: {
    color: colors.textSecondary,
    fontSize: 13,
    lineHeight: 19,
    marginTop: spacing.xs,
  },
  moduleCard: {
    minHeight: 82,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.md,
  },
  moduleCardPressed: {
    borderColor: colors.royalBlue,
    backgroundColor: colors.blueTint,
  },
  moduleIcon: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radii.md,
  },
  moduleCopy: {
    flex: 1,
    gap: 3,
  },
  moduleTitle: {
    color: colors.textPrimary,
    fontSize: 15,
    fontWeight: '700',
  },
  moduleSummary: {
    color: colors.textSecondary,
    fontSize: 11,
  },
  arrow: {
    color: colors.textSecondary,
    fontSize: 25,
    fontWeight: '300',
  },
});
