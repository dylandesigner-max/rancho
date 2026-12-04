import { router } from "expo-router";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { CabecalhoDaAba } from "@/components/navegacao/cabecalho-da-aba";
import { Avatar, ListItem } from "@/components/onda";
import { Grupo } from "@/components/perfil/grupo";
import { signOut } from "@/lib/auth";
import { showNotice } from "@/lib/notice";
import { usePartners } from "@/lib/partners";
import { usePushStatus, type PushStatus } from "@/lib/push";
import { goToWelcome } from "@/lib/session";
import { useStore, type Appearance } from "@/lib/store";
import { space, text, useOnda } from "@/theme/onda";

// Aba Perfil = menu (Figma: V2 · 5 · Navegação → Perfil; antes 14 · Meu perfil).

const appearanceLabel: Record<Appearance, string> = {
  system: "Automático",
  light: "Claro",
  dark: "Escuro",
};

const pushLabel: Record<Exclude<PushStatus, "unsupported">, string> = {
  on: "Ativados",
  off: "Desativados",
  blocked: "Bloqueados",
  install: "Instalar o app",
};

// PROVISÓRIO: os textos de Termos e Privacidade ainda não existem.
const soon = (what: string) =>
  showNotice(
    "Em breve",
    `${what} vai ser publicada junto com o serviço de contas.`,
  );

export default function Perfil() {
  const { color } = useOnda();
  const userName = useStore((s) => s.userName) ?? "";
  const userEmail = useStore((s) => s.userEmail);
  const photoUri = useStore((s) => s.photoUri);
  const appearance = useStore((s) => s.appearance);
  const push = usePushStatus();
  const partnerCount = usePartners((s) => s.partners.length);
  const inviteCount = usePartners((s) => s.received.length);
  const partnersValue =
    inviteCount > 0
      ? `${inviteCount} ${inviteCount === 1 ? "convite" : "convites"}`
      : partnerCount > 0
        ? `${partnerCount} ${partnerCount === 1 ? "parceiro" : "parceiros"}`
        : undefined;

  return (
      <SafeAreaView
        edges={["top"]}
        style={[styles.root, { backgroundColor: color.bg.canvas }]}
      >
        <CabecalhoDaAba title="Perfil" />
        <ScrollView contentContainerStyle={styles.content}>
          <View style={styles.head}>
            <Avatar
              name={userName}
              photoUri={photoUri}
              onPress={() => router.push("/foto-de-perfil")}
              accessibilityLabel="Foto de perfil"
            />
            <View style={styles.who}>
              <Text style={[text.heading.small, { color: color.text.primary }]}>
                {userName}
              </Text>
              {userEmail ? (
                <Text
                  style={[text.body.small, { color: color.text.secondary }]}
                >
                  {userEmail}
                </Text>
              ) : null}
            </View>
          </View>

          <Grupo title="Conta">
            <ListItem
              label="Dados pessoais"
              chevron
              onPress={() => router.push("/dados-pessoais")}
            />
            <ListItem
              label="Parceiros"
              value={partnersValue}
              chevron
              onPress={() => router.push("/parceiros")}
            />
            <ListItem label="Forma de entrada" value="E-mail" />
          </Grupo>

          <Grupo title="Preferências">
            {push && push !== "unsupported" ? (
              <ListItem
                label="Lembretes"
                value={pushLabel[push]}
                chevron
                onPress={() => router.push("/lembretes")}
              />
            ) : null}
            <ListItem
              label="Aparência"
              value={appearanceLabel[appearance]}
              chevron
              onPress={() => router.push("/aparencia")}
            />
          </Grupo>

          <Grupo title="Sobre o Rancho">
            <ListItem
              label="Termos de Uso"
              chevron
              onPress={() => soon("Os Termos de Uso")}
            />
            <ListItem
              label="Política de Privacidade"
              chevron
              onPress={() => soon("A Política de Privacidade")}
            />
          </Grupo>

          <Grupo>
            <ListItem
              label="Sair"
              onPress={async () => {
                await signOut();
                goToWelcome();
              }}
            />
            <ListItem
              label="Excluir conta"
              tone="danger"
              chevron
              onPress={() => router.push("/excluir-conta")}
            />
          </Grupo>
        </ScrollView>
      </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  content: {
    paddingHorizontal: space.xl,
    paddingTop: space.xs,
    paddingBottom: space.xl,
    gap: space.xl,
  },
  head: {
    flexDirection: "row",
    alignItems: "center",
    gap: space.sm,
  },
  who: {
    flex: 1,
    gap: space["3xs"],
  },
});
