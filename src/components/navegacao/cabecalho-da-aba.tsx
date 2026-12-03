import { StyleSheet, Text, View } from 'react-native';

import { space, text, useOnda } from '@/theme/onda';

/** Título das abas Agenda, Histórico e Perfil (V2 · 5): Display/Medium, sem seta de voltar. */
export function CabecalhoDaAba({ title }: { title: string }) {
  const { color } = useOnda();
  return (
    <View style={styles.root}>
      <Text style={[text.display.medium, { color: color.text.primary }]} accessibilityRole="header">
        {title}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    paddingHorizontal: space.xl,
    paddingTop: space.xs,
    paddingBottom: space.sm,
  },
});
