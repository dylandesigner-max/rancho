import ChevronLeft from 'lucide-react-native/icons/chevron-left';
import ChevronRight from 'lucide-react-native/icons/chevron-right';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { CalendarDay, IconButton } from '@/components/onda';
import { dayKey, longDayLabel, monthGrid, monthLabel } from '@/lib/calendar';
import { radius, space, text, useOnda } from '@/theme/onda';

// Calendário da Agenda (Figma: V2 · 5 · Navegação → Agenda). As setas passam os meses.

const WEEK = ['D', 'S', 'T', 'Q', 'Q', 'S', 'S'];

type CalendarioProps = {
  year: number;
  month: number;
  /** Dia selecionado (dayKey) ou null. */
  selected: number | null;
  /** Dias com compra agendada (dayKey). */
  marked: Set<number>;
  onMonthChange: (year: number, month: number) => void;
  onDayPress: (ms: number) => void;
};

export function Calendario({ year, month, selected, marked, onMonthChange, onDayPress }: CalendarioProps) {
  const { color } = useOnda();
  // "Hoje" fixado na montagem (render puro).
  const [today] = useState(() => dayKey(Date.now()));
  const shift = (delta: number) => {
    const d = new Date(year, month + delta, 1);
    onMonthChange(d.getFullYear(), d.getMonth());
  };

  return (
    <View style={[styles.root, { backgroundColor: color.bg.surface }]}>
      <View style={styles.head}>
        <IconButton
          icon={<ChevronLeft color={color.icon.primary} size={24} />}
          accessibilityLabel="Mês anterior"
          onPress={() => shift(-1)}
        />
        <Text
          style={[text.heading.small, styles.title, { color: color.text.primary }]}
          accessibilityRole="header"
          accessibilityLiveRegion="polite">
          {monthLabel(year, month)}
        </Text>
        <IconButton
          icon={<ChevronRight color={color.icon.primary} size={24} />}
          accessibilityLabel="Próximo mês"
          onPress={() => shift(1)}
        />
      </View>
      <View style={styles.week}>
        {WEEK.map((w, i) => (
          <Text
            key={i}
            style={[text.caption, styles.weekday, { color: color.text.secondary }]}
            importantForAccessibility="no">
            {w}
          </Text>
        ))}
      </View>
      {monthGrid(year, month).map((week) => (
        <View key={week[0].ms} style={styles.week}>
          {week.map((c) => {
            const key = dayKey(c.ms);
            const has = marked.has(key);
            const state = !c.inMonth ? 'outside' : key === selected ? 'selected' : key === today ? 'today' : 'default';
            return (
              <View key={c.ms} style={styles.cell}>
                <CalendarDay
                  day={c.day}
                  state={state}
                  scheduled={has}
                  accessibilityLabel={`${longDayLabel(c.ms)}${key === today ? ', hoje' : ''}${has ? ', com compra agendada' : ''}`}
                  onPress={() => onDayPress(c.ms)}
                />
              </View>
            );
          })}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    borderRadius: radius.lg,
    paddingHorizontal: space.sm,
    paddingTop: space.xs,
    paddingBottom: space.sm,
    gap: space['2xs'],
  },
  head: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  title: {
    flex: 1,
    textAlign: 'center',
  },
  week: {
    flexDirection: 'row',
  },
  weekday: {
    flex: 1,
    textAlign: 'center',
    paddingVertical: space['2xs'],
  },
  cell: {
    flex: 1,
    alignItems: 'center',
  },
});
