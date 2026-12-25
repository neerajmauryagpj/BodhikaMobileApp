import { router } from 'expo-router';
import {
  BookOpen,
  House,
  UserRound,
  WalletCards,
} from 'lucide-react-native';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { PortalRole, PortalSection } from '@/features/portal/portal-content';
import { colors, spacing } from '@/design-system/tokens';

type TabKey = 'home' | 'academics' | 'payments' | 'profile';

const tabs: { key: TabKey; label: string; icon: typeof House }[] = [
  { key: 'home', label: 'Home', icon: House },
  { key: 'academics', label: 'Academics', icon: BookOpen },
  { key: 'payments', label: 'Payments', icon: WalletCards },
  { key: 'profile', label: 'Profile', icon: UserRound },
];

const dashboardRoutes: Record<PortalRole, string> = {
  parent: '/dashboard-preview/parent',
  student: '/dashboard-preview/student',
};

function getActiveTab(section?: PortalSection): TabKey {
  if (!section) return 'home';
  if (section === 'profile') return 'profile';
  if (section === 'fees' || section === 'payment-history') return 'payments';
  if (
    section === 'timetable' ||
    section === 'homework' ||
    section === 'results'
  ) {
    return 'academics';
  }
  return 'home';
}

function navigateToTab(role: PortalRole, tab: TabKey) {
  if (tab === 'home') {
    router.replace(dashboardRoutes[role]);
    return;
  }

  if (tab === 'profile') {
    router.replace('/profile');
    return;
  }

  const sectionByTab: Record<'academics' | 'payments', PortalSection> = {
    academics: 'timetable',
    payments: 'fees',
  };

  router.replace({
    pathname: '/portal-preview',
    params: { role, section: sectionByTab[tab] },
  });
}

export function PortalTabBar({
  role,
  section,
}: {
  role: PortalRole;
  section?: PortalSection;
}) {
  const activeTab = getActiveTab(section);
  const insets = useSafeAreaInsets();

  return (
    <View
      accessibilityRole="tablist"
      style={[
        styles.tabBar,
        { paddingBottom: Math.max(insets.bottom, spacing.xs) },
      ]}
    >
      {tabs.map((tab) => {
        const Icon = tab.icon;
        const isActive = activeTab === tab.key;

        return (
          <Pressable
            key={tab.key}
            accessibilityRole="tab"
            accessibilityState={{ selected: isActive }}
            onPress={() => navigateToTab(role, tab.key)}
            style={styles.tab}
          >
            <Icon
              color={isActive ? colors.saffron : colors.textSecondary}
              size={19}
              strokeWidth={isActive ? 2.5 : 2}
            />
            <Text style={[styles.label, isActive ? styles.activeLabel : null]}>
              {tab.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  tabBar: {
    minHeight: 62,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    paddingHorizontal: spacing.sm,
    paddingTop: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    backgroundColor: colors.white,
  },
  tab: {
    minWidth: 64,
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
  },
  label: {
    color: colors.textSecondary,
    fontSize: 10,
    fontWeight: '500',
  },
  activeLabel: {
    color: colors.saffron,
    fontWeight: '700',
  },
});
