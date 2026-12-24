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
  { key: 'home', label: 'Home', icon: House, route: '/dashboard-preview/school-admin' },
  { key: 'manage', label: 'Manage', icon: BriefcaseBusiness, route: '/admin-modules' },
  { key: 'reports', label: 'Reports', icon: ChartNoAxesCombined },
  { key: 'profile', label: 'Profile', icon: UserRound },
] as const;

export function AdminTabBar({ activeTab }: { activeTab: 'home' | 'manage' }) {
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
              size={20}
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
    color: colors.royalBlue,
    fontWeight: '700',
  },
});
