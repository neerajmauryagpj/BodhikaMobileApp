import { zodResolver } from '@hookform/resolvers/zod';
import { router } from 'expo-router';
import {
  Eye,
  EyeOff,
  GraduationCap,
  LockKeyhole,
  Mail,
  ShieldCheck,
  UserRound,
  UsersRound,
  type LucideIcon,
} from 'lucide-react-native';
import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import {
  Image,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { z } from 'zod';
import { colors, radii, spacing } from '@/design-system/tokens';

const loginSchema = z.object({
  email: z.string().trim().email('Enter a valid email address.'),
  password: z.string().min(1, 'Enter your password.'),
});

type LoginValues = z.infer<typeof loginSchema>;

const previewRoles = [
  { label: 'Parent', path: '/dashboard-preview/parent', icon: UsersRound },
  { label: 'Student', path: '/dashboard-preview/student', icon: GraduationCap },
  { label: 'Teacher', path: '/dashboard-preview/teacher', icon: UserRound },
  { label: 'Admin', path: '/dashboard-preview/school-admin', icon: ShieldCheck },
] as const;

export default function LoginScreen() {
  const [passwordVisible, setPasswordVisible] = useState(false);
  const [apiMessage, setApiMessage] = useState<string | null>(null);
  const {
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '' },
  });

  const submitLogin = handleSubmit(() => {
    setApiMessage(
      'Sign-in is not connected yet. It will be enabled when the approved mobile API is available.',
    );
  });

  return (
    <SafeAreaView style={styles.safeArea}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.flex}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.header}>
            <Image
              accessibilityLabel="BODHIKA School Management Software"
              resizeMode="contain"
              source={require('../assets/brand/primary_logo.png')}
              style={styles.logo}
            />
          </View>

          <View style={styles.formHeader}>
            <Text style={styles.title}>Sign in</Text>
            <Text style={styles.subtitle}>
              Access your school account
            </Text>
          </View>

          <View style={styles.form}>
            <Controller
              control={control}
              name="email"
              render={({ field: { onBlur, onChange, value } }) => (
                <View style={styles.fieldGroup}>
                  <Text style={styles.label}>Email address</Text>
                  <View
                    style={[
                      styles.inputShell,
                      errors.email ? styles.inputShellError : null,
                    ]}
                  >
                    <Mail color={colors.textSecondary} size={19} />
                    <TextInput
                      accessibilityLabel="Email address"
                      autoCapitalize="none"
                      autoComplete="email"
                      autoCorrect={false}
                      keyboardType="email-address"
                      onBlur={onBlur}
                      onChangeText={(text) => {
                        setApiMessage(null);
                        onChange(text);
                      }}
                      placeholder="you@school.com"
                      placeholderTextColor={colors.placeholder}
                      returnKeyType="next"
                      style={styles.input}
                      textContentType="emailAddress"
                      value={value}
                    />
                  </View>
                  {errors.email ? (
                    <Text accessibilityRole="alert" style={styles.fieldError}>
                      {errors.email.message}
                    </Text>
                  ) : null}
                </View>
              )}
            />

            <Controller
              control={control}
              name="password"
              render={({ field: { onBlur, onChange, value } }) => (
                <View style={styles.fieldGroup}>
                  <View style={styles.passwordLabelRow}>
                    <Text style={styles.label}>Password</Text>
                    <Pressable
                      accessibilityRole="link"
                      onPress={() => router.push('/forgot-password')}
                    >
                      <Text style={styles.forgotLink}>Forgot password?</Text>
                    </Pressable>
                  </View>
                  <View
                    style={[
                      styles.inputShell,
                      errors.password ? styles.inputShellError : null,
                    ]}
                  >
                    <LockKeyhole color={colors.textSecondary} size={19} />
                    <TextInput
                      accessibilityLabel="Password"
                      autoCapitalize="none"
                      autoComplete="current-password"
                      onBlur={onBlur}
                      onChangeText={(text) => {
                        setApiMessage(null);
                        onChange(text);
                      }}
                      onSubmitEditing={() => void submitLogin()}
                      placeholder="Enter your password"
                      placeholderTextColor={colors.placeholder}
                      returnKeyType="done"
                      secureTextEntry={!passwordVisible}
                      style={styles.input}
                      textContentType="password"
                      value={value}
                    />
                    <Pressable
                      accessibilityLabel={
                        passwordVisible ? 'Hide password' : 'Show password'
                      }
                      accessibilityRole="button"
                      hitSlop={8}
                      onPress={() => setPasswordVisible((visible) => !visible)}
                    >
                      {passwordVisible ? (
                        <EyeOff color={colors.textSecondary} size={19} />
                      ) : (
                        <Eye color={colors.textSecondary} size={19} />
                      )}
                    </Pressable>
                  </View>
                  {errors.password ? (
                    <Text accessibilityRole="alert" style={styles.fieldError}>
                      {errors.password.message}
                    </Text>
                  ) : null}
                </View>
              )}
            />

            {apiMessage ? (
              <View accessibilityRole="alert" style={styles.infoBox}>
                <Text style={styles.infoText}>{apiMessage}</Text>
              </View>
            ) : null}

            <Pressable
              accessibilityRole="button"
              disabled={isSubmitting}
              onPress={() => void submitLogin()}
              style={({ pressed }) => [
                styles.submitButton,
                pressed ? styles.submitButtonPressed : null,
                isSubmitting ? styles.submitButtonDisabled : null,
              ]}
            >
              <Text style={styles.submitButtonText}>Sign in</Text>
            </Pressable>
          </View>

          <View style={styles.footer}>
            <View style={styles.footerRule} />
            <Text style={styles.footerText}>
              Preview dashboards
            </Text>
            <View style={styles.previewRoles}>
              {previewRoles.map(({ label, path, icon: Icon }, index) => (
                <PreviewRoleButton
                  key={label}
                  Icon={Icon}
                  index={index}
                  label={label}
                  onPress={() => router.push(path)}
                />
              ))}
            </View>
            <Text style={styles.footerNote}>
              Preview only. Your actual role is determined by your account.
            </Text>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  safeArea: {
    flex: 1,
    backgroundColor: colors.white,
  },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
    paddingBottom: spacing.xxl,
  },
  header: {
    alignItems: 'center',
    marginTop: spacing.xxl,
  },
  logo: {
    width: '100%',
    maxWidth: 320,
    height: 92,
  },
  formHeader: {
    alignItems: 'center',
    marginTop: spacing.md,
    marginBottom: spacing.lg,
  },
  title: {
    color: colors.textPrimary,
    fontSize: 26,
    fontWeight: '700',
    letterSpacing: -0.5,
  },
  subtitle: {
    color: colors.textSecondary,
    fontSize: 14,
    lineHeight: 22,
    marginTop: spacing.sm,
  },
  form: {
    gap: spacing.md,
  },
  fieldGroup: {
    gap: spacing.sm,
  },
  passwordLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  label: {
    color: colors.textPrimary,
    fontSize: 14,
    fontWeight: '600',
  },
  inputShell: {
    minHeight: 50,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingHorizontal: spacing.lg,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.white,
  },
  inputShellError: {
    borderColor: colors.error,
  },
  input: {
    flex: 1,
    minWidth: 0,
    paddingVertical: spacing.md,
    color: colors.textPrimary,
    fontSize: 15,
  },
  forgotLink: {
    color: colors.royalBlue,
    fontSize: 13,
    fontWeight: '600',
  },
  fieldError: {
    color: colors.error,
    fontSize: 12,
  },
  infoBox: {
    padding: spacing.md,
    borderRadius: radii.md,
    backgroundColor: colors.blueTint,
    borderWidth: 1,
    borderColor: colors.border,
  },
  infoText: {
    color: colors.navy,
    fontSize: 13,
    lineHeight: 19,
  },
  submitButton: {
    minHeight: 50,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radii.md,
    backgroundColor: colors.navy,
    marginTop: spacing.xs,
  },
  submitButtonPressed: {
    backgroundColor: colors.royalBlue,
  },
  submitButtonDisabled: {
    opacity: 0.6,
  },
  submitButtonText: {
    color: colors.white,
    fontSize: 16,
    fontWeight: '700',
  },
  footer: {
    alignItems: 'center',
    marginTop: spacing.xl,
    gap: spacing.md,
  },
  footerRule: {
    width: 48,
    height: 3,
    borderRadius: radii.pill,
    backgroundColor: colors.saffron,
  },
  footerText: {
    color: colors.textPrimary,
    fontSize: 13,
    fontWeight: '700',
    textAlign: 'center',
  },
  previewRoles: {
    flexDirection: 'row',
    justifyContent: 'center',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  previewRole: {
    flex: 1,
    minWidth: 72,
    minHeight: 54,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    paddingHorizontal: spacing.sm,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.md,
    backgroundColor: colors.white,
  },
  previewRoleText: {
    color: colors.navy,
    fontSize: 12,
    fontWeight: '600',
  },
  previewRolePressed: {
    backgroundColor: colors.blueTint,
    borderColor: colors.royalBlue,
  },
  footerNote: {
    color: colors.textSecondary,
    fontSize: 11,
    textAlign: 'center',
  },
});

function PreviewRoleButton({
  Icon,
  index,
  label,
  onPress,
}: {
  Icon: LucideIcon;
  index: number;
  label: string;
  onPress: () => void;
}) {
  const iconColor = index === 0 ? colors.saffron : colors.royalBlue;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Preview ${label} dashboard`}
      onPress={onPress}
      style={({ pressed }) => [
        styles.previewRole,
        pressed ? styles.previewRolePressed : null,
      ]}
    >
      <Icon color={iconColor} size={19} />
      <Text style={styles.previewRoleText}>{label}</Text>
    </Pressable>
  );
}
