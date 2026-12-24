import { zodResolver } from '@hookform/resolvers/zod';
import { Link, router } from 'expo-router';
import { ArrowLeft, Mail, MailCheck } from 'lucide-react-native';
import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import {
  KeyboardAvoidingView,
  Image,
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
import { AppButton } from '@/design-system/components/AppButton';
import { authApi } from '@/core/api/auth-api';

const recoverySchema = z.object({
  email: z.string().trim().email('Enter a valid email address.'),
});

type RecoveryValues = z.infer<typeof recoverySchema>;

export default function ForgotPasswordScreen() {
  const [apiMessage, setApiMessage] = useState<string | null>(null);
  const {
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<RecoveryValues>({
    resolver: zodResolver(recoverySchema),
    defaultValues: { email: '' },
  });

  const submitRecovery = handleSubmit(async ({ email }) => {
    try {
      await authApi.forgotPassword(email);
      setApiMessage('If the account exists, a password reset link has been sent.');
    } catch (error: any) {
      if (error?.message === 'API_NOT_CONFIGURED') {
        setApiMessage('Mobile API URL is not configured.');
      } else if (error?.response?.status === 429) {
        setApiMessage('Too many requests. Please wait and try again.');
      } else {
        setApiMessage('Unable to send a reset link. Check your connection and try again.');
      }
    }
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
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Back to sign in"
            onPress={() => router.back()}
            style={styles.backButton}
          >
            <ArrowLeft color={colors.navy} size={20} />
          </Pressable>

          <Image
            accessibilityLabel="BODHIKA School Management Software"
            resizeMode="contain"
            source={require('../assets/brand/primary_logo.png')}
            style={styles.logo}
          />
          <View style={styles.iconWrap}>
            <MailCheck color={colors.royalBlue} size={30} />
          </View>
          <Text style={styles.title}>Forgot password?</Text>
          <Text style={styles.subtitle}>
            Enter your school account email and we’ll help you get back in.
          </Text>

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
                      onSubmitEditing={() => void submitRecovery()}
                      placeholder="you@school.com"
                      placeholderTextColor={colors.placeholder}
                      returnKeyType="send"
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

            {apiMessage ? (
              <View accessibilityRole="alert" style={styles.infoBox}>
                <Text style={styles.infoText}>{apiMessage}</Text>
              </View>
            ) : null}

            <AppButton
              label="Continue"
              loading={isSubmitting}
              onPress={() => void submitRecovery()}
            />
          </View>

          <View style={styles.footer}>
            <Text style={styles.footerText}>Remembered your password?</Text>
            <Link href="/" asChild>
              <Pressable accessibilityRole="link">
                <Text style={styles.signInLink}>Sign in</Text>
              </Pressable>
            </Link>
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
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.sm,
    paddingBottom: spacing.xxl,
  },
  backButton: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radii.pill,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.border,
  },
  iconWrap: {
    width: 64,
    height: 64,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 22,
    backgroundColor: colors.blueTint,
    marginTop: spacing.xl,
    marginBottom: spacing.xl,
  },
  title: {
    color: colors.textPrimary,
    fontSize: 28,
    fontWeight: '700',
    letterSpacing: -0.5,
  },
  logo: {
    alignSelf: 'center',
    width: '100%',
    maxWidth: 250,
    height: 72,
    marginTop: spacing.xl,
  },
  subtitle: {
    color: colors.textSecondary,
    fontSize: 15,
    lineHeight: 23,
    marginTop: spacing.sm,
    maxWidth: 360,
  },
  form: {
    gap: spacing.lg,
    marginTop: spacing.xxxl,
  },
  fieldGroup: {
    gap: spacing.sm,
  },
  label: {
    color: colors.textPrimary,
    fontSize: 14,
    fontWeight: '600',
  },
  inputShell: {
    minHeight: 54,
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
    minHeight: 54,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radii.md,
    backgroundColor: colors.navy,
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
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    marginTop: 'auto',
    paddingTop: spacing.xxxl,
  },
  footerText: {
    color: colors.textSecondary,
    fontSize: 14,
  },
  signInLink: {
    color: colors.royalBlue,
    fontSize: 14,
    fontWeight: '700',
  },
});
