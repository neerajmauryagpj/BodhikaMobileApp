import { router } from 'expo-router';
import {
  BriefcaseBusiness,
  ChartNoAxesCombined,
  House,
  UserRound,
} from 'lucide-react-native';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, spacing } from '@/design-system/tokens';

const tabs = [
  { key: 'home', label: 'Home', icon: House, route: '/dashboard' },
  { key: 'manage', label: 'Manage', icon: BriefcaseBusiness, route: '/admin-modules' },
  { key: 'reports', label: 'Reports', icon: ChartNoAxesCombined },
  { key: 'profile', label: 'Profile', icon: UserRound, route: '/profile' },
] as const;

export function AdminTabBar({
  activeTab,
}: {
  activeTab: 'home' | 'manage' | 'profile';
}) {
  const insets = useSafeAreaInsets();

  return (
    <View accessibilityRole="tablist" style={styles.tabBar}>
      <View style={styles.tabsRow}>
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.key;
          const isAvailable = 'route' in tab;

          return (
            <Pressable
              key={tab.key}
              accessibilityRole="tab"
              accessibilityState={{ selected: isActive, disabled: !isAvailable }}
              disabled={!isAvailable}
              onPress={() => {
                if (isAvailable) router.replace(tab.route);
              }}
              style={styles.tab}
            >
              <Icon
                color={isActive ? colors.royalBlue : colors.textSecondary}
                size={24}
                strokeWidth={isActive ? 2.5 : 2}
              />
              <Text style={[styles.label, isActive ? styles.activeLabel : null]}>
                {tab.label}
              </Text>
            </Pressable>
          );
        })}
      </View>
      <View style={[styles.safeAreaSpacer, { height: insets.bottom }]} />
    </View>
  );
}

const styles = StyleSheet.create({
  tabBar: {
    borderTopWidth: 1,
    borderTopColor: colors.border,
    backgroundColor: colors.white,
  },
  tabsRow: {
    minHeight: 72,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.sm,
  },
  safeAreaSpacer: {
    backgroundColor: colors.white,
  },
  tab: {
    minWidth: 72,
    minHeight: 56,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
  },
  label: {
    color: colors.textSecondary,
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '500',
  },
  activeLabel: {
    color: colors.royalBlue,
    fontWeight: '700',
  },
});
