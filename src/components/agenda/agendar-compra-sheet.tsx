import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { AmountField, BottomSheet, Button, Chip, TextField } from '@/components/onda';
import { longDayLabel, maskTime, parseTime } from '@/lib/calendar';
import { MONTHS } from '@/lib/dates';
import { REMINDER_OPTIONS } from '@/lib/store';
import { space, text, useOnda } from '@/theme/onda';

// V2 · 5 · Agenda → Agendar compra: o dia tocado no calendário, nome, orçamento, horário e
// quando lembrar. A folha é montada de novo a cada abertura (key no pai).

const REMINDER_LABELS: Record<number, string> = {
  2880: '2 dias antes',
  1440: '1 dia antes',
  60: '1 hora antes',
  30: '30 min antes',
};

type AgendarCompraSheetProps = {
  visible: boolean;
  /** Início do dia escolhido (ms). */
  day: number;
  onClose: () => void;
  onSchedule: (name: string, budgetCents: number, scheduledAt: number, reminders: number[]) => void;
};

export function AgendarCompraSheet({ visible, day, onClose, onSchedule }: AgendarCompraSheetProps) {
  const { color } = useOnda();
  const [name, setName] = useState(() => `Rancho de ${MONTHS[new Date(day).getMonth()]}`);
  const [budgetCents, setBudgetCents] = useState(0);
  const [time, setTime] = useState('09:00');
  const [reminders, setReminders] = useState<number[]>([1440, 60]);
  // A folha é remontada a cada abertura, então o "agora" da abertura basta para validar.
  const [openedAt] = useState(() => Date.now());

  const minutes = parseTime(time);
  const at = minutes == null ? null : day + minutes * 60_000;
  const past = at != null && at <= openedAt;
  const timeError =
    time.length >= 4 && minutes == null ? 'Horário inválido.' : past ? 'Esse horário já passou.' : undefined;
  // Orçamento é obrigatório, como na Nova compra.
  const canSchedule = name.trim().length > 0 && budgetCents > 0 && at != null && !past;

  const toggle = (m: number) => setReminders((r) => (r.includes(m) ? r.filter((x) => x !== m) : [...r, m]));

  return (
    <BottomSheet
      visible={visible}
      title="Agendar compra"
      onClose={onClose}
      footer={
        <Button
          label="Agendar compra"
          disabled={!canSchedule}
          onPress={() => at != null && onSchedule(name.trim(), budgetCents, at, reminders)}
        />
      }>
      <Text style={[text.label.large, { color: color.text.brand }]}>{longDayLabel(day)}</Text>
      <TextField label="Nome da compra" value={name} onChangeText={setName} autoCapitalize="sentences" />
      <View style={styles.row}>
        <View style={styles.flex}>
          <AmountField label="Orçamento" valueCents={budgetCents} onChangeCents={setBudgetCents} />
        </View>
        <View style={styles.flex}>
          <TextField
            label="Horário"
            value={time}
            onChangeText={(v) => setTime(maskTime(v))}
            keyboardType="number-pad"
            maxLength={5}
            error={timeError}
          />
        </View>
      </View>
      <View style={styles.group}>
        <Text style={[text.label.medium, { color: color.text.primary }]}>Lembrar</Text>
        <View style={styles.chips}>
          {REMINDER_OPTIONS.map((m) => (
            <Chip
              key={m}
              label={REMINDER_LABELS[m]}
              variant={reminders.includes(m) ? 'selected' : 'default'}
              onSheet
              onPress={() => toggle(m)}
            />
          ))}
        </View>
      </View>
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    gap: space.md,
    alignItems: 'flex-start',
  },
  flex: {
    flex: 1,
  },
  group: {
    gap: space.xs,
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: space.xs,
  },
});
