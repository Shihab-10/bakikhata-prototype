import { StyleSheet, View } from "react-native";
import type { ComponentProps } from "react";
import { Tabs } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useLanguage } from "@/i18n/LanguageContext";
import { useTheme } from "@/theme/ThemeContext";

export default function TabLayout() {
  const { t } = useLanguage();
  const { colors } = useTheme();

  const icon = (name: ComponentProps<typeof Ionicons>["name"]) =>
    ({ focused, size }: { focused: boolean; size: number }) => (
      <View
        style={[
          styles.iconWrap,
          focused && { backgroundColor: colors.greenSoft },
        ]}
      >
        <Ionicons
          name={name}
          color={focused ? colors.greenStrong : colors.muted}
          size={focused ? Math.max(size, 22) : size}
        />
      </View>
    );

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.greenStrong,
        tabBarInactiveTintColor: colors.muted,
        tabBarStyle: {
          height: 78,
          paddingTop: 5,
          paddingBottom: 8,
          backgroundColor: colors.surface,
          borderTopColor: colors.line,
          borderTopWidth: 1,
          elevation: 12,
          shadowColor: colors.shadow,
          shadowOpacity: 0.08,
          shadowRadius: 12,
          shadowOffset: { width: 0, height: -4 },
        },
        tabBarItemStyle: { paddingVertical: 1 },
        tabBarIconStyle: { marginBottom: 0 },
        tabBarLabelStyle: {
          fontSize: 10,
          lineHeight: 14,
          fontWeight: "800",
          marginTop: 1,
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: t("nav.home"),
          tabBarIcon: icon("home"),
        }}
      />
      <Tabs.Screen
        name="customers"
        options={{
          title: t("nav.customers"),
          tabBarIcon: icon("people-outline"),
        }}
      />
      <Tabs.Screen
        name="history"
        options={{
          title: t("nav.history"),
          tabBarIcon: icon("receipt-outline"),
        }}
      />
      <Tabs.Screen
        name="settings"
        options={{
          title: t("nav.more"),
          tabBarIcon: icon("settings-outline"),
        }}
      />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  iconWrap: {
    minWidth: 48,
    minHeight: 32,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
});
