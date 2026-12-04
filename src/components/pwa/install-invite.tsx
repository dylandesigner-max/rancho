import Share from 'lucide-react-native/icons/share';
import SquarePlus from 'lucide-react-native/icons/square-plus';
import X from 'lucide-react-native/icons/x';
import { Fragment, useEffect, useState, type ReactNode } from 'react';
import { Animated, Easing, Modal, Platform, Pressable, StyleSheet, Text, View } from 'react-native';

import { Button, Divider, IconButton, Logo } from '@/components/onda';
import { closeInstallInvite, neverShowInstallInvite, promptInstall, useInstallInvite } from '@/lib/pwa';
import { primitives, radius, space, text, useOnda } from '@/theme/onda';

// PWA · Instalar o app (Figma: Prototype → PWA · Instalar o app).
// Modal central sobre o Início. iPhone: passos do Safari; Android: instalador do Chrome.

/** Ícone do app em cima do modal: 75 px, metade para fora do cartão. */
const APP_ICON = 75;
const APP_ICON_RADIUS = 23;
const APP_ICON_OUTSIDE = 51;

/** `auto`: pode aparecer sozinho (no Início). "Como instalar" abre em qualquer tela. */
export function InstallInvite({ auto }: { auto: boolean }) {
  const invite = useInstallInvite(auto);
  const { color } = useOnda();
  const [enter] = useState(() => new Animated.Value(0));

  useEffect(() => {
    if (!invite) return;
    enter.setValue(0);
    Animated.timing(enter, {
      toValue: 1,
      duration: 220,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: Platform.OS !== 'web',
    }).start();
  }, [invite, enter]);

  const ios = invite === 'ios';

  return (
    <Modal visible={invite !== null} transparent animationType="fade" onRequestClose={closeInstallInvite} statusBarTranslucent>
      <View style={styles.root}>
        <Pressable
          style={[StyleSheet.absoluteFill, { backgroundColor: color.bg.overlay }]}
          onPress={closeInstallInvite}
          accessibilityRole="button"
          accessibilityLabel="Fechar"
        />
        <Animated.View
          accessibilityViewIsModal
          style={[
            styles.card,
            {
              backgroundColor: color.bg.surface,
              opacity: enter,
              transform: [{ scale: enter.interpolate({ inputRange: [0, 1], outputRange: [0.94, 1] }) }],
            },
          ]}>
          {/* Cor fixa do ícone do app (verde da marca), igual em Light e Dark, como no Figma. */}
          <View style={[styles.appIcon, { backgroundColor: primitives.green['400'] }]}>
            <Logo variant="mark" width={42} inverted />
          </View>

          <View style={styles.titleRow}>
            <Text style={[text.heading.large, styles.title, { color: color.text.primary }]} accessibilityRole="header">
              Instale o Rancho
            </Text>
            <IconButton accessibilityLabel="Fechar" onPress={closeInstallInvite} icon={<X color={color.icon.primary} size={24} />} />
          </View>

          <View style={styles.body}>
            <Text style={[text.body.medium, { color: color.text.secondary }]}>
              {ios
                ? 'Na Tela de Início, o Rancho abre em tela cheia, funciona sem internet no mercado e pode te lembrar da próxima compra.'
                : 'Instalado, o Rancho abre em tela cheia, funciona sem internet no mercado e pode te lembrar da próxima compra.'}
            </Text>
            {ios ? (
              <View style={[styles.steps, { backgroundColor: color.bg.canvas }]}>
                {[
                  { label: 'Toque em Compartilhar', icon: <Share color={color.icon.primary} size={18} /> },
                  { label: 'Escolha "Adicionar à Tela de Início"', icon: <SquarePlus color={color.icon.primary} size={18} /> },
                  { label: 'Toque em "Adicionar"' },
                ].map((step, index) => (
                  <Fragment key={step.label}>
                    {index > 0 && <Divider inset />}
                    <Step number={index + 1} label={step.label} icon={step.icon} />
                  </Fragment>
                ))}
              </View>
            ) : null}
          </View>

          <View style={styles.footer}>
            <Button label={ios ? 'Entendi' : 'Instalar o app'} onPress={ios ? closeInstallInvite : promptInstall} />
            <Button variant="ghost" label="Agora não" onPress={neverShowInstallInvite} />
          </View>
        </Animated.View>
      </View>
    </Modal>
  );
}

function Step({ number, label, icon }: { number: number; label: string; icon?: ReactNode }) {
  const { color } = useOnda();
  return (
    <View style={styles.step}>
      <View style={[styles.number, { backgroundColor: color.bg.accent }]}>
        <Text style={[text.label.medium, { color: color.text.primary }]}>{number}</Text>
      </View>
      <Text style={[text.body.small, styles.stepLabel, { color: color.text.primary }]}>{label}</Text>
      {icon}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: space.xl,
  },
  card: {
    width: '100%',
    maxWidth: 342,
    borderRadius: radius.xl,
    // Espaço para a metade do ícone que entra no cartão.
    paddingTop: APP_ICON - APP_ICON_OUTSIDE + space.md,
    paddingBottom: space.xl,
    gap: space.md,
  },
  appIcon: {
    position: 'absolute',
    top: -APP_ICON_OUTSIDE,
    alignSelf: 'center',
    width: APP_ICON,
    height: APP_ICON,
    borderRadius: APP_ICON_RADIUS,
    alignItems: 'center',
    justifyContent: 'center',
    boxShadow: '0 4px 5px rgba(82, 47, 22, 0.25)',
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    paddingLeft: space.xl,
    paddingRight: space.sm,
  },
  title: {
    flex: 1,
  },
  body: {
    paddingHorizontal: space.xl,
    gap: space.lg,
  },
  steps: {
    borderRadius: radius.lg,
    paddingVertical: space.xs,
  },
  step: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    paddingHorizontal: space.md,
    paddingVertical: space.sm,
  },
  number: {
    width: 28,
    height: 28,
    borderRadius: radius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepLabel: {
    flex: 1,
  },
  footer: {
    paddingHorizontal: space.xl,
    paddingTop: space.xs,
  },
});
