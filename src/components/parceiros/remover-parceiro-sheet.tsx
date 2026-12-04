import { useState } from 'react';
import { Text, View } from 'react-native';

import { BottomSheet, Button } from '@/components/onda';
import { showNotice } from '@/lib/notice';
import { displayName, removePartnership, type Partner } from '@/lib/partners';
import { text, useOnda } from '@/theme/onda';

// V2 · 8 · Parceiros → Remover parceiro (tocar num parceiro).

export function RemoverParceiroSheet({ partner, onClose }: { partner: Partner | null; onClose: () => void }) {
  const { color } = useOnda();
  const [busy, setBusy] = useState(false);
  // Guarda o último parceiro para o texto não sumir enquanto a folha desce.
  const [shown, setShown] = useState<Partner | null>(partner);
  if (partner && partner !== shown) setShown(partner);

  const remove = async () => {
    if (!partner) return;
    setBusy(true);
    const result = await removePartnership(partner.id);
    setBusy(false);
    if (result.ok) onClose();
    else showNotice('Não deu para remover', result.message);
  };

  return (
    <BottomSheet
      visible={partner != null}
      title={shown ? displayName(shown) : ''}
      onClose={onClose}
      footer={
        <View>
          <Button variant="danger" label="Remover parceiro" onPress={remove} loading={busy} />
          <Button variant="ghost" label="Cancelar" onPress={onClose} disabled={busy} />
        </View>
      }>
      <Text style={[text.body.medium, { color: color.text.secondary }]}>
        Ao remover, vocês deixam de ver as compras que compartilham. Cada compra continua com quem a criou.
      </Text>
    </BottomSheet>
  );
}
