import { router } from 'expo-router';
import Users from 'lucide-react-native/icons/users';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { BottomSheet, Button, Divider, EmptyState, PartnerRow } from '@/components/onda';
import { showNotice } from '@/lib/notice';
import { displayName, sharePurchase, usePartners, type PurchasePerson } from '@/lib/partners';
import type { Purchase } from '@/lib/store';
import { space, text, useOnda } from '@/theme/onda';

// V2 · 8 · Parceiros → Compartilhar compra (segurar o cartão → "Compartilhar com parceiros").
// Marcados recebem convite; desmarcar tira a pessoa da compra (ou cancela o convite).

const NO_PEOPLE: PurchasePerson[] = [];

type Props = { purchase: Purchase; visible: boolean; onClose: () => void };

export function CompartilharCompraSheet({ purchase, visible, onClose }: Props) {
  const { color } = useOnda();
  const partners = usePartners((s) => s.partners);
  const people = usePartners((s) => s.people[purchase.id] ?? NO_PEOPLE);
  const [selected, setSelected] = useState<Set<string>>(
    () => new Set(people.filter((p) => p.role !== 'owner').map((p) => p.userId)),
  );
  const [busy, setBusy] = useState(false);

  const roleOf = (userId: string) => people.find((p) => p.userId === userId)?.role;
  const toggle = (userId: string) =>
    setSelected((s) => {
      const next = new Set(s);
      if (next.has(userId)) next.delete(userId);
      else next.add(userId);
      return next;
    });

  const save = async () => {
    setBusy(true);
    const result = await sharePurchase(purchase.id, [...selected]);
    setBusy(false);
    if (result.ok) onClose();
    else showNotice('Não deu para salvar', result.message);
  };

  if (partners.length === 0) {
    return (
      <BottomSheet
        visible={visible}
        title="Compartilhar compra"
        onClose={onClose}
        footer={
          <View>
            <Button
              label="Convidar parceiro"
              onPress={() => {
                onClose();
                router.push('/parceiros');
              }}
            />
            <Button variant="ghost" label="Agora não" onPress={onClose} />
          </View>
        }>
        <EmptyState
          icon={Users}
          title="Você ainda não tem parceiros"
          description="Convide quem faz as compras com você. Depois que a pessoa aceitar, dá para dividir esta compra."
        />
      </BottomSheet>
    );
  }

  return (
    <BottomSheet
      visible={visible}
      title="Compartilhar compra"
      onClose={onClose}
      footer={<Button label="Salvar" onPress={save} loading={busy} />}>
      <View style={styles.body}>
        <Text style={[text.body.medium, { color: color.text.secondary }]}>
          Quem você escolher recebe um convite para {purchase.name}. Quem aceitar pode adicionar itens, marcar no
          carrinho e concluir.
        </Text>
        <View>
          {partners.map((p, index) => {
            const role = roleOf(p.userId);
            const on = selected.has(p.userId);
            const detail = on && role === 'member' ? 'Na compra' : on && role === 'invited' ? 'Convite enviado' : p.email;
            return (
              <View key={p.id}>
                {index > 0 ? <Divider inset /> : null}
                <View style={styles.row}>
                  <PartnerRow
                    name={displayName(p)}
                    detail={detail}
                    trailing={on ? 'selected' : 'unselected'}
                    onPress={() => toggle(p.userId)}
                  />
                </View>
              </View>
            );
          })}
        </View>
      </View>
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  body: {
    gap: space.md,
  },
  // Na folha, as linhas encostam nas margens dela (sem o recuo do cartão).
  row: {
    marginHorizontal: -space.md,
  },
});
