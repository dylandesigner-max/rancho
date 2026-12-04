import MailCheck from 'lucide-react-native/icons/mail-check';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { BottomSheet, Button, EmptyState, TextField } from '@/components/onda';
import { invitePartner, isValidEmail } from '@/lib/partners';
import { space, text, useOnda } from '@/theme/onda';

// V2 · 8 · Parceiros → Convidar parceiro e Convite enviado. A resposta é a mesma tenha ou
// não conta com o e-mail (para não revelar quem usa o Rancho).

export function ConvidarParceiroSheet({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const { color } = useOnda();
  const [email, setEmail] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState<string | null>(null);

  const send = async () => {
    if (!isValidEmail(email)) {
      setError('Confira o e-mail.');
      return;
    }
    setBusy(true);
    const result = await invitePartner(email);
    setBusy(false);
    if (result.ok) setSent(email.trim().toLowerCase());
    else setError(result.message);
  };

  return (
    <BottomSheet
      visible={visible}
      title="Convidar parceiro"
      onClose={onClose}
      footer={
        sent ? (
          <Button label="Entendi" onPress={onClose} />
        ) : (
          <Button label="Enviar convite" onPress={send} loading={busy} disabled={!email.trim()} />
        )
      }>
      {sent ? (
        <EmptyState
          icon={MailCheck}
          title="Convite enviado"
          description={`Se existir uma conta com ${sent}, o convite aparece em Perfil → Parceiros. Vocês viram parceiros quando a pessoa aceitar.`}
        />
      ) : (
        <View style={styles.fields}>
          <Text style={[text.body.medium, { color: color.text.secondary }]}>
            Digite o e-mail que a pessoa usa no Rancho. O convite aparece para ela em Perfil → Parceiros.
          </Text>
          <TextField
            label="E-mail do parceiro"
            placeholder="nome@email.com"
            value={email}
            onChangeText={(v) => {
              setEmail(v);
              setError(null);
            }}
            error={error ?? undefined}
            keyboardType="email-address"
            autoCapitalize="none"
            autoCorrect={false}
            autoComplete="email"
            textContentType="emailAddress"
            returnKeyType="send"
            onSubmitEditing={send}
          />
        </View>
      )}
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  fields: {
    gap: space.md,
  },
});
