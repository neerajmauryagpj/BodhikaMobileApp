import type { PropsWithChildren, ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { radii, spacing } from '@/design-system/tokens';
import { cardSurface } from '@/design-system/card-style';

interface AppCardProps extends PropsWithChildren {
  onPress?: () => void;
  accessibilityLabel?: string;
  disabled?: boolean;
  header?: ReactNode;
  footer?: ReactNode;
}

export function AppCard({
  children,
  onPress,
  accessibilityLabel,
  disabled = false,
  header,
  footer,
}: AppCardProps) {
  const content = (
    <>
      {header ? <View style={styles.header}>{header}</View> : null}
      <View style={styles.body}>{children}</View>
      {footer ? <View style={styles.footer}>{footer}</View> : null}
    </>
  );

  if (onPress) {
    return (
      <Pressable
        accessibilityLabel={accessibilityLabel}
        accessibilityRole="button"
        accessibilityState={{ disabled }}
        disabled={disabled}
        onPress={onPress}
        style={({ pressed }) => [
          styles.card,
          pressed && !disabled ? styles.pressed : null,
          disabled ? styles.disabled : null,
        ]}
      >
        {content}
      </Pressable>
    );
  }

  return <View style={styles.card}>{content}</View>;
}

const styles = StyleSheet.create({
  card: {
    ...cardSurface,
  },
  pressed: {
    borderColor: '#C8D7E6',
    backgroundColor: '#F8FAFC',
  },
  disabled: {
    opacity: 0.58,
  },
  header: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.lg,
    paddingBottom: spacing.sm,
  },
  body: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
  },
  footer: {
    borderTopWidth: 1,
    borderTopColor: '#E8EDF3',
    padding: spacing.lg,
  },
});
