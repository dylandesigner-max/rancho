import Bell from 'lucide-react-native/icons/bell';
import BellOff from 'lucide-react-native/icons/bell-off';
import { StyleSheet, View } from 'react-native';

import { BottomSheet, Button, EmptyState } from '@/components/onda';
import { space } from '@/theme/onda';

// V2 · 7 · Lembretes: folha depois de agendar com lembrete. 'off' = pede a permissão;
// 'install' = iPhone pelo Safari, que só recebe avisos com o app na Tela de Início.

type AtivarLembretesSheetProps = {
  visible: boolean;
  kind: 'off' | 'install';
  onActivate: () => void;
  onInstall: () => void;
  onClose: () => void;
};

export function AtivarLembretesSheet({ visible, kind, onActivate, onInstall, onClose }: AtivarLembretesSheetProps) {
  const install = kind === 'install';
  return (
    <BottomSheet
      visible={visible}
      title="Lembretes"
      onClose={onClose}
      footer={
        <View style={styles.footer}>
          <Button
            label={install ? 'Como instalar' : 'Ativar lembretes'}
            onPress={install ? onInstall : onActivate}
          />
          <Button variant="ghost" label="Agora não" onPress={onClose} />
        </View>
      }>
      <EmptyState
        icon={install ? BellOff : Bell}
        title={install ? 'Instale o Rancho para receber lembretes' : 'Quer receber os lembretes?'}
        description={
          install
            ? 'No iPhone, os avisos só chegam com o app na Tela de Início. Leva menos de um minuto.'
            : 'Avisamos no celular antes de cada compra agendada, nos horários que você escolheu.'
        }
      />
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  footer: {
    gap: space.xs,
  },
});
