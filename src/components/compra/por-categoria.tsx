import { Fragment, useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { CATEGORY_ICONS } from '@/components/compra/categorias';
import { CategoryBar, CategoryRow, Divider } from '@/components/onda';
import { categorySpend, compareCategory, doneMonth, previousDone } from '@/lib/category-spend';
import { shortDate } from '@/lib/dates';
import { formatBRL } from '@/lib/money';
import { useStore, type Purchase } from '@/lib/store';
import { radius, space, text, useOnda } from '@/theme/onda';

// Dashboard por categoria do Fechamento (Figma: V2 · 6). Base = soma do app; cada categoria
// se compara com a compra finalizada anterior. Sem item com preço, não aparece.

const itemsLabel = (n: number) => (n === 1 ? '1 item' : `${n} itens`);

export function PorCategoria({ purchase }: { purchase: Purchase }) {
  const { color } = useOnda();
  const purchases = useStore((s) => s.purchases);
  const rows = useMemo(() => categorySpend(purchase), [purchase]);
  const previous = useMemo(() => previousDone(purchases, purchase), [purchases, purchase]);
  const before = useMemo(() => {
    if (!previous) return null;
    return new Map(categorySpend(previous).map((r) => [r.key, r.cents]));
  }, [previous]);

  if (rows.length === 0) return null;
  const total = rows.reduce((s, r) => s + r.cents, 0);
  const month = previous ? doneMonth(previous) : '';

  return (
    <View style={styles.root}>
      <Text style={[text.label.medium, { color: color.text.secondary }]} accessibilityRole="header">
        Por categoria
      </Text>
      <View style={[styles.card, { backgroundColor: color.bg.surface }]}>
        <View style={styles.bar}>
          <CategoryBar segments={rows.map((r) => ({ tone: r.key, value: r.cents }))} />
        </View>
        {rows.map((r, index) => (
          <Fragment key={r.key}>
            {index > 0 && <Divider inset />}
            <CategoryRow
              label={r.label}
              icon={CATEGORY_ICONS[r.key]}
              tone={r.key}
              detail={`${itemsLabel(r.items)} · ${r.percent}%`}
              amount={formatBRL(r.cents)}
              comparison={before ? compareCategory(r.cents, before.get(r.key) ?? null, month) : undefined}
            />
          </Fragment>
        ))}
      </View>
      <Text style={[text.caption, { color: color.text.secondary }]}>
        Soma do app ({formatBRL(total)}) por categoria.{' '}
        {previous
          ? // A data abreviada já pode terminar em ponto ("30 de out.").
            `Comparado com ${previous.name}, concluída em ${shortDate(previous.finishedAt ?? previous.updatedAt)}`.replace(/\.?$/, '.')
          : 'Na próxima compra, cada categoria se compara com esta.'}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    gap: space.sm,
  },
  card: {
    borderRadius: radius.lg,
    overflow: 'hidden',
  },
  bar: {
    paddingTop: space.md,
    paddingHorizontal: space.md,
    paddingBottom: space['2xs'],
  },
});
