import { router } from 'expo-router';
import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Avatar, Button, TextField, TopBar } from '@/components/onda';
import { syncProfile } from '@/lib/profile';
import { actions, useStore } from '@/lib/store';
import { space, useOnda } from '@/theme/onda';

// Dados pessoais (Figma: V2 · 5 · Navegação → Dados pessoais; substitui a 15 · Editar perfil).
// Foto, nome, e-mail (só leitura) e os opcionais Aniversário e Telefone. Sem CPF (LGPD).

/** "0512" → "05/12". */
const maskBirthday = (v: string) => {
  const d = v.replace(/\D/g, '').slice(0, 4);
  return d.length <= 2 ? d : `${d.slice(0, 2)}/${d.slice(2)}`;
};

const validBirthday = (v: string) => {
  const m = /^(\d{2})\/(\d{2})$/.exec(v);
  if (!m) return false;
  const day = Number(m[1]);
  const month = Number(m[2]);
  // 2024 é bissexto: aceita 29/02.
  return month >= 1 && month <= 12 && day >= 1 && day <= new Date(2024, month, 0).getDate();
};

/** Dígitos → "(11) 91234-5678" ou "(11) 1234-5678". */
const maskPhone = (digits: string) => {
  const d = digits.slice(0, 11);
  if (d.length <= 2) return d.length ? `(${d}` : '';
  const rest = d.slice(2);
  const split = d.length === 11 ? 5 : 4;
  return rest.length <= split ? `(${d.slice(0, 2)}) ${rest}` : `(${d.slice(0, 2)}) ${rest.slice(0, split)}-${rest.slice(split)}`;
};

export default function DadosPessoais() {
  const { color } = useOnda();
  const current = useStore((s) => s.userName) ?? '';
  const email = useStore((s) => s.userEmail) ?? '';
  const photoUri = useStore((s) => s.photoUri);
  const savedBirthday = useStore((s) => s.userBirthday) ?? '';
  const savedPhone = useStore((s) => s.userPhone) ?? '';
  const [name, setName] = useState(current);
  const [birthday, setBirthday] = useState(savedBirthday);
  const [phone, setPhone] = useState(savedPhone);

  const emptyName = name.trim().length === 0;
  const birthdayError = birthday.length > 0 && !validBirthday(birthday) ? 'Use dia e mês, como 05/12.' : undefined;
  const phoneError = phone.length > 0 && phone.length < 10 ? 'Digite o DDD e o número.' : undefined;
  const canSave = !emptyName && !birthdayError && !phoneError;

  const save = () => {
    if (name.trim() !== current) actions.setUserName(name.trim());
    if (birthday !== savedBirthday || phone !== savedPhone) actions.setUserDetails(birthday || null, phone || null);
    syncProfile();
    router.back();
  };

  return (
    <SafeAreaView edges={['top', 'bottom']} style={[styles.root, { backgroundColor: color.bg.canvas }]}>
      <TopBar title="Dados pessoais" />
      <ScrollView style={styles.root} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <View style={styles.photo}>
          <Avatar
            name={name || current}
            photoUri={photoUri}
            size="large"
            showEditBadge
            onPress={() => router.push('/foto-de-perfil')}
            accessibilityLabel="Foto de perfil"
          />
        </View>
        <TextField
          label="Nome"
          value={name}
          onChangeText={setName}
          autoCapitalize="words"
          autoComplete="name"
          error={emptyName ? 'Digite seu nome.' : undefined}
        />
        <TextField label="E-mail" value={email} editable={false} helper="É o e-mail da sua conta; não muda por aqui." />
        <TextField
          label="Aniversário (opcional)"
          value={birthday}
          onChangeText={(v) => setBirthday(maskBirthday(v))}
          placeholder="dd/mm"
          keyboardType="number-pad"
          maxLength={5}
          error={birthdayError}
        />
        <TextField
          label="Telefone (opcional)"
          value={maskPhone(phone)}
          onChangeText={(v) => setPhone(v.replace(/\D/g, '').slice(0, 11))}
          placeholder="(00) 00000-0000"
          keyboardType="phone-pad"
          autoComplete="tel"
          helper="Aparece para os seus parceiros de compra."
          error={phoneError}
        />
      </ScrollView>
      <View style={styles.footer}>
        <Button label="Salvar" disabled={!canSave} onPress={save} />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  content: {
    paddingHorizontal: space.xl,
    paddingTop: space.xl,
    paddingBottom: space.xl,
    gap: space.lg,
  },
  photo: {
    alignItems: 'center',
  },
  footer: {
    paddingHorizontal: space.xl,
    paddingBottom: space.xs,
  },
});
