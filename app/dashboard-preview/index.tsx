import { router } from 'expo-router';
import { ArrowRight, GraduationCap, ShieldCheck, UserRound, UsersRound } from 'lucide-react-native';
import {
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors, radii, spacing } from '@/design-system/tokens';

const previews = [
  {
    role: 'parent',
    title: 'Parent',
    description: 'Linked children, attendance, fees, and school notices.',
    icon: UsersRound,
  },
  {
    role: 'student',
    title: 'Student',
    description: 'Timetable, homework, results, and attendance.',
    icon: GraduationCap,
  },
  {
    role: 'teacher',
    title: 'Teacher',
    description: 'Assigned classes, attendance, homework, and marks.',
    icon: UserRound,
  },
  {
    role: 'school-admin',
    title: 'School Admin',
    description: 'School overview, people, fees, and reports.',
    icon: ShieldCheck,
  },
] as const;

const previewRoutes = {
  parent: '/dashboard-preview/parent',
  student: '/dashboard-preview/student',
  teacher: '/dashboard-preview/teacher',
  'school-admin': '/dashboard-preview/school-admin',
} as const;

export default function DashboardPreviewIndex() {
  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView contentContainerStyle={styles.content}>
        <Image
          accessibilityLabel="BODHIKA School Management Software"
          resizeMode="contain"
          source={require('../../assets/brand/primary_logo.png')}
          style={styles.logo}
        />
        <View style={styles.previewPill}>
          <Text style={styles.previewPillText}>SCREEN PREVIEWS</Text>
        </View>
        <Text style={styles.title}>Explore dashboards</Text>
        <Text style={styles.description}>
          Choose a role to preview its layout. These screens contain no school
          account data and do not grant access to any account.
        </Text>

        <View style={styles.cards}>
          {previews.map((preview) => {
            const Icon = preview.icon;

            return (
              <Pressable
                key={preview.role}
                accessibilityRole="button"
                onPress={() => router.push(previewRoutes[preview.role])}
                style={({ pressed }) => [
                  styles.card,
                  pressed ? styles.cardPressed : null,
                ]}
              >
                <View style={styles.cardIcon}>
                  <Icon color={colors.royalBlue} size={21} />
                </View>
                <View style={styles.cardCopy}>
                  <Text style={styles.cardTitle}>{preview.title}</Text>
                  <Text style={styles.cardDescription}>
                    {preview.description}
                  </Text>
                </View>
                <ArrowRight color={colors.textSecondary} size={18} />
              </Pressable>
            );
          })}
        </View>

        <Text style={styles.footer}>
          Role access will be determined by the authenticated account once API
          sign-in is implemented.
        </Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    flexGrow: 1,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.xxxl,
    paddingBottom: spacing.xxl,
  },
  logo: {
    width: 220,
    height: 82,
    alignSelf: 'center',
    marginBottom: spacing.xl,
  },
  previewPill: {
    alignSelf: 'flex-start',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radii.pill,
    backgroundColor: colors.orangeTint,
  },
  previewPillText: {
    color: colors.navy,
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.8,
  },
  title: {
    color: colors.textPrimary,
    fontSize: 28,
    lineHeight: 34,
    fontWeight: '700',
    marginTop: spacing.lg,
  },
  description: {
    color: colors.textSecondary,
    fontSize: 14,
    lineHeight: 21,
    marginTop: spacing.sm,
  },
  cards: {
    gap: spacing.md,
    marginTop: spacing.xl,
  },
  card: {
    minHeight: 88,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.md,
    borderRadius: radii.md,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.border,
  },
  cardPressed: {
    borderColor: colors.royalBlue,
    backgroundColor: colors.blueTint,
  },
  cardIcon: {
    width: 42,
    height: 42,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radii.md,
    backgroundColor: colors.blueTint,
  },
  cardCopy: {
    flex: 1,
  },
  cardTitle: {
    color: colors.textPrimary,
    fontSize: 15,
    fontWeight: '700',
  },
  cardDescription: {
    color: colors.textSecondary,
    fontSize: 11,
    lineHeight: 16,
    marginTop: spacing.xs,
  },
  footer: {
    color: colors.textSecondary,
    fontSize: 12,
    lineHeight: 18,
    textAlign: 'center',
    marginTop: 'auto',
    paddingTop: spacing.xxl,
  },
});
