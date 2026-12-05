import React, { useCallback, useState } from "react";
import { Text, View, StyleSheet } from "react-native";
import { useFocusEffect } from "expo-router";
import { Screen } from "@/components/Screen";
import { EntryRow } from "@/components/EntryRow";
import { useLanguage } from "@/i18n/LanguageContext";
import { listEntries, type LedgerEntry } from "@/lib/localDb";
import { useDemoMode } from "@/i18n/useDemoMode";
import { useTheme } from "@/theme/ThemeContext";
import type { ThemeColors } from "@/constants/theme";

export default function History() {
  const { t } = useLanguage();
  const { colors } = useTheme();
  const s = makeStyles(colors);
  const isDemo = useDemoMode();
  const [items, setItems] = useState<LedgerEntry[]>([]);

  useFocusEffect(
    useCallback(() => {
      let active = true;
      listEntries()
        .then((entries) => {
          if (active) setItems(entries);
        })
        .catch(() => {
          if (active) setItems([]);
        });
      return () => {
        active = false;
      };
    }, [])
  );

  return (
    <Screen style={{ padding: 18, paddingBottom: 36, gap: 15 }}>
      <View style={{ gap: 4 }}>
        <Text style={s.title}>{t("history.title")}</Text>
        <Text style={s.sub}>{t("history.subtitle")}</Text>
      </View>
      {items.length > 0
        ? items.map((entry) => (
            <EntryRow key={entry.id} entry={entry} isDemo={isDemo} />
          ))
        : <Text style={s.empty}>{t("common.noTransactions")}</Text>}
    </Screen>
  );
}

function makeStyles(colors: ThemeColors) {
  return StyleSheet.create({
    title: { fontSize: 24, fontWeight: "900", color: colors.ink },
    sub: { fontSize: 13, color: colors.muted },
    empty: {
      fontSize: 14,
      color: colors.muted,
      textAlign: "center",
      paddingVertical: 28,
    },
  });
}
