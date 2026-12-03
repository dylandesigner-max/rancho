import { Tabs, type BottomTabBarProps } from 'expo-router/js-tabs';
import type { LucideIcon } from 'lucide-react-native';
import CalendarDays from 'lucide-react-native/icons/calendar-days';
import CircleUserRound from 'lucide-react-native/icons/circle-user-round';
import ReceiptText from 'lucide-react-native/icons/receipt-text';
import ShoppingBasket from 'lucide-react-native/icons/shopping-basket';

import { TabBar, TabBarItem } from '@/components/onda';
import { useOnda } from '@/theme/onda';

// Barra de navegação inferior (Figma: V2 · 5 · Navegação, componente TabBar).
// As telas abertas a partir das abas (compra, fechamento, dados pessoais…) ficam no Stack
// da raiz, por cima, e ocupam a tela toda, sem a barra.

const TABS: Record<string, { label: string; icon: LucideIcon }> = {
  inicio: { label: 'Compras', icon: ShoppingBasket },
  agenda: { label: 'Agenda', icon: CalendarDays },
  historico: { label: 'Histórico', icon: ReceiptText },
  perfil: { label: 'Perfil', icon: CircleUserRound },
};

function Barra({ state, navigation, insets }: BottomTabBarProps) {
  return (
    <TabBar bottomInset={insets.bottom}>
      {state.routes.map((route, index) => {
        const tab = TABS[route.name];
        if (!tab) return null;
        const active = state.index === index;
        return (
          <TabBarItem
            key={route.key}
            label={tab.label}
            icon={tab.icon}
            active={active}
            onPress={() => {
              const event = navigation.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
              if (!active && !event.defaultPrevented) navigation.navigate(route.name, route.params);
            }}
            onLongPress={() => navigation.emit({ type: 'tabLongPress', target: route.key })}
          />
        );
      })}
    </TabBar>
  );
}

export default function TabsLayout() {
  const { color } = useOnda();
  return (
    <Tabs
      tabBar={(props) => <Barra {...props} />}
      screenOptions={{ headerShown: false, sceneStyle: { backgroundColor: color.bg.canvas } }}>
      <Tabs.Screen name="inicio" />
      <Tabs.Screen name="agenda" />
      <Tabs.Screen name="historico" />
      <Tabs.Screen name="perfil" />
    </Tabs>
  );
}
