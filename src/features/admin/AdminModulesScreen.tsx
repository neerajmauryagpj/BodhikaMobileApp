import { router } from 'expo-router';
import {
  BookOpen,
  Building2,
  BriefcaseBusiness,
  CalendarDays,
  ChevronLeft,
  ClipboardCheck,
  GraduationCap,
  Megaphone,
  Settings,
  UsersRound,
  WalletCards,
} from 'lucide-react-native';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AdminTabBar } from '@/features/admin/AdminTabBar';
import { cardSurface, iconTones } from '@/design-system/card-style';
import { colors, radii, spacing } from '@/design-system/tokens';
import { schoolSetupModules } from '@/features/school-setup/school-setup-modules';

const moduleGroups = [
  {
    title: 'School Setup',
    icon: Settings,
    modules: schoolSetupModules.map(({ label }) => label),
  },
  {
    title: 'Academic',
    icon: GraduationCap,
    modules: ['Students', 'Staff', 'Timetable', 'Attendance', 'Examination'],
  },
  {
    title: 'HR Setup',
    icon: BriefcaseBusiness,
    modules: ['Departments', 'Designations', 'Leave Requests', 'Payroll'],
  },
  {
    title: 'Finance',
    icon: WalletCards,
    modules: ['Fee Payments', 'Fee Structure', 'Fee Category'],
  },
  {
    title: 'Learning',
    icon: BookOpen,
    modules: ['Homework', 'Lesson Plans', 'Syllabus', 'Online Classes'],
  },
  {
    title: 'Admissions',
    icon: ClipboardCheck,
    modules: ['Inquiries', 'Visitors'],
  },
  {
    title: 'Facilities',
    icon: CalendarDays,
    modules: ['Library', 'Transport', 'Hostel', 'Inventory'],
  },
] as const;

const academicModules = [
  { type: 'directory', resource: 'students', label: 'Students', icon: GraduationCap },
  { type: 'directory', resource: 'staff', label: 'Staff', icon: UsersRound },
  { type: 'route', route: '/timetable', label: 'Timetable', icon: CalendarDays },
  { type: 'route', route: '/school-attendance', label: 'Attendance', icon: ClipboardCheck },
  { type: 'route', route: '/exams', label: 'Examination', icon: GraduationCap },
] as const;

const hrSetupModules = [
  { type: 'resource' as const, resource: 'departments', label: 'Departments', icon: Building2 },
  { type: 'resource' as const, resource: 'designations', label: 'Designations', icon: BriefcaseBusiness },
  { type: 'route' as const, route: '/hr-operations/leaves', label: 'Leave Requests', icon: CalendarDays },
  { type: 'route' as const, route: '/hr-operations/payroll', label: 'Payroll', icon: WalletCards },
] as const;

const financeModules = [
  { label: 'Fee Payments', icon: WalletCards, tab: 'payments' },
  { label: 'Fee Structure', icon: ClipboardCheck, tab: 'structures' },
  { label: 'Fee Category', icon: Building2, tab: 'categories' },
] as const;

const learningModules = [
  { label: 'Homework', icon: ClipboardCheck },
  { label: 'Lesson Plans', icon: BookOpen },
  { label: 'Syllabus', icon: GraduationCap },
] as const;

export function AdminModulesScreen() {
  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={styles.safeArea}>
      <StatusBar style="light" />
      <View style={styles.header}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Back to admin dashboard"
          onPress={() => router.replace('/dashboard')}
          style={styles.backButton}
        >
          <ChevronLeft color={colors.white} size={22} />
        </Pressable>
        <View>
          <Text style={styles.headerEyebrow}>SCHOOL ADMIN</Text>
          <Text style={styles.headerTitle}>Manage Modules</Text>
        </View>
      </View>

      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        {moduleGroups.map(({ title, icon: Icon, modules }, groupIndex) => {
          const tone = iconTones[groupIndex % iconTones.length];
          const isSchoolSetup = title === 'School Setup';
          const isAcademic = title === 'Academic';
          const isHrSetup = title === 'HR Setup';
          const isFinance = title === 'Finance';
          const isLearning = title === 'Learning';

          return (
            <View key={title} style={[cardSurface, styles.groupCard]}>
              <View style={styles.groupHeader}>
                <View
                  style={[
                    styles.groupIcon,
                    { backgroundColor: tone.backgroundColor },
                  ]}
                >
                  <Icon color={tone.color} size={19} />
                </View>
                <Text style={styles.groupTitle}>{title}</Text>
                <Text style={styles.moduleCount}>{modules.length}</Text>
              </View>
              {isSchoolSetup ? (
                <View style={styles.moduleGrid}>
                  {schoolSetupModules.map(({ resource, label, icon: ModuleIcon }, index) => {
                    const moduleTone = iconTones[index % iconTones.length];

                    return (
                      <Pressable
                        key={label}
                        accessibilityLabel={`Open ${label}`}
                        accessibilityRole="button"
                        onPress={() =>
                          router.push({
                            pathname: '/school-setup/[resource]',
                            params: { resource },
                          })
                        }
                        style={({ pressed }) => [
                          styles.moduleTile,
                          pressed ? styles.moduleTilePressed : null,
                        ]}
                      >
                        <View
                          style={[
                            styles.moduleTileIcon,
                            { backgroundColor: moduleTone.backgroundColor },
                          ]}
                        >
                          <ModuleIcon color={moduleTone.color} size={21} />
                        </View>
                        <Text style={styles.moduleTileName}>{label}</Text>
                      </Pressable>
                    );
                  })}
                </View>
              ) : isHrSetup ? (
                <>
                  <View style={styles.moduleGrid}>
                    {hrSetupModules.map((module, index) => {
                      const { label, icon: ModuleIcon } = module;
                      const moduleTone = iconTones[index % iconTones.length];

                      return (
                        <Pressable
                          key={label}
                          accessibilityLabel={`Open ${label}`}
                          accessibilityRole="button"
                          onPress={() =>
                            module.type === 'resource'
                              ? router.push({
                                  pathname: '/hr-setup/[resource]',
                                  params: { resource: module.resource },
                                })
                              : router.push(module.route)
                          }
                          style={({ pressed }) => [
                            styles.moduleTile,
                            pressed ? styles.moduleTilePressed : null,
                          ]}
                        >
                          <View
                            style={[
                              styles.moduleTileIcon,
                              { backgroundColor: moduleTone.backgroundColor },
                            ]}
                          >
                            <ModuleIcon color={moduleTone.color} size={21} />
                          </View>
                          <Text style={styles.moduleTileName}>{label}</Text>
                        </Pressable>
                      );
                    })}
                  </View>
                  <View style={styles.moduleList}>
                    {modules
                      .filter((module) => !hrSetupModules.some((item) => item.label === module))
                      .map((module, index, remainingModules) => (
                        <View
                          key={module}
                          style={[
                            styles.moduleRow,
                            index === remainingModules.length - 1 ? styles.lastModuleRow : null,
                          ]}
                        >
                          <View style={styles.moduleMarker} />
                          <Text style={styles.moduleName}>{module}</Text>
                        </View>
                      ))}
                  </View>
                </>
              ) : isFinance ? (
                <View style={styles.moduleGrid}>
                  {financeModules.map(({ label, icon: ModuleIcon, tab }, index) => {
                    const moduleTone = iconTones[index % iconTones.length];

                    return (
                      <Pressable
                        key={label}
                        accessibilityLabel={`Open ${label}`}
                        accessibilityRole="button"
                        onPress={() => router.push({ pathname: '/finance', params: { tab } })}
                        style={({ pressed }) => [
                          styles.moduleTile,
                          pressed ? styles.moduleTilePressed : null,
                        ]}
                      >
                        <View
                          style={[
                            styles.moduleTileIcon,
                            { backgroundColor: moduleTone.backgroundColor },
                          ]}
                        >
                          <ModuleIcon color={moduleTone.color} size={21} />
                        </View>
                        <Text style={styles.moduleTileName}>{label}</Text>
                      </Pressable>
                    );
                  })}
                </View>
              ) : isLearning ? (
                <>
                  <View style={styles.moduleGrid}>
                    {learningModules.map(({ label, icon: ModuleIcon }, index) => {
                      const moduleTone = iconTones[index % iconTones.length];

                      return (
                        <Pressable
                          key={label}
                          accessibilityLabel={`Open ${label}`}
                          accessibilityRole="button"
                          onPress={() => router.push('/learning')}
                          style={({ pressed }) => [
                            styles.moduleTile,
                            pressed ? styles.moduleTilePressed : null,
                          ]}
                        >
                          <View
                            style={[
                              styles.moduleTileIcon,
                              { backgroundColor: moduleTone.backgroundColor },
                            ]}
                          >
                            <ModuleIcon color={moduleTone.color} size={21} />
                          </View>
                          <Text style={styles.moduleTileName}>{label}</Text>
                        </Pressable>
                      );
                    })}
                  </View>
                  <View style={styles.moduleList}>
                    {modules
                      .filter((module) => !learningModules.some((item) => item.label === module))
                      .map((module, index, remainingModules) => (
                        <View
                          key={module}
                          style={[
                            styles.moduleRow,
                            index === remainingModules.length - 1 ? styles.lastModuleRow : null,
                          ]}
                        >
                          <View style={styles.moduleMarker} />
                          <Text style={styles.moduleName}>{module}</Text>
                        </View>
                      ))}
                  </View>
                </>
              ) : isAcademic ? (
                <>
                  <View style={styles.moduleGrid}>
                    {academicModules.map((module, index) => {
                      const { label, icon: ModuleIcon } = module;
                      const moduleTone = iconTones[index % iconTones.length];

                      return (
                        <Pressable
                          key={label}
                          accessibilityLabel={`Open ${label}`}
                          accessibilityRole="button"
                          onPress={() =>
                            module.type === 'directory'
                              ? router.push({
                                  pathname: '/school-directory/[resource]',
                                  params: { resource: module.resource },
                                })
                              : router.push(module.route)
                          }
                          style={({ pressed }) => [
                            styles.moduleTile,
                            pressed ? styles.moduleTilePressed : null,
                          ]}
                        >
                          <View
                            style={[
                              styles.moduleTileIcon,
                              { backgroundColor: moduleTone.backgroundColor },
                            ]}
                          >
                            <ModuleIcon color={moduleTone.color} size={21} />
                          </View>
                          <Text style={styles.moduleTileName}>{label}</Text>
                        </Pressable>
                      );
                    })}
                  </View>
                  <View style={styles.moduleList}>
                    {modules
                      .filter(
                        (module) =>
                          !academicModules.some((academicModule) => academicModule.label === module),
                      )
                      .map((module, index, remainingModules) => (
                        <View
                          key={module}
                          style={[
                            styles.moduleRow,
                            index === remainingModules.length - 1 ? styles.lastModuleRow : null,
                          ]}
                        >
                          <View style={styles.moduleMarker} />
                          <Text style={styles.moduleName}>{module}</Text>
                        </View>
                      ))}
                  </View>
                </>
              ) : (
                <View style={styles.moduleList}>
                  {modules.map((module, index) => (
                    <View
                      key={module}
                      style={[
                        styles.moduleRow,
                        index === modules.length - 1 ? styles.lastModuleRow : null,
                      ]}
                    >
                      <View style={styles.moduleMarker} />
                      <Text style={styles.moduleName}>{module}</Text>
                    </View>
                  ))}
                </View>
              )}
            </View>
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
    minHeight: 86,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    backgroundColor: colors.navy,
  },
  backButton: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radii.pill,
    backgroundColor: 'rgba(255,255,255,0.12)',
  },
  headerEyebrow: {
    color: colors.white,
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 1,
    opacity: 0.75,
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
    backgroundColor: colors.background,
  },
  groupCard: {
    paddingHorizontal: spacing.md,
    paddingTop: spacing.md,
  },
  groupHeader: {
    minHeight: 42,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingBottom: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: '#EEF2F6',
  },
  groupIcon: {
    width: 34,
    height: 34,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radii.sm,
  },
  groupTitle: {
    flex: 1,
    color: colors.textPrimary,
    fontSize: 15,
    fontWeight: '700',
  },
  moduleCount: {
    minWidth: 24,
    color: colors.textSecondary,
    fontSize: 14,
    fontWeight: '600',
    textAlign: 'center',
  },
  moduleList: {
    paddingLeft: spacing.xs,
  },
  moduleGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: spacing.sm,
    paddingTop: spacing.md,
    paddingBottom: spacing.sm,
  },
  moduleTile: {
    width: '31%',
    minHeight: 104,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    padding: spacing.sm,
    borderWidth: 1,
    borderColor: '#E1E9F2',
    borderRadius: radii.md,
    backgroundColor: colors.white,
  },
  moduleTilePressed: {
    borderColor: colors.royalBlue,
    backgroundColor: colors.blueTint,
  },
  moduleTileIcon: {
    width: 42,
    height: 42,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radii.md,
  },
  moduleTileName: {
    color: colors.textPrimary,
    fontSize: 13,
    fontWeight: '600',
    textAlign: 'center',
  },
  moduleRow: {
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: '#F0F3F7',
  },
  lastModuleRow: {
    borderBottomWidth: 0,
  },
  moduleMarker: {
    width: 7,
    height: 7,
    borderRadius: radii.pill,
    backgroundColor: colors.royalBlue,
  },
  moduleName: {
    flex: 1,
    color: colors.textPrimary,
    fontSize: 13,
    fontWeight: '500',
  },
});
