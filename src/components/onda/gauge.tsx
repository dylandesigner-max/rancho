import { StyleSheet, Text, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { text, useOnda } from '@/theme/onda';

export type GaugeTone = 'brand' | 'warning' | 'danger';

/** 100% verde; de 80% a 99% âmbar; abaixo de 80% vermelho (o mesmo limite dos alertas de orçamento). */
export function gaugeTone(percent: number): GaugeTone {
  if (percent >= 100) return 'brand';
  return percent >= 80 ? 'warning' : 'danger';
}

type GaugeProps = {
  /** 0 a 100. */
  percent: number;
  /** Texto embaixo do número (padrão: "de controle"). */
  caption?: string;
};

const W = 240;
const R = W / 2;
/** Espessura do arco: o Figma usa raio interno de 82%. */
const STROKE = Math.round(R * 0.18);
const r = R - STROKE / 2;

/** Arco de 180° (esquerda) até 180° + 180° × fração, pelo alto do círculo. */
function arc(fraction: number) {
  const a = Math.PI + Math.PI * Math.min(Math.max(fraction, 0), 1);
  const x = R + r * Math.cos(a);
  const y = R + r * Math.sin(a);
  return `M ${R - r} ${R} A ${r} ${r} 0 0 1 ${x.toFixed(2)} ${y.toFixed(2)}`;
}

/** Gauge do Onda: medidor em meio círculo com o percentual no meio (Figma: Gauge, V2 · 18). */
export function Gauge({ percent, caption = 'de controle' }: GaugeProps) {
  const { color } = useOnda();
  const tone = gaugeTone(percent);
  const fill = tone === 'brand' ? color.bg.brand : tone === 'warning' ? color.bg.warning : color.bg.danger;

  return (
    <View
      style={styles.root}
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={`${percent}% ${caption}`}
      accessibilityValue={{ min: 0, max: 100, now: percent }}>
      <Svg width={W} height={R}>
        <Path d={arc(1)} stroke={color.bg.subtle} strokeWidth={STROKE} fill="none" />
        {percent > 0 ? <Path d={arc(percent / 100)} stroke={fill} strokeWidth={STROKE} fill="none" /> : null}
      </Svg>
      <View style={styles.center}>
        <Text style={[text.amount.large, { color: color.text.primary }]}>{percent}%</Text>
      </View>
      <Text style={[text.caption, styles.caption, { color: color.text.secondary }]}>{caption}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    width: W,
    alignItems: 'center',
  },
  center: {
    position: 'absolute',
    top: 0,
    height: R + 4,
    left: 0,
    right: 0,
    alignItems: 'center',
    justifyContent: 'flex-end',
  },
  caption: {
    marginTop: 8,
  },
});
