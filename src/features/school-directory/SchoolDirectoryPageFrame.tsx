import type { PropsWithChildren } from 'react';
import { router } from 'expo-router';
import { ChevronLeft } from 'lucide-react-native';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AdminTabBar } from '@/features/admin/AdminTabBar';
import { colors, radii, spacing } from '@/design-system/tokens';
import { useAuthStore } from '@/stores/auth-store';

interface SchoolDirectoryPageFrameProps extends PropsWithChildren {
  title: string;
  backAction?: () => void;
}

export function SchoolDirectoryPageFrame({
  title,
  backAction,
  children,
}: SchoolDirectoryPageFrameProps) {
  const role = useAuthStore((state) => state.user?.role);
  const showAdminTabBar = role === 'school-admin' || role === 'principal';

  return (
    <SafeAreaView edges={['top']} style={styles.safeArea}>
      <StatusBar style="light" />
      <View style={styles.header}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Go back"
          onPress={backAction ?? (() => router.back())}
          style={styles.backButton}
        >
          <ChevronLeft color={colors.white} size={22} />
        </Pressable>
        <Text numberOfLines={1} style={styles.title}>
          {title}
        </Text>
      </View>
      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {children}
      </ScrollView>
      {showAdminTabBar ? <AdminTabBar activeTab="manage" /> : null}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.navy,
  },
  header: {
    minHeight: 66,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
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
  title: {
    flex: 1,
    color: colors.white,
    fontSize: 19,
    fontWeight: '700',
  },
  content: {
    flexGrow: 1,
    gap: spacing.md,
    padding: spacing.lg,
    paddingBottom: spacing.xxl,
    backgroundColor: colors.background,
  },
});
