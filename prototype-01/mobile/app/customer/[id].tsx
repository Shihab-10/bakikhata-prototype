import React, { useCallback, useState } from "react";
import { Text, View, Pressable, StyleSheet } from "react-native";
import { router, useFocusEffect, useLocalSearchParams } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { Screen } from "@/components/Screen";
import { Card, Button, Pill } from "@/components/UI";
import { EntryRow } from "@/components/EntryRow";
import { CustomerAvatar, buildCustomerAvatarMap } from "@/components/CustomerAvatar";
import { useLanguage } from "@/i18n/LanguageContext";
import { useDemoMode } from "@/i18n/useDemoMode";
import {
  getCustomer,
  customerEntries,
  listCustomers,
  type Customer,
  type LedgerEntry,
} from "@/lib/localDb";
import { getDemoCustomerFields } from "@/i18n/demoContent";
import { formatMoneyMinor } from "@/lib/format";
import { useTheme } from "@/theme/ThemeContext";
import type { ThemeColors } from "@/constants/theme";

export default function CustomerDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { t, language } = useLanguage();
  const { colors } = useTheme();
  const s = makeStyles(colors);
  const isDemo = useDemoMode();

  const [customer, setCustomer] = useState<Customer | null>(null);
  const [entries, setEntries] = useState<LedgerEntry[]>([]);
  const [avatarIndex, setAvatarIndex] = useState(0);
  const [loaded, setLoaded] = useState(false);

  useFocusEffect(
    useCallback(() => {
      let active = true;
      setLoaded(false);

      const load = async () => {
        if (!id) {
          if (active) {
            setCustomer(null);
            setEntries([]);
            setLoaded(true);
          }
          return;
        }

        const found = await getCustomer(id);
        if (!active) return;

        if (!found) {
          setCustomer(null);
          setEntries([]);
          setLoaded(true);
          return;
        }

        const [history, allCustomers] = await Promise.all([
          customerEntries(id),
          listCustomers(),
        ]);
        if (!active) return;
        const avatarMap = buildCustomerAvatarMap(allCustomers);
        setAvatarIndex(avatarMap.get(id) ?? 0);
        setCustomer(found);
        setEntries(
          history.map((entry) => ({ ...entry, customer_name: found.name }))
        );
        setLoaded(true);
      };

      void load().catch(() => {
        if (active) {
          setCustomer(null);
          setEntries([]);
          setLoaded(true);
        }
      });

      return () => {
        active = false;
      };
    }, [id])
  );

  const display = customer
    ? getDemoCustomerFields(customer, language, isDemo)
    : null;
  const due = (customer?.balance_minor ?? 0) > 0;

  return (
    <Screen style={{ padding: 18, paddingBottom: 36, gap: 15 }}>
      <Pressable
        onPress={() => router.back()}
        accessibilityRole="button"
        style={s.back}
      >
        <Ionicons name="arrow-back" size={20} color={colors.ink} />
        <Text style={s.backText}>{t("customer.back")}</Text>
      </Pressable>

      {!loaded ? (
        <Text style={s.message}>{t("customer.loading")}</Text>
      ) : !customer || !display ? (
        <Card style={s.empty}>
          <Ionicons name="person-remove-outline" size={28} color={colors.muted} />
          <Text style={s.message}>{t("errors.customerNotFound")}</Text>
        </Card>
      ) : (
        <>
          <Card style={s.profileCard}>
            <View style={s.profileHead}>
              <CustomerAvatar
                customerId={customer.id}
                index={avatarIndex}
                size={64}
                borderColor={colors.surface}
              />
              <View style={{ flex: 1, gap: 3 }}>
                <Text style={s.name}>{display.name}</Text>
                {!!display.alias && (
                  <Text style={s.secondary}>{display.alias}</Text>
                )}
              </View>
              <Pill
                text={
                  due
                    ? t("customer.dueStatus")
                    : customer.balance_minor < 0
                      ? t("customer.advanceStatus")
                      : t("customer.settledStatus")
                }
                tone={due ? "red" : "green"}
              />
            </View>

            <View style={s.details}>
              <View style={s.detailRow}>
                <Ionicons name="call-outline" size={16} color={colors.muted} />
                <Text style={s.secondary}>
                  {display.phone || t("common.noPhone")}
                </Text>
              </View>
              {!!display.area && (
                <View style={s.detailRow}>
                  <Ionicons
                    name="location-outline"
                    size={16}
                    color={colors.muted}
                  />
                  <Text style={s.secondary}>{display.area}</Text>
                </View>
              )}
            </View>

            <View style={s.balanceBox}>
              <Text style={s.balanceLabel}>{t("customer.balance")}</Text>
              <Text style={[s.balance, { color: due ? colors.red : colors.green }]}>
                {formatMoneyMinor(customer.balance_minor, language)}
              </Text>
            </View>
          </Card>

          <View style={s.actions}>
            <Button
              title={t("home.addDue")}
              variant="danger"
              onPress={() =>
                router.push({
                  pathname: "/entry",
                  params: { type: "DUE", customerId: customer.id },
                })
              }
              style={{ flex: 1 }}
            />
            <Button
              title={t("entry.receivePayment")}
              onPress={() =>
                router.push({
                  pathname: "/entry",
                  params: { type: "PAYMENT", customerId: customer.id },
                })
              }
              style={{ flex: 1 }}
            />
          </View>

          <View style={s.historyHead}>
            <Text style={s.sectionTitle}>{t("customer.history")}</Text>
            <Text style={s.count}>{entries.length}</Text>
          </View>

          {entries.length ? (
            entries.map((entry) => (
              <EntryRow key={entry.id} entry={entry} isDemo={isDemo} />
            ))
          ) : (
            <Card style={s.empty}>
              <Text style={s.message}>{t("customer.noEntries")}</Text>
            </Card>
          )}
        </>
      )}
    </Screen>
  );
}

function makeStyles(colors: ThemeColors) {
  return StyleSheet.create({
    back: { flexDirection: "row", alignItems: "center", gap: 8, minHeight: 36 },
    backText: { color: colors.ink, fontWeight: "800", fontSize: 13 },
    profileCard: { padding: 18, gap: 15 },
    profileHead: {
      flexDirection: "row",
      alignItems: "center",
      gap: 11,
    },
    name: { color: colors.ink, fontSize: 19, fontWeight: "900" },
    secondary: { color: colors.muted, fontSize: 12 },
    details: { gap: 8 },
    detailRow: { flexDirection: "row", alignItems: "center", gap: 8 },
    balanceBox: {
      padding: 15,
      borderRadius: 16,
      backgroundColor: colors.surface2,
      gap: 5,
    },
    balanceLabel: { color: colors.muted, fontSize: 12, fontWeight: "700" },
    balance: { fontSize: 26, fontWeight: "900", fontVariant: ["tabular-nums"] },
    actions: { flexDirection: "row", gap: 10 },
    historyHead: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      marginTop: 5,
    },
    sectionTitle: { color: colors.ink, fontSize: 17, fontWeight: "900" },
    count: {
      minWidth: 28,
      textAlign: "center",
      color: colors.green,
      backgroundColor: colors.greenSoft,
      borderRadius: 99,
      overflow: "hidden",
      paddingHorizontal: 8,
      paddingVertical: 4,
      fontSize: 11,
      fontWeight: "800",
    },
    empty: { alignItems: "center", paddingVertical: 24 },
    message: { color: colors.muted, fontSize: 13, textAlign: "center" },
  });
}
