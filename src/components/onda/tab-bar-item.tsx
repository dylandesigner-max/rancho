import type { LucideIcon } from 'lucide-react-native';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { radius, space, text, useOnda } from '@/theme/onda';

type TabBarItemProps = {
  label: string;
  icon: LucideIcon;
  active: boolean;
  onPress: () => void;
  onLongPress?: () => void;
};

/**
 * TabBarItem do Onda. Ativo: ícone icon/brand num quadrado 32 (radius/sm) em bg/brand-subtle e
 * rótulo text/brand. Inativo: ícone icon/secondary e rótulo text/secondary.
 */
export function TabBarItem({ label, icon: Icon, active, onPress, onLongPress }: TabBarItemProps) {
  const { color } = useOnda();
  return (
    <Pressable
      onPress={onPress}
      onLongPress={onLongPress}
      accessibilityRole="tab"
      accessibilityState={{ selected: active }}
      aria-selected={active}
      accessibilityLabel={label}
      style={styles.root}>
      <View style={[styles.icon, active && { width: 32, backgroundColor: color.bg.brandSubtle }]}>
        <Icon color={active ? color.icon.brand : color.icon.secondary} size={24} />
      </View>
      <Text style={[text.label.small, { color: active ? color.text.brand : color.text.secondary }]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    alignItems: 'center',
    paddingTop: space.xs,
    paddingBottom: space['2xs'],
    gap: space['2xs'],
  },
  icon: {
    width: 56,
    height: 32,
    borderRadius: radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
