import { Link, type Href } from 'expo-router';
import { Pressable, StyleSheet, Text } from 'react-native';

import { tokens } from '@/theme/tokens';

type NavLinkProps = {
  href: Href;
  label: string;
};

export function NavLink({ href, label }: NavLinkProps) {
  return (
    <Link asChild href={href}>
      <Pressable accessibilityRole="link" style={styles.link}>
        <Text style={styles.text}>{label}</Text>
      </Pressable>
    </Link>
  );
}

const styles = StyleSheet.create({
  link: {
    borderColor: tokens.color.border,
    borderRadius: tokens.radius.medium,
    borderWidth: 1,
    minHeight: 48,
    paddingHorizontal: tokens.spacing.medium,
    paddingVertical: 12,
  },
  text: {
    color: tokens.color.accent,
    fontSize: 16,
    fontWeight: '600',
  },
});
