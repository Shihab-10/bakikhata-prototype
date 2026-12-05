import React from "react";
import { View, Text, StyleSheet } from "react-native";
import { R } from "@/constants/theme";
import { formatDate, formatMoneyMinor } from "@/lib/format";
import type { LedgerEntry } from "@/lib/localDb";
import { Pill } from "./UI";
import { useLanguage } from "@/i18n/LanguageContext";
import { getDemoCustomerName, getDemoNote } from "@/i18n/demoContent";
import { useTheme } from "@/theme/ThemeContext";

export function EntryRow({
  entry,
  isDemo = false,
}: {
  entry: LedgerEntry;
  isDemo?: boolean;
}) {
  const { t, language } = useLanguage();
  const { colors } = useTheme();
  const due = entry.entry_type === "DUE";
  const customerName = getDemoCustomerName(entry.customer_name, language, isDemo);

  let note = getDemoNote(entry.note, language, isDemo);
  if (entry.source === "VOICE" && note) {
    note = note.replace(/^(?:ভয়েস|Voice)\s*:\s*/, "");
    note = `${t("voice.notePrefix")}: ${note}`;
  }

  return (
    <View
      style={[
        s.row,
        {
          backgroundColor: colors.surface,
          borderColor: colors.line,
          borderLeftColor: due ? colors.red : colors.green,
        },
      ]}
    >
      <View style={{ flex: 1, gap: 5 }}>
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            gap: 8,
            flexWrap: "wrap",
          }}
        >
          <Pill
            text={due ? t("entryRow.due") : t("entryRow.payment")}
            tone={due ? "red" : "green"}
          />
          <Text style={[s.date, { color: colors.muted }]}>
            {formatDate(entry.business_date, language)}
          </Text>
        </View>

        <Text style={[s.note, { color: colors.ink }]}>
          {customerName ||
            note ||
            (due ? t("entryRow.dueFallback") : t("entryRow.paymentFallback"))}
        </Text>

        {note && customerName ? (
          <Text style={[s.date, { color: colors.muted }]}>{note}</Text>
        ) : null}

        <Text style={[s.status, { color: colors.muted }]}>
          {entry.sync_status === "SYNCED"
            ? t("entryRow.synced")
            : `${t("entryRow.local")} · ${t("entryRow.pending")}`}
        </Text>
      </View>

      <Text style={[s.amount, { color: due ? colors.red : colors.green }]}>
        {due ? "+" : "−"}
        {formatMoneyMinor(entry.amount_minor, language)}
      </Text>
    </View>
  );
}

const s = StyleSheet.create({
  row: {
    borderWidth: 1,
    borderLeftWidth: 4,
    borderRadius: R.md,
    padding: 13,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  date: { fontSize: 12 },
  note: { fontSize: 14, fontWeight: "700" },
  status: { fontSize: 11 },
  amount: { fontSize: 15, fontWeight: "900" },
});
