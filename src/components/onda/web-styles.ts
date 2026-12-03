import { Platform, type TextStyle } from 'react-native';

/**
 * Na web, o navegador desenha o próprio contorno de foco (outline-style: auto) por
 * cima da borda dos campos do Onda. Os tipos do React Native não aceitam 'none',
 * mas o react-native-web aceita. No iOS/Android não faz nada.
 */
export const noWebFocusOutline: TextStyle | undefined =
  Platform.OS === 'web' ? ({ outlineStyle: 'none' } as unknown as TextStyle) : undefined;

/**
 * Cartões que respondem a "segurar": na web, o Safari do iPhone abriria a lupa de
 * seleção de texto e o menu do link por cima das opções do app.
 */
export const noWebTouchCallout: TextStyle | undefined =
  Platform.OS === 'web'
    ? ({ userSelect: 'none', WebkitUserSelect: 'none', WebkitTouchCallout: 'none' } as unknown as TextStyle)
    : undefined;
