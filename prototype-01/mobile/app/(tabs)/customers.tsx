import React, { useCallback, useMemo, useState } from "react";
import {
  View,
  Text,
  TextInput,
  Pressable,
  Modal,
  Alert,
  StyleSheet,
} from "react-native";
import { router, useFocusEffect } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { Screen } from "@/components/Screen";
import { Button, Card, Field } from "@/components/UI";
import { CustomerRow } from "@/components/CustomerRow";
import { buildCustomerAvatarMap } from "@/components/CustomerAvatar";
import { useLanguage } from "@/i18n/LanguageContext";
import { localizeErrorMessage } from "@/i18n/errorMessages";
import { useDemoMode } from "@/i18n/useDemoMode";
import {
  addCustomerLocal,
  listCustomers,
  type Customer,
} from "@/lib/localDb";
import { syncPendingOperations } from "@/lib/sync";
import { useTheme } from "@/theme/ThemeContext";
import type { ThemeColors } from "@/constants/theme";

export default function Customers() {
  const { t, language } = useLanguage();
  const { colors } = useTheme();
  const s = makeStyles(colors);
  const isDemo = useDemoMode();

  const [items, setItems] = useState<Customer[]>([]);
  const [search, setSearch] = useState("");
  const [modal, setModal] = useState(false);
  const [saving, setSaving] = useState(false);
  const [name, setName] = useState("");
  const [alias, setAlias] = useState("");
  const [phone, setPhone] = useState("");
  const [area, setArea] = useState("");

  const load = useCallback(async () => {
    setItems(await listCustomers());
  }, []);

  const avatarIndices = useMemo(() => buildCustomerAvatarMap(items), [items]);
  const normalizedSearch = search.trim().toLocaleLowerCase();
  const visibleItems = normalizedSearch
    ? items.filter((customer) =>
        [customer.name, customer.alias, customer.phone, customer.area]
          .filter(Boolean)
          .some((value) => String(value).toLocaleLowerCase().includes(normalizedSearch))
      )
    : items;

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load])
  );

  const save = async () => {
    if (saving) return;
    if (!name.trim()) {
      Alert.alert(t("customers.nameRequired"), t("customers.nameRequiredMessage"));
      return;
    }
    setSaving(true);
    try {
      await addCustomerLocal({ name, alias, phone, area });
      try {
        await syncPendingOperations();
      } catch {
        // The customer is already safely stored offline.
      }
      setModal(false);
      setName("");
      setAlias("");
      setPhone("");
      setArea("");
      await load();
    } catch (error) {
      Alert.alert(
        t("customers.saveFailed"),
        localizeErrorMessage(error, language, t)
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <Screen style={{ padding: 18, paddingBottom: 36, gap: 15 }}>
      <View style={s.top}>
        <View style={{ flex: 1 }}>
          <Text style={s.title}>{t("customers.title")}</Text>
          <Text style={s.sub}>{t("customers.count", { count: items.length })}</Text>
        </View>
        <Pressable
          onPress={() => setModal(true)}
          accessibilityRole="button"
          style={({ pressed }) => [s.add, pressed && { opacity: 0.85 }]}
        >
          <Ionicons name="add" size={22} color={colors.white} />
          <Text style={s.addText}>{t("customers.add")}</Text>
        </Pressable>
      </View>

      <View style={s.search}>
        <Ionicons name="search" size={19} color={colors.muted} />
        <TextInput
          value={search}
          onChangeText={setSearch}
          placeholder={t("customers.search")}
          placeholderTextColor={colors.muted}
          style={[s.searchInput, { color: colors.ink }]}
          returnKeyType="search"
        />
        {!!search && (
          <Pressable onPress={() => setSearch("")} accessibilityRole="button">
            <Ionicons name="close-circle" size={18} color={colors.muted} />
          </Pressable>
        )}
      </View>

      {visibleItems.map((customer) => (
        <CustomerRow
          key={customer.id}
          customer={customer}
          isDemo={isDemo}
          avatarIndex={avatarIndices.get(customer.id)}
          onPress={() =>
            router.push({
              pathname: "/customer/[id]",
              params: { id: customer.id },
            })
          }
        />
      ))}

      {!visibleItems.length && (
        <Card style={s.emptyCard}>
          <Ionicons name="people-outline" size={26} color={colors.muted} />
          <Text style={s.emptyText}>
            {t("customers.empty")} {t("customers.emptyHint")}
          </Text>
        </Card>
      )}

      <Modal
        visible={modal}
        animationType="slide"
        transparent
        onRequestClose={() => setModal(false)}
      >
        <View style={s.overlay}>
          <View style={s.sheet}>
            <View style={s.sheetHeader}>
              <Text style={s.sheetTitle}>{t("customers.new")}</Text>
              <Pressable
                onPress={() => setModal(false)}
                accessibilityRole="button"
                hitSlop={10}
              >
                <Ionicons name="close" size={23} color={colors.muted} />
              </Pressable>
            </View>
            <Field
              label={`${t("customers.name")} *`}
              value={name}
              onChangeText={setName}
              placeholder={t("customers.namePlaceholder")}
            />
            <Field
              label={t("customers.alias")}
              value={alias}
              onChangeText={setAlias}
              placeholder={t("customers.aliasPlaceholder")}
            />
            <Field
              label={t("customers.phone")}
              value={phone}
              onChangeText={setPhone}
              keyboardType="phone-pad"
              placeholder={t("customers.phonePlaceholder")}
            />
            <Field
              label={t("customers.area")}
              value={area}
              onChangeText={setArea}
              placeholder={t("customers.areaPlaceholder")}
            />
            <Button
              title={saving ? t("common.saving") : t("customers.save")}
              onPress={save}
              disabled={saving}
            />
            <Button
              title={t("common.cancel")}
              variant="soft"
              onPress={() => setModal(false)}
            />
          </View>
        </View>
      </Modal>
    </Screen>
  );
}

function CustomerRowRoute({
  customer,
  isDemo,
}: {
  customer: Customer;
  isDemo: boolean;
}) {
  const { colors } = useTheme();
  return (
    <CustomerRow
      customer={customer}
      isDemo={isDemo}
      onPress={() =>
        router.push({
          pathname: "/customer/[id]",
          params: { id: customer.id },
        })
      }
    />
  );
}

function makeStyles(colors: ThemeColors) {
  return StyleSheet.create({
    top: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
      gap: 12,
    },
    title: { fontSize: 24, fontWeight: "900", color: colors.ink },
    sub: { fontSize: 12, color: colors.muted, marginTop: 3 },
    add: {
      backgroundColor: colors.greenStrong,
      minHeight: 44,
      borderRadius: 14,
      paddingHorizontal: 14,
      flexDirection: "row",
      alignItems: "center",
      gap: 4,
    },
    addText: { color: colors.white, fontWeight: "900" },
    search: {
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.line,
      borderRadius: 15,
      minHeight: 52,
      paddingHorizontal: 14,
      flexDirection: "row",
      alignItems: "center",
      gap: 10,
    },
    searchInput: { flex: 1, fontSize: 15, minHeight: 50 },
    emptyCard: { alignItems: "center", paddingVertical: 24 },
    emptyText: { color: colors.muted, textAlign: "center", fontSize: 12 },
    overlay: {
      flex: 1,
      backgroundColor: "rgba(15,23,42,0.55)",
      justifyContent: "flex-end",
    },
    sheet: {
      backgroundColor: colors.bg,
      padding: 20,
      paddingBottom: 30,
      borderTopLeftRadius: 24,
      borderTopRightRadius: 24,
      gap: 13,
    },
    sheetHeader: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
    },
    sheetTitle: { fontSize: 22, fontWeight: "900", color: colors.ink },
  });
}
