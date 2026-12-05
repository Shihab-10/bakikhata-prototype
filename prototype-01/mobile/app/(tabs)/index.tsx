import React, { useCallback, useMemo, useState } from "react";
import {
  Image,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { router, useFocusEffect } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { Screen } from "@/components/Screen";
import { CustomerAvatar, buildCustomerAvatarMap } from "@/components/CustomerAvatar";
import { useLanguage } from "@/i18n/LanguageContext";
import { getDemoCustomerFields, getDemoCustomerName } from "@/i18n/demoContent";
import { localizeErrorMessage, } from "@/i18n/errorMessages";
import { getSyncMessage } from "@/i18n/syncMessages";
import { useDemoMode } from "@/i18n/useDemoMode";
import { formatDate, formatMoneyMinor, localizeDigits, todayISO } from "@/lib/format";
import {
  dashboardSummary,
  listCustomers,
  listEntries,
  getUnreadNotificationCount,
  type Customer,
  type Dashboard,
  type LedgerEntry,
} from "@/lib/localDb";
import { syncPendingOperations, type SyncResult } from "@/lib/sync";
import { useTheme } from "@/theme/ThemeContext";
import type { ThemeColors } from "@/constants/theme";

const WALLET_ILLUSTRATION = require("../../assets/wallet-hero.png");

function formatActivityTime(
  entry: LedgerEntry,
  language: "bn" | "en",
  todayLabel: string
): string {
  const dateLabel =
    entry.business_date === todayISO()
      ? todayLabel
      : formatDate(entry.business_date, language);

  try {
    const timeLabel = new Intl.DateTimeFormat(
      language === "bn" ? "bn-BD" : "en-BD",
      {
        hour: "numeric",
        minute: "2-digit",
        timeZone: "Asia/Dhaka",
      }
    ).format(new Date(entry.created_at));
    return `${dateLabel}, ${timeLabel}`;
  } catch {
    return dateLabel;
  }
}

export default function Home() {
  const { t, language } = useLanguage();
  const { colors, resolvedTheme } = useTheme();
  const s = makeStyles(colors, resolvedTheme);
  const isDemo = useDemoMode();

  const [summary, setSummary] = useState<Dashboard | null>(null);
  const [allCustomers, setAllCustomers] = useState<Customer[]>([]);
  const [entries, setEntries] = useState<LedgerEntry[]>([]);
  const [unreadNotifications, setUnreadNotifications] = useState(0);
  const [refreshing, setRefreshing] = useState(false);
  const [syncResult, setSyncResult] = useState<SyncResult | null>(null);
  const [syncError, setSyncError] = useState<unknown>(null);

  const avatarIndices = useMemo(
    () => buildCustomerAvatarMap(allCustomers),
    [allCustomers]
  );
  const customerById = useMemo(
    () => new Map(allCustomers.map((customer) => [customer.id, customer])),
    [allCustomers]
  );

  const load = useCallback(async () => {
    const [nextSummary, nextCustomers, nextEntries, unreadCount] = await Promise.all([
      dashboardSummary(),
      listCustomers(),
      listEntries(2),
      getUnreadNotificationCount(),
    ]);
    setSummary(nextSummary);
    setAllCustomers(nextCustomers);
    setEntries(nextEntries);
    setUnreadNotifications(unreadCount);
  }, []);

  useFocusEffect(
    useCallback(() => {
      void load().catch(() => undefined);
    }, [load])
  );

  const refresh = async () => {
    if (refreshing) return;
    setRefreshing(true);
    try {
      const result = await syncPendingOperations();
      setSyncResult(result);
      setSyncError(null);
      await load();
    } catch (error) {
      setSyncResult(null);
      setSyncError(error);
      await load().catch(() => undefined);
    } finally {
      setRefreshing(false);
    }
  };

  const syncLabel = syncResult
    ? getSyncMessage(syncResult, t)
    : syncError
      ? localizeErrorMessage(syncError, language, t)
      : t("home.savedOnDevice");

  return (
    <Screen
      style={{
        paddingHorizontal: 16,
        paddingTop: 12,
        paddingBottom: 24,
        gap: 14,
        width: "100%",
        maxWidth: 560,
        alignSelf: "center",
      }}
    >
      <View style={s.header}>
        <View style={s.brand}>
          <View style={s.brandMark}>
            <Ionicons name="book-outline" size={25} color={colors.white} />
          </View>
          <View style={{ flex: 1, minWidth: 0 }}>
            <Text style={s.brandName}>BakiKhata</Text>
            <Text style={s.brandSub}>{t("home.appName")}</Text>
          </View>
        </View>

        <View style={s.headerActions}>
          <Pressable
            onPress={() => void refresh()}
            accessibilityRole="button"
            accessibilityLabel={syncLabel}
            style={({ pressed }) => [s.syncPill, pressed && { opacity: 0.78 }]}
          >
            <Ionicons
              name={syncError ? "cloud-offline-outline" : "cloud-done-outline"}
              color={syncError ? colors.amber : colors.green}
              size={19}
            />
            <View style={{ gap: 1, flexShrink: 1 }}>
              <Text style={s.syncTitle}>{t("home.syncStatus")}</Text>
              <View style={s.syncSubRow}>
                <View
                  style={[
                    s.syncDot,
                    { backgroundColor: syncError ? colors.amber : colors.green2 },
                  ]}
                />
                <Text style={s.syncSub} numberOfLines={1}>
                  {syncLabel}
                </Text>
              </View>
            </View>
          </Pressable>
          <Pressable
            onPress={() => router.push("/notifications")}
            accessibilityRole="button"
            accessibilityLabel={t("notifications.open")}
            accessibilityHint={
              unreadNotifications > 0
                ? t("notifications.unreadCount", {
                    count: unreadNotifications,
                  })
                : undefined
            }
            style={({ pressed }) => [s.bell, pressed && { opacity: 0.72 }]}
          >
            <Ionicons
              name="notifications-outline"
              size={21}
              color={colors.greenStrong}
            />
            {unreadNotifications > 0 && (
              <View style={s.bellBadge}>
                <Text style={s.bellBadgeText}>
                  {localizeDigits(
                    unreadNotifications > 9 ? "9+" : String(unreadNotifications),
                    language
                  )}
                </Text>
              </View>
            )}
          </Pressable>
        </View>
      </View>

      <View style={s.hero}>
        <View pointerEvents="none" style={s.heroGlowTop} />
        <View pointerEvents="none" style={s.heroGlowBottom} />
        <View style={s.heroMain}>
          <View style={s.heroCopy}>
            <Text style={s.heroTitle}>{t("home.totalDue")}</Text>
            <Text style={s.heroCaption}>{t("home.totalDueHint")}</Text>
            <Text style={s.heroMoney} numberOfLines={1} adjustsFontSizeToFit>
              {formatMoneyMinor(summary?.total_due_minor || 0, language)}
            </Text>
          </View>
          <Image
            source={WALLET_ILLUSTRATION}
            resizeMode="contain"
            style={s.walletIllustration}
            accessibilityLabel={t("home.walletIllustration")}
          />
        </View>

        <View style={s.heroDivider} />
        <View style={s.heroFoot}>
          <View style={s.heroMeta}>
            <Ionicons name="people-outline" size={19} color="#E3FFF0" />
            <View style={{ gap: 1, flexShrink: 1 }}>
              <Text style={s.heroMetaTitle}>
                {t("home.customerCount", {
                  count: summary?.customer_count || 0,
                })}
              </Text>
              <Text style={s.heroMetaSub}>
                {t("home.customerAccountsCaption")}
              </Text>
            </View>
          </View>
          <View style={s.pendingPill}>
            <View style={s.pendingDot} />
            <View style={{ gap: 1 }}>
              <Text style={s.pendingTitle}>
                {t("home.pendingSync", {
                  count: summary?.pending_count || 0,
                })}
              </Text>
              <Text style={s.pendingSub}>{t("home.syncPendingCaption")}</Text>
            </View>
          </View>
        </View>
      </View>

      <View style={s.stats}>
        <View style={[s.statCard, { backgroundColor: colors.surface, borderColor: colors.line }]}>
          <View style={s.statHead}>
            <View style={[s.statIcon, { backgroundColor: colors.redSoft }]}>
              <Ionicons name="trending-up-outline" size={21} color={colors.red} />
            </View>
            <View style={{ flex: 1, minWidth: 0 }}>
              <Text style={s.statLabel}>{t("home.todayDue")}</Text>
              <Text style={s.statSub}>{t("home.todayDueCaption")}</Text>
            </View>
          </View>
          <Text style={[s.statMoney, { color: colors.red }]} numberOfLines={1} adjustsFontSizeToFit>
            {formatMoneyMinor(summary?.today_due_minor || 0, language)}
          </Text>
        </View>

        <View style={[s.statCard, { backgroundColor: colors.surface, borderColor: colors.line }]}>
          <View style={s.statHead}>
            <View style={[s.statIcon, { backgroundColor: colors.greenSoft }]}>
              <Ionicons name="trending-down-outline" size={21} color={colors.green} />
            </View>
            <View style={{ flex: 1, minWidth: 0 }}>
              <Text style={s.statLabel}>{t("home.todayPayment")}</Text>
              <Text style={s.statSub}>{t("home.todayPaymentCaption")}</Text>
            </View>
          </View>
          <Text style={[s.statMoney, { color: colors.green }]} numberOfLines={1} adjustsFontSizeToFit>
            {formatMoneyMinor(summary?.today_payment_minor || 0, language)}
          </Text>
        </View>
      </View>

      <View style={s.actionSection}>
        <View style={s.sectionHeadingRow}>
          <View style={s.sectionTitleGroup}>
            <Ionicons name="flash" size={20} color={colors.green2} />
            <Text style={s.sectionTitle}>{t("home.quickActions")}</Text>
          </View>
          <Pressable
            onPress={() => router.push("/voice")}
            accessibilityRole="button"
            accessibilityLabel={t("home.voiceShort")}
            style={({ pressed }) => [s.voiceShortcut, pressed && { opacity: 0.75 }]}
          >
            <Ionicons name="mic-outline" size={17} color={colors.green} />
            <Text style={s.voiceShortcutText}>{t("home.voiceShort")}</Text>
          </Pressable>
        </View>

        <View style={s.actions}>
          <Pressable
            accessibilityRole="button"
            onPress={() => router.push({ pathname: "/entry", params: { type: "DUE" } })}
            style={({ pressed }) => [s.actionCard, { opacity: pressed ? 0.84 : 1 }]}
          >
            <View style={[s.actionIcon, { backgroundColor: colors.greenSoft }]}>
              <Ionicons name="add" size={27} color={colors.green} />
            </View>
            <View style={{ flex: 1, minWidth: 0 }}>
              <Text style={s.actionTitle}>{t("home.addDue")}</Text>
              <Text style={s.actionHint}>{t("home.addDueHint")}</Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={colors.muted} />
          </Pressable>

          <Pressable
            accessibilityRole="button"
            onPress={() => router.push({ pathname: "/entry", params: { type: "PAYMENT" } })}
            style={({ pressed }) => [s.actionCard, { opacity: pressed ? 0.84 : 1 }]}
          >
            <View style={[s.actionIcon, { backgroundColor: colors.greenSoft }]}>
              <Ionicons name="wallet-outline" size={23} color={colors.green} />
            </View>
            <View style={{ flex: 1, minWidth: 0 }}>
              <Text style={s.actionTitle}>{t("home.takePayment")}</Text>
              <Text style={s.actionHint}>{t("home.paymentHint")}</Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={colors.muted} />
          </Pressable>
        </View>
      </View>

      <View style={[s.activityCard, { backgroundColor: colors.surface, borderColor: colors.line }]}>
        <View style={s.activityHeader}>
          <View style={s.activityHeading}>
            <View style={[s.activityClock, { backgroundColor: colors.greenSoft }]}>
              <Ionicons name="time-outline" size={20} color={colors.green} />
            </View>
            <View style={{ flex: 1, minWidth: 0 }}>
              <Text style={s.sectionTitle}>{t("home.recentActivity")}</Text>
              <Text style={s.activitySub}>{t("home.recentActivityHint")}</Text>
            </View>
          </View>
          <Pressable
            onPress={() => router.push("/(tabs)/history")}
            accessibilityRole="button"
            style={({ pressed }) => [s.seeAll, pressed && { opacity: 0.75 }]}
          >
            <Text style={s.seeAllText}>{t("home.seeAll")}</Text>
            <Ionicons name="chevron-forward" size={16} color={colors.greenStrong} />
          </Pressable>
        </View>

        {entries.length ? (
          entries.map((entry, index) => {
            const customer = customerById.get(entry.customer_id);
            const displayName = customer
              ? getDemoCustomerFields(customer, language, isDemo).name
              : getDemoCustomerName(entry.customer_name, language, isDemo) || t("common.customer");
            const isDue = entry.entry_type === "DUE" || (entry.entry_type === "ADJUST" && entry.effect_minor >= 0);
            const activityLabel = isDue ? t("home.activityDue") : t("home.activityPayment");
            const avatarIndex = avatarIndices.get(entry.customer_id);

            return (
              <Pressable
                key={entry.id}
                accessibilityRole="button"
                onPress={() => router.push({ pathname: "/customer/[id]", params: { id: entry.customer_id } })}
                style={({ pressed }) => [
                  s.activityRow,
                  index > 0 && { borderTopWidth: 1, borderTopColor: colors.line },
                  pressed && { opacity: 0.76 },
                ]}
              >
                <CustomerAvatar
                  customerId={entry.customer_id}
                  index={avatarIndex}
                  size={46}
                  borderColor={colors.surface}
                />
                <View style={s.activityDetails}>
                  <Text style={s.activityName} numberOfLines={1}>{displayName}</Text>
                  <Text style={s.activityMeta} numberOfLines={1}>
                    {formatActivityTime(entry, language, t("home.todayLabel"))} · {activityLabel}
                  </Text>
                </View>
                <Text
                  style={[s.activityAmount, { color: isDue ? colors.red : colors.green }]}
                  numberOfLines={1}
                  adjustsFontSizeToFit
                >
                  {isDue ? "+ " : "− "}{formatMoneyMinor(entry.amount_minor, language)}
                </Text>
              </Pressable>
            );
          })
        ) : (
          <View style={s.activityEmpty}>
            <Ionicons name="receipt-outline" size={24} color={colors.muted} />
            <Text style={s.activityEmptyText}>{t("home.activityEmpty")}</Text>
          </View>
        )}
      </View>
    </Screen>
  );
}

function makeStyles(colors: ThemeColors, resolvedTheme: "light" | "dark") {
  const heroGreen = resolvedTheme === "dark" ? "#07583C" : "#007247";
  return StyleSheet.create({
    header: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      gap: 9,
      minHeight: 58,
    },
    brand: { flex: 1, flexDirection: "row", alignItems: "center", gap: 9, minWidth: 0 },
    brandMark: {
      width: 44,
      height: 44,
      borderRadius: 14,
      backgroundColor: colors.greenStrong,
      alignItems: "center",
      justifyContent: "center",
      shadowColor: colors.green,
      shadowOpacity: 0.16,
      shadowRadius: 8,
      shadowOffset: { width: 0, height: 3 },
      elevation: 2,
    },
    brandName: { color: colors.greenStrong, fontSize: 20, lineHeight: 24, fontWeight: "900", letterSpacing: -0.5 },
    brandSub: { color: colors.muted, fontSize: 11, lineHeight: 15, fontWeight: "600" },
    headerActions: { flexDirection: "row", alignItems: "center", gap: 8 },
    syncPill: {
      maxWidth: 142,
      minHeight: 43,
      paddingHorizontal: 10,
      paddingVertical: 6,
      borderRadius: 999,
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.line,
      flexDirection: "row",
      alignItems: "center",
      gap: 7,
    },
    syncTitle: { color: colors.greenStrong, fontSize: 10, fontWeight: "900" },
    syncSubRow: { flexDirection: "row", alignItems: "center", gap: 4 },
    syncDot: { width: 6, height: 6, borderRadius: 3 },
    syncSub: { color: colors.muted, fontSize: 9, fontWeight: "700", flexShrink: 1 },
    bell: {
      width: 38,
      height: 40,
      alignItems: "center",
      justifyContent: "center",
      position: "relative",
    },
    bellBadge: {
      position: "absolute",
      top: 0,
      right: -1,
      minWidth: 17,
      height: 17,
      paddingHorizontal: 4,
      borderRadius: 9,
      backgroundColor: colors.red2,
      borderWidth: 2,
      borderColor: colors.bg,
      alignItems: "center",
      justifyContent: "center",
    },
    bellBadgeText: {
      color: colors.white,
      fontSize: 9,
      lineHeight: 11,
      fontWeight: "900",
      textAlign: "center",
    },
    hero: {
      overflow: "hidden",
      position: "relative",
      borderRadius: 26,
      backgroundColor: heroGreen,
      paddingHorizontal: 19,
      paddingTop: 18,
      paddingBottom: 15,
      minHeight: 190,
      gap: 11,
      shadowColor: colors.greenStrong,
      shadowOpacity: resolvedTheme === "dark" ? 0.18 : 0.22,
      shadowRadius: 18,
      shadowOffset: { width: 0, height: 8 },
      elevation: 5,
    },
    heroGlowTop: {
      position: "absolute",
      width: 220,
      height: 220,
      borderRadius: 110,
      top: -125,
      right: -55,
      backgroundColor: "rgba(20,225,135,0.22)",
    },
    heroGlowBottom: {
      position: "absolute",
      width: 250,
      height: 130,
      borderRadius: 125,
      bottom: -88,
      right: 100,
      backgroundColor: "rgba(20,225,135,0.12)",
      transform: [{ rotate: "-15deg" }],
    },
    heroMain: { minHeight: 112, flexDirection: "row", alignItems: "center" },
    heroCopy: { flex: 1, minWidth: 0, zIndex: 1, paddingRight: 6 },
    heroTitle: { color: "#FFFFFF", fontSize: 17, lineHeight: 23, fontWeight: "900" },
    heroCaption: { color: "#D5F7E5", fontSize: 11, lineHeight: 16, marginTop: 1 },
    heroMoney: { color: "#FFFFFF", fontSize: 35, lineHeight: 44, fontWeight: "900", marginTop: 5, letterSpacing: -0.7, fontVariant: ["tabular-nums"] },
    walletIllustration: { width: 124, height: 112, marginRight: -4, marginTop: -1 },
    heroDivider: { height: 1, backgroundColor: "rgba(230,255,240,0.26)" },
    heroFoot: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8 },
    heroMeta: { flex: 1, flexDirection: "row", alignItems: "center", gap: 8, minWidth: 0 },
    heroMetaTitle: { color: "#FFFFFF", fontSize: 11, fontWeight: "900" },
    heroMetaSub: { color: "#C7F1D9", fontSize: 9 },
    pendingPill: {
      flexDirection: "row",
      alignItems: "center",
      gap: 7,
      paddingHorizontal: 10,
      paddingVertical: 7,
      borderRadius: 999,
      backgroundColor: "rgba(255,255,255,0.14)",
      maxWidth: "54%",
    },
    pendingDot: { width: 7, height: 7, borderRadius: 4, backgroundColor: "#FFD34F" },
    pendingTitle: { color: "#FFFFFF", fontSize: 10, fontWeight: "900" },
    pendingSub: { color: "#D2F5E0", fontSize: 9 },
    stats: { flexDirection: "row", gap: 10 },
    statCard: {
      flex: 1,
      minWidth: 0,
      minHeight: 105,
      borderWidth: 1,
      borderRadius: 21,
      padding: 12,
      justifyContent: "space-between",
      gap: 8,
      shadowColor: colors.shadow,
      shadowOpacity: 0.045,
      shadowRadius: 9,
      shadowOffset: { width: 0, height: 3 },
      elevation: 1,
    },
    statHead: { flexDirection: "row", alignItems: "center", gap: 8 },
    statIcon: { width: 36, height: 36, borderRadius: 12, alignItems: "center", justifyContent: "center" },
    statLabel: { color: colors.ink, fontSize: 12, lineHeight: 16, fontWeight: "900" },
    statSub: { color: colors.muted, fontSize: 9, lineHeight: 12 },
    statMoney: { fontSize: 20, lineHeight: 26, fontWeight: "900", letterSpacing: -0.25, fontVariant: ["tabular-nums"] },
    actionSection: { gap: 9 },
    sectionHeadingRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8 },
    sectionTitleGroup: { flexDirection: "row", alignItems: "center", gap: 7 },
    sectionTitle: { color: colors.ink, fontSize: 17, lineHeight: 23, fontWeight: "900" },
    voiceShortcut: { flexDirection: "row", alignItems: "center", gap: 5, paddingHorizontal: 10, paddingVertical: 6, borderRadius: 999, backgroundColor: colors.greenSoft },
    voiceShortcutText: { color: colors.green, fontSize: 10, fontWeight: "800" },
    actions: { flexDirection: "row", gap: 10 },
    actionCard: {
      flex: 1,
      minWidth: 0,
      minHeight: 78,
      flexDirection: "row",
      alignItems: "center",
      gap: 9,
      paddingHorizontal: 11,
      paddingVertical: 11,
      borderRadius: 19,
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.line,
      shadowColor: colors.shadow,
      shadowOpacity: 0.04,
      shadowRadius: 8,
      shadowOffset: { width: 0, height: 3 },
      elevation: 1,
    },
    actionIcon: { width: 42, height: 42, borderRadius: 13, alignItems: "center", justifyContent: "center" },
    actionTitle: { color: colors.ink, fontSize: 13, lineHeight: 18, fontWeight: "900" },
    actionHint: { color: colors.muted, fontSize: 10, lineHeight: 14, marginTop: 1 },
    activityCard: {
      borderRadius: 22,
      borderWidth: 1,
      paddingHorizontal: 13,
      paddingTop: 13,
      paddingBottom: 4,
      gap: 3,
      shadowColor: colors.shadow,
      shadowOpacity: 0.045,
      shadowRadius: 10,
      shadowOffset: { width: 0, height: 3 },
      elevation: 1,
    },
    activityHeader: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8, paddingBottom: 7 },
    activityHeading: { flex: 1, flexDirection: "row", alignItems: "center", gap: 8, minWidth: 0 },
    activityClock: { width: 36, height: 36, borderRadius: 12, alignItems: "center", justifyContent: "center" },
    activitySub: { color: colors.muted, fontSize: 10, lineHeight: 14, marginTop: 1 },
    seeAll: { flexDirection: "row", alignItems: "center", gap: 2, paddingHorizontal: 10, paddingVertical: 7, borderRadius: 999, backgroundColor: colors.greenSoft },
    seeAllText: { color: colors.greenStrong, fontSize: 11, fontWeight: "900" },
    activityRow: { minHeight: 72, flexDirection: "row", alignItems: "center", gap: 10, paddingVertical: 9 },
    activityDetails: { flex: 1, minWidth: 0, gap: 3 },
    activityName: { color: colors.ink, fontSize: 13, lineHeight: 18, fontWeight: "900" },
    activityMeta: { color: colors.muted, fontSize: 10, lineHeight: 14 },
    activityAmount: { maxWidth: "36%", fontSize: 15, lineHeight: 20, fontWeight: "900", textAlign: "right", fontVariant: ["tabular-nums"] },
    activityEmpty: { minHeight: 86, alignItems: "center", justifyContent: "center", gap: 7 },
    activityEmptyText: { color: colors.muted, fontSize: 12, fontWeight: "600" },
  });
}
