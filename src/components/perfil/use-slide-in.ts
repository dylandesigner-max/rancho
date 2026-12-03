import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Animated, Easing, Platform, useWindowDimensions } from 'react-native';

const web = Platform.OS === 'web';

/**
 * Entrada pela direita na web (PWA). No app nativo, quem anima é o Stack
 * (animation: 'slide_from_right' em src/app/_layout.tsx), então aqui não faz nada.
 * `back` anima a saída para a direita antes de voltar.
 */
export function useSlideIn() {
  const { width } = useWindowDimensions();
  const [x] = useState(() => new Animated.Value(web ? 1 : 0));

  useEffect(() => {
    if (!web) return;
    Animated.timing(x, { toValue: 0, duration: 280, easing: Easing.out(Easing.cubic), useNativeDriver: false }).start();
  }, [x]);

  const back = () => {
    const leave = () => (router.canGoBack() ? router.back() : router.replace('/'));
    if (!web) return leave();
    Animated.timing(x, { toValue: 1, duration: 220, easing: Easing.in(Easing.cubic), useNativeDriver: false }).start(leave);
  };

  const style = web ? { transform: [{ translateX: x.interpolate({ inputRange: [0, 1], outputRange: [0, width] }) }] } : null;

  return { style, back };
}
