import { router } from 'expo-router';
import { GraduationCap } from 'lucide-react-native';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import {
  Image,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors, radii, spacing } from '@/design-system/tokens';
import { authApi } from '@/core/api/auth-api';
import { secureTokenStorage } from '@/core/storage/secure-token';
import { useAuthStore } from '@/stores/auth-store';

export default function SplashScreen() {
  useEffect(() => {
    let cancelled = false;

    const restoreSession = async () => {
      useAuthStore.getState().setRestoring(true);
      await new Promise((resolve) => setTimeout(resolve, 800));

      try {
        const token = await secureTokenStorage.get();
        if (!token) {
          if (!cancelled) router.replace('/login');
          return;
        }

        const user = await authApi.me();
        if (cancelled) return;
        useAuthStore.getState().setUser(user);

        const roleRoutes: Record<string, string> = {
          parent: '/dashboard-preview/parent',
          student: '/dashboard-preview/student',
          teacher: '/dashboard-preview/teacher',
          'school-admin': '/dashboard-preview/school-admin',
          principal: '/dashboard-preview/school-admin',
        };
        router.replace(roleRoutes[user.role] ?? '/dashboard-preview');
      } catch {
        await secureTokenStorage.clear();
        useAuthStore.getState().clearUser();
        if (!cancelled) router.replace('/login');
      } finally {
        if (!cancelled) useAuthStore.getState().setRestoring(false);
      }
    };

    void restoreSession();
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar style="light" />
      <View style={styles.content}>
        <View style={styles.logoCard}>
          <Image
            accessibilityLabel="BODHIKA School Management Software"
            resizeMode="contain"
            source={require('../assets/brand/primary_logo.png')}
            style={styles.logo}
          />
        </View>
        <View style={styles.illustration}>
          <View style={styles.sun} />
          <View style={styles.school}>
            <GraduationCap color={colors.saffron} size={66} strokeWidth={1.6} />
            <Text style={styles.schoolName}>LEARN. GROW. ACHIEVE.</Text>
          </View>
          <View style={styles.ground} />
        </View>
        <View style={styles.footer}>
          <Text style={styles.tagline}>Every school day, connected.</Text>
          <Text style={styles.loading}>School Management Software</Text>
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.navy,
  },
  content: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.xxxl,
    paddingBottom: spacing.xxl,
    overflow: 'hidden',
  },
  logoCard: {
    alignItems: 'center',
    justifyContent: 'center',
    width: '100%',
    maxWidth: 320,
    height: 112,
    borderRadius: radii.lg,
    backgroundColor: colors.white,
    paddingHorizontal: spacing.md,
  },
  logo: {
    width: '100%',
    height: 90,
  },
  illustration: {
    width: '100%',
    maxWidth: 340,
    height: 250,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    borderRadius: 120,
    backgroundColor: '#D8ECF8',
  },
  sun: {
    position: 'absolute',
    top: 28,
    right: 46,
    width: 42,
    height: 42,
    borderRadius: radii.pill,
    backgroundColor: '#FFD36A',
  },
  school: {
    width: 190,
    height: 150,
    alignItems: 'center',
    justifyContent: 'center',
    borderTopLeftRadius: 72,
    borderTopRightRadius: 72,
    borderBottomLeftRadius: radii.md,
    borderBottomRightRadius: radii.md,
    backgroundColor: colors.white,
    borderBottomWidth: 12,
    borderBottomColor: colors.saffron,
    zIndex: 1,
  },
  schoolName: {
    color: colors.navy,
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.6,
    marginTop: spacing.sm,
  },
  ground: {
    position: 'absolute',
    bottom: 20,
    width: '115%',
    height: 42,
    borderRadius: radii.pill,
    backgroundColor: colors.royalBlue,
    transform: [{ rotate: '-5deg' }],
  },
  footer: {
    alignItems: 'center',
    gap: spacing.sm,
  },
  tagline: {
    color: colors.white,
    fontSize: 20,
    fontWeight: '700',
    textAlign: 'center',
  },
  loading: {
    color: colors.white,
    fontSize: 12,
    opacity: 0.75,
  },
});
