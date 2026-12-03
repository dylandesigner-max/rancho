import X from 'lucide-react-native/icons/x';
import { useEffect, useEffectEvent, useState, type ReactNode } from 'react';
import {
  Animated,
  Easing,
  KeyboardAvoidingView,
  Modal,
  PanResponder,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { radius, space, text, useOnda } from '@/theme/onda';

import { IconButton } from './icon-button';

type BottomSheetProps = {
  visible: boolean;
  title: string;
  onClose: () => void;
  children: ReactNode;
  /** Ação principal, fixa embaixo da folha. */
  footer?: ReactNode;
};

const native = Platform.OS !== 'web';
/** Fecha se o arraste passar da metade da folha ou se o gesto for rápido para baixo. */
const CLOSE_VELOCITY = 0.8;

/**
 * Folha inferior do Onda: fundo bg/overlay (tocar fora fecha), folha bg/surface com
 * cantos superiores radius/xl e o SheetHeader (alça, título, fechar).
 * Sobe com o teclado e pode ser arrastada para baixo pela alça para fechar.
 */
export function BottomSheet({ visible, title, onClose, children, footer }: BottomSheetProps) {
  const { color } = useOnda();
  const insets = useSafeAreaInsets();
  const keyboard = useWebKeyboardInset(visible);
  // Animated do próprio React Native: a animação de entrada do Reanimated não roda
  // dentro de um Modal na versão web.
  // useState com inicializador: o valor é criado uma vez e pode ser lido no render.
  const [slide] = useState(() => new Animated.Value(1));
  const [drag] = useState(() => new Animated.Value(0));
  // O PanResponder é criado uma vez; ao soltar longe, ele conta um "arrastou para fechar"
  // e o efeito abaixo chama o onClose mais recente.
  const [dragClosed, setDragClosed] = useState(0);
  const closeFromDrag = useEffectEvent(() => onClose());
  useEffect(() => {
    if (dragClosed > 0) closeFromDrag();
  }, [dragClosed]);

  useEffect(() => {
    if (!visible) return;
    slide.setValue(1);
    drag.setValue(0);
    Animated.timing(slide, {
      toValue: 0,
      duration: 250,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: native,
    }).start();
  }, [visible, slide, drag]);

  const sheetDrag = useDragHandlers(drag, () => setDragClosed((n) => n + 1));

  const translateY = Animated.add(slide.interpolate({ inputRange: [0, 1], outputRange: [0, 600] }), drag);

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose} statusBarTranslucent>
      <KeyboardAvoidingView
        style={[styles.root, { paddingBottom: keyboard }]}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <Pressable
          style={[StyleSheet.absoluteFill, { backgroundColor: color.bg.overlay }]}
          onPress={onClose}
          accessibilityRole="button"
          accessibilityLabel="Fechar"
        />
        <Animated.View
          style={[
            styles.sheet,
            {
              backgroundColor: color.bg.surface,
              // Com o teclado aberto, a área segura de baixo fica atrás dele.
              paddingBottom: (keyboard > 0 ? 0 : Math.max(insets.bottom, space.md)) + space.xs,
              transform: [{ translateY }],
            },
          ]}
          onLayout={(e) => sheetDrag.setSheetHeight(e.nativeEvent.layout.height)}
          accessibilityViewIsModal>
          <View style={[styles.header, webNoScroll]} {...sheetDrag.gesture}>
            <View style={[styles.handle, { backgroundColor: color.border.strong }]} />
            <View style={styles.titleRow}>
              <Text style={[text.heading.large, styles.title, { color: color.text.primary }]} accessibilityRole="header">
                {title}
              </Text>
              <IconButton accessibilityLabel="Fechar" onPress={onClose} icon={<X color={color.icon.primary} size={24} />} />
            </View>
          </View>
          <ScrollView
            style={styles.scroll}
            contentContainerStyle={styles.body}
            keyboardShouldPersistTaps="handled"
            bounces={false}>
            {children}
          </ScrollView>
          {footer ? <View style={styles.footer}>{footer}</View> : null}
        </Animated.View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

/**
 * Gesto de arrastar a alça. No app, PanResponder. Na web, eventos de ponteiro com
 * captura (o PanResponder do react-native-web perde o gesto no meio do caminho).
 */
function useDragHandlers(drag: Animated.Value, dismiss: () => void) {
  // Criados uma vez: só usam o valor animado e o dismiss (um setState, que não muda).
  const [handlers] = useState(() => {
    let sheetHeight = 0;
    const setSheetHeight = (h: number) => {
      sheetHeight = h;
    };
    const release = (dy: number, vy: number) => {
      if (dy > sheetHeight / 2 || vy > CLOSE_VELOCITY) {
        Animated.timing(drag, {
          toValue: 800,
          duration: 180,
          easing: Easing.in(Easing.cubic),
          useNativeDriver: native,
        }).start(dismiss);
      } else {
        Animated.spring(drag, { toValue: 0, bounciness: 4, useNativeDriver: native }).start();
      }
    };
    if (Platform.OS === 'web') {
      let start: { y: number; t: number; lastY: number; lastT: number } | null = null;
      type P = { nativeEvent: PointerEvent; currentTarget: unknown };
      const gesture = {
        onPointerDown: (e: P) => {
          const ev = e.nativeEvent;
          // O botão de fechar continua sendo um toque normal.
          if ((ev.target as Element | null)?.closest?.('[role="button"]')) return;
          (e.currentTarget as Element).setPointerCapture?.(ev.pointerId);
          start = { y: ev.clientY, t: ev.timeStamp, lastY: ev.clientY, lastT: ev.timeStamp };
        },
        onPointerMove: (e: P) => {
          if (!start) return;
          const ev = e.nativeEvent;
          drag.setValue(Math.max(0, ev.clientY - start.y));
          start.lastY = ev.clientY;
          start.lastT = ev.timeStamp;
        },
        onPointerUp: (e: P) => {
          if (!start) return;
          const ev = e.nativeEvent;
          const dt = Math.max(1, ev.timeStamp - start.lastT);
          const vy = dt < 100 ? (ev.clientY - start.lastY) / dt : 0;
          const dy = ev.clientY - start.y;
          start = null;
          release(dy, vy);
        },
        onPointerCancel: () => {
          if (!start) return;
          start = null;
          release(0, 0);
        },
      };
      return { gesture: gesture as object, setSheetHeight };
    }
    const pan = PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: (_, g) => Math.abs(g.dy) > 4,
      onPanResponderMove: (_, g) => drag.setValue(Math.max(0, g.dy)),
      onPanResponderRelease: (_, g) => release(g.dy, g.vy),
      onPanResponderTerminate: () => release(0, 0),
    });
    return { gesture: pan.panHandlers as object, setSheetHeight };
  });
  return handlers;
}

/**
 * Na web (PWA), o teclado do celular não encolhe a página: só a área visível
 * (visualViewport). Devolve quanto o teclado cobre embaixo, para a folha subir junto.
 */
function useWebKeyboardInset(active: boolean) {
  const [inset, setInset] = useState(0);
  useEffect(() => {
    if (Platform.OS !== 'web' || !active || typeof window === 'undefined' || !window.visualViewport) return;
    const vv = window.visualViewport;
    const update = () => {
      const covered = window.innerHeight - vv.height - vv.offsetTop;
      setInset(covered > 1 ? Math.round(covered) : 0);
    };
    update();
    vv.addEventListener('resize', update);
    vv.addEventListener('scroll', update);
    return () => {
      vv.removeEventListener('resize', update);
      vv.removeEventListener('scroll', update);
      setInset(0);
    };
  }, [active]);
  return inset;
}

// Na web, o gesto na alça não pode rolar a página.
const webNoScroll = Platform.OS === 'web' ? ({ touchAction: 'none', cursor: 'grab', userSelect: 'none' } as object) : null;

const styles = StyleSheet.create({
  root: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  sheet: {
    maxHeight: '92%',
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
    gap: space.md,
  },
  header: {
    alignItems: 'center',
    paddingTop: space.xs,
    gap: space.xs,
  },
  handle: {
    width: 36,
    height: 4,
    borderRadius: radius.full,
  },
  titleRow: {
    alignSelf: 'stretch',
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    paddingLeft: space.xl,
    paddingRight: space.sm,
  },
  title: {
    flex: 1,
  },
  scroll: {
    flexGrow: 0,
    flexShrink: 1,
  },
  body: {
    paddingHorizontal: space.xl,
    gap: space.lg,
  },
  footer: {
    paddingHorizontal: space.xl,
    paddingTop: space.xs,
  },
});
