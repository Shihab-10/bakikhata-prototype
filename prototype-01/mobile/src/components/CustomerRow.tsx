import React from "react";
import { Pressable, Text, View, StyleSheet } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { R } from "@/constants/theme";
import { formatMoneyMinor } from "@/lib/format";
import { useLanguage } from "@/i18n/LanguageContext";
import { getDemoCustomerFields } from "@/i18n/demoContent";
import { CustomerAvatar } from "@/components/CustomerAvatar";
import type { Customer } from "@/lib/localDb";
import { useTheme } from "@/theme/ThemeContext";

export function CustomerRow({
  customer,
  onPress,
  isDemo = false,
  avatarIndex,
}: {
  customer: Customer;
  onPress: () => void;
  isDemo?: boolean;
  avatarIndex?: number;
}) {
  const { t, language } = useLanguage();
  const { colors } = useTheme();
  const displayCustomer = getDemoCustomerFields(customer, language, isDemo);
  const due = customer.balance_minor > 0;
  const secondary =
    displayCustomer.area || customer.phone || t("common.customer");

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      style={({ pressed }) => [
        s.row,
        {
          backgroundColor: colors.surface,
          borderColor: colors.line,
          opacity: pressed ? 0.82 : 1,
        },
      ]}
    >
      <CustomerAvatar
        customerId={customer.id}
        index={avatarIndex}
        size={48}
        borderColor={colors.surface}
      />

      <View style={{ flex: 1, gap: 4 }}>
        <Text style={[s.name, { color: colors.ink }]}>
          {displayCustomer.name}
          {displayCustomer.alias ? ` (${displayCustomer.alias})` : ""}
        </Text>
        <Text style={[s.sub, { color: colors.muted }]}>{secondary}</Text>
      </View>

      <View style={{ alignItems: "flex-end", gap: 4 }}>
        <Text style={[s.money, { color: due ? colors.red : colors.green }]}>
          {formatMoneyMinor(customer.balance_minor, language)}
        </Text>
        <Text style={[s.sub, { color: colors.muted }]}>
          {due
            ? t("customer.dueStatus")
            : customer.balance_minor < 0
              ? t("customer.advanceStatus")
              : t("customer.settledStatus")}
        </Text>
      </View>

      <Ionicons name="chevron-forward" size={17} color={colors.muted} />
    </Pressable>
  );
}

const s = StyleSheet.create({
  row: {
    borderWidth: 1,
    borderRadius: R.md,
    padding: 13,
    flexDirection: "row",
    alignItems: "center",
    gap: 11,
  },
  name: { fontSize: 15, fontWeight: "800" },
  sub: { fontSize: 12 },
  money: { fontSize: 16, fontWeight: "900", fontVariant: ["tabular-nums"] },
});
