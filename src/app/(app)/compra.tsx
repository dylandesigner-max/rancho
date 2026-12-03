import { Redirect, useLocalSearchParams } from 'expo-router';

import { Montagem } from '@/components/compra/montagem';
import { NoMercado } from '@/components/compra/no-mercado';
import { purchaseById, useStore } from '@/lib/store';

// Uma compra: Montagem (V2 · 19) enquanto planeja ou está agendada; No mercado (V2 · 10)
// depois de "Começar a compra" (ou criada em "Listar enquanto compro"); finalizada vai para o resumo.

export default function Compra() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const purchase = useStore(purchaseById(id));

  // Compra apagada (aqui ou em outro aparelho) ou link antigo: volta para o Início.
  if (!purchase) return <Redirect href="/inicio" />;
  if (purchase.status === 'done') return <Redirect href={{ pathname: '/compra-finalizada', params: { id: purchase.id } }} />;
  if (purchase.status === 'shopping') return <NoMercado purchase={purchase} />;
  return <Montagem purchase={purchase} />;
}
