import React, { useEffect, useState } from "react";
import {
  Text,
  View,
  StyleSheet,
  Alert,
  Pressable,
} from "react-native";
import { router } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import * as Network from "expo-network";
import { Screen } from "@/components/Screen";
import { Card, Button, Pill } from "@/components/UI";
import { clearToken, isDemoMode } from "@/lib/auth";
import { getPendingCount } from "@/lib/localDb";
import { syncPendingOperations } from "@/lib/sync";
import { getApiBaseUrl } from "@/lib/api";
import { useLanguage } from "@/i18n/LanguageContext";
import { getSyncMessage } from "@/i18n/syncMessages";
import { localizeErrorMessage } from "@/i18n/errorMessages";
import { useTheme, type ThemeMode } from "@/theme/ThemeContext";
import type { ThemeColors } from "@/constants/theme";

export default function Settings() {
  const { language, setLanguage, t } = useLanguage();
  const { mode, setMode, colors } = useTheme();
  const s = makeStyles(colors);

  const [pending, setPending] = useState(0);
  const [demo, setDemo] = useState(false);
  const [online, setOnline] = useState(false);
  const [busy, setBusy] = useState(false);
  const [api, setApi] = useState("");

  const load = async () => {
    setPending(await getPendingCount());
    setDemo(await isDemoMode());
    const network = await Network.getNetworkStateAsync();
    setOnline(!!network.isConnected);
    setApi(getApiBaseUrl());
  };

  useEffect(() => {
    void load();
  }, []);

  const sync = async () => {
    setBusy(true);
    try {
      const result = await syncPendingOperations();
      Alert.alert(t("settings.syncNow"), getSyncMessage(result, t));
    } catch (error) {
      Alert.alert(
        t("settings.syncFailed"),
        localizeErrorMessage(error, language, t)
      );
    } finally {
      setBusy(false);
      await load();
    }
  };

  const logout = async () => {
    await clearToken();
    router.replace("/welcome");
  };

  const themeOptions: {
    value: ThemeMode;
    label: string;
    icon: "sunny-outline" | "moon-outline" | "phone-portrait-outline";
  }[] = [
    { value: "light", label: t("settings.themeLight"), icon: "sunny-outline" },
    { value: "dark", label: t("settings.themeDark"), icon: "moon-outline" },
    { value: "system", label: t("settings.themeSystem"), icon: "phone-portrait-outline" },
  ];

  return (
    <Screen style={{ padding: 18, paddingBottom: 36, gap: 16 }}>
      <Text style={s.title}>{t("settings.title")}</Text>

      <Card>
        <Text style={s.cardTitle}>{t("settings.language")}</Text>
        <Text style={s.sub}>{t("settings.languageHint")}</Text>
        <View style={s.optionList}>
          {(
            [
              { value: "bn", label: t("settings.languageBangla"), flag: "🇧🇩" },
              { value: "en", label: t("settings.languageEnglish"), flag: "🇬🇧" },
            ] as const
          ).map((option) => {
            const selected = language === option.value;
            return (
              <Pressable
                key={option.value}
                accessibilityRole="button"
                accessibilityState={{ selected }}
                onPress={() => void setLanguage(option.value)}
                style={({ pressed }) => [
                  s.option,
                  selected && s.optionSelected,
                  pressed && s.optionPressed,
                ]}
              >
                <View style={s.optionLeft}>
                  <Text style={s.flag}>{option.flag}</Text>
                  <Text style={s.optionName}>{option.label}</Text>
                </View>
                <Ionicons
                  name={selected ? "checkmark-circle" : "ellipse-outline"}
                  size={22}
                  color={selected ? colors.green : colors.muted}
                />
              </Pressable>
            );
          })}
        </View>
      </Card>

      <Card>
        <Text style={s.cardTitle}>{t("settings.appearance")}</Text>
        <Text style={s.sub}>{t("settings.appearanceHint")}</Text>
        <View style={s.themeOptions}>
          {themeOptions.map((option) => {
            const selected = mode === option.value;
            return (
              <Pressable
                key={option.value}
                accessibilityRole="button"
                accessibilityState={{ selected }}
                onPress={() => void setMode(option.value)}
                style={({ pressed }) => [
                  s.themeOption,
                  selected && s.themeOptionSelected,
                  pressed && { opacity: 0.8 },
                ]}
              >
                <Ionicons
                  name={option.icon}
                  size={19}
                  color={selected ? colors.green : colors.muted}
                />
                <Text
                  style={[
                    s.themeOptionText,
                    selected && { color: colors.green },
                  ]}
                >
                  {option.label}
                </Text>
                {selected ? (
                  <Ionicons
                    name="checkmark-circle"
                    size={17}
                    color={colors.green}
                  />
                ) : null}
              </Pressable>
            );
          })}
        </View>
      </Card>

      <Card>
        <View style={s.row}>
          <Text style={s.cardTitle}>{t("settings.connection")}</Text>
          <Pill
            text={online ? t("common.online") : t("common.offline")}
            tone={online ? "green" : "amber"}
          />
        </View>
        <Text style={s.sub}>
          {t("settings.pendingEntries", { count: pending })}
        </Text>
        <Text style={s.sub}>
          {t("settings.mode")}: {t(demo ? "settings.demo" : "settings.account")}
        </Text>
        <Button
          title={busy ? t("settings.syncing") : t("settings.syncNow")}
          onPress={sync}
          disabled={busy}
        />
      </Card>

      <Card>
        <Text style={s.cardTitle}>{t("settings.accountShop")}</Text>
        <Text style={s.sub}>
          {t("settings.backend")}: {api}
        </Text>
        <Text style={s.sub}>{t("settings.subscription")}</Text>
        <Button
          title={t("settings.loginAnother")}
          variant="soft"
          onPress={logout}
        />
      </Card>

      <Card>
        <Text style={s.cardTitle}>{t("settings.dataSecurity")}</Text>
        <View style={s.infoRow}>
          <Ionicons name="phone-portrait-outline" size={20} color={colors.green} />
          <Text style={s.sub}>{t("settings.localSave")}</Text>
        </View>
        <View style={s.infoRow}>
          <Ionicons name="shield-checkmark-outline" size={20} color={colors.green} />
          <Text style={s.sub}>{t("settings.voiceConfirm")}</Text>
        </View>
        <View style={s.infoRow}>
          <Ionicons name="cloud-outline" size={20} color={colors.green} />
          <Text style={s.sub}>{t("settings.backup")}</Text>
        </View>
      </Card>

      <Text style={s.version}>{t("settings.version")}</Text>
    </Screen>
  );
}

function makeStyles(colors: ThemeColors) {
  return StyleSheet.create({
    title: { fontSize: 25, fontWeight: "900", color: colors.ink },
    row: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      gap: 10,
    },
    cardTitle: { fontSize: 16, fontWeight: "900", color: colors.ink },
    sub: { fontSize: 12, color: colors.muted, lineHeight: 19, flexShrink: 1 },
    optionList: { gap: 10 },
    option: {
      minHeight: 62,
      borderWidth: 1,
      borderColor: colors.line,
      borderRadius: 15,
      padding: 13,
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      backgroundColor: colors.surface,
    },
    optionSelected: {
      borderColor: colors.green,
      backgroundColor: colors.greenSoft,
    },
    optionPressed: { opacity: 0.82 },
    optionLeft: { flexDirection: "row", alignItems: "center", gap: 12 },
    flag: { fontSize: 24 },
    optionName: { fontSize: 14, fontWeight: "800", color: colors.ink },
    themeOptions: { flexDirection: "row", gap: 8 },
    themeOption: {
      flex: 1,
      minWidth: 0,
      minHeight: 78,
      borderWidth: 1,
      borderColor: colors.line,
      borderRadius: 14,
      paddingHorizontal: 7,
      paddingVertical: 10,
      alignItems: "center",
      justifyContent: "center",
      gap: 6,
      backgroundColor: colors.surface,
    },
    themeOptionSelected: {
      borderColor: colors.green,
      backgroundColor: colors.greenSoft,
    },
    themeOptionText: {
      color: colors.ink,
      fontSize: 11,
      fontWeight: "800",
      textAlign: "center",
    },
    infoRow: { flexDirection: "row", alignItems: "center", gap: 10 },
    version: { fontSize: 11, color: colors.muted, textAlign: "center" },
  });
}
