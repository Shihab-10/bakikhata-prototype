import React, { useCallback, useMemo, useState } from "react";
import {
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { router, useFocusEffect } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { Screen } from "@/components/Screen";
import { useLanguage } from "@/i18n/LanguageContext";
import {
  getUnreadNotificationCount,
  listNotifications,
  markAllNotificationsRead,
  markNotificationRead,
  type AppNotification,
} from "@/lib/localDb";
import { formatDate, formatMoneyMinor } from "@/lib/format";
import { useTheme } from "@/theme/ThemeContext";
import type { ThemeColors } from "@/constants/theme";
import type { Language } from "@/i18n/translations";

type Filter = "ALL" | "UNREAD";

function formatNotificationTime(value: string, language: Language): string {
  const dateLabel = formatDate(value, language);
  try {
    const timeLabel = new Intl.DateTimeFormat(
      language === "bn" ? "bn-BD" : "en-BD",
      {
        hour: "numeric",
        minute: "2-digit",
        timeZone: "Asia/Dhaka",
      }
    ).format(new Date(value));
    return `${dateLabel} · ${timeLabel}`;
  } catch {
    return dateLabel;
  }
}

export default function NotificationsScreen() {
  const { t, language } = useLanguage();
  const { colors } = useTheme();
  const s = makeStyles(colors);

  const [items, setItems] = useState<AppNotification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [filter, setFilter] = useState<Filter>("ALL");
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(false);
  const [loadError, setLoadError] = useState(false);

  const load = useCallback(async () => {
    const [nextItems, nextUnread] = await Promise.all([
      listNotifications(150),
      getUnreadNotificationCount(),
    ]);
    setItems(nextItems);
    setUnreadCount(nextUnread);
    setLoadError(false);
  }, []);

  useFocusEffect(
    useCallback(() => {
      let active = true;
      setLoading(true);
      load()
        .catch(() => {
          if (active) setLoadError(true);
        })
        .finally(() => {
          if (active) setLoading(false);
        });
      return () => {
        active = false;
      };
    }, [load])
  );

  const visibleItems = useMemo(
    () => (filter === "UNREAD" ? items.filter((item) => item.is_read === 0) : items),
    [filter, items]
  );

  const markAllRead = async () => {
    if (updating || unreadCount === 0) return;
    setUpdating(true);
    try {
      await markAllNotificationsRead();
      await load();
    } catch {
      setLoadError(true);
    } finally {
      setUpdating(false);
    }
  };

  const openNotification = async (item: AppNotification) => {
    try {
      if (item.is_read === 0) {
        await markNotificationRead(item.id);
        await load();
      }
    } catch {
      setLoadError(true);
      return;
    }

    if (item.type === "CUSTOMER_ADDED") {
      router.push("/(tabs)/customers");
    } else {
      router.push("/(tabs)/history");
    }
  };

  return (
    <Screen
      style={{
        paddingHorizontal: 17,
        paddingTop: 12,
        paddingBottom: 34,
        gap: 16,
        width: "100%",
        maxWidth: 600,
        alignSelf: "center",
      }}
    >
      <View style={s.header}>
        <Pressable
          onPress={() => router.back()}
          accessibilityRole="button"
          accessibilityLabel={t("common.back")}
          hitSlop={10}
          style={({ pressed }) => [s.backButton, pressed && { opacity: 0.7 }]}
        >
          <Ionicons name="arrow-back" size={21} color={colors.ink} />
        </Pressable>
        <View style={s.headerCopy}>
          <Text style={s.title}>{t("notifications.title")}</Text>
          <Text style={s.subtitle}>{t("notifications.subtitle")}</Text>
        </View>
      </View>

      <View style={s.summaryCard}>
        <View style={s.summaryIcon}>
          <Ionicons name="notifications" size={23} color={colors.greenStrong} />
        </View>
        <View style={s.summaryCopy}>
          <Text style={s.summaryCount}>
            {t("notifications.unreadCount", { count: unreadCount })}
          </Text>
          <Text style={s.summaryHint}>{t("notifications.subtitle")}</Text>
        </View>
        <Pressable
          onPress={() => void markAllRead()}
          disabled={updating || unreadCount === 0}
          accessibilityRole="button"
          style={({ pressed }) => [
            s.markAllButton,
            (updating || unreadCount === 0) && s.markAllDisabled,
            pressed && unreadCount > 0 && { opacity: 0.72 },
          ]}
        >
          <Ionicons name="checkmark-done" size={16} color={unreadCount > 0 ? colors.greenStrong : colors.muted} />
          <Text style={[s.markAllText, unreadCount === 0 && { color: colors.muted }]}>
            {t("notifications.markAllRead")}
          </Text>
        </Pressable>
      </View>

      <View style={s.filterRow}>
        <Pressable
          onPress={() => setFilter("ALL")}
          accessibilityRole="button"
          accessibilityState={{ selected: filter === "ALL" }}
          style={[s.filterButton, filter === "ALL" && s.filterButtonActive]}
        >
          <Text style={[s.filterText, filter === "ALL" && s.filterTextActive]}>
            {t("notifications.filterAll")}
          </Text>
          <Text style={[s.filterCount, filter === "ALL" && s.filterTextActive]}>
            {items.length}
          </Text>
        </Pressable>
        <Pressable
          onPress={() => setFilter("UNREAD")}
          accessibilityRole="button"
          accessibilityState={{ selected: filter === "UNREAD" }}
          style={[s.filterButton, filter === "UNREAD" && s.filterButtonActive]}
        >
          <Text style={[s.filterText, filter === "UNREAD" && s.filterTextActive]}>
            {t("notifications.filterUnread")}
          </Text>
          <Text style={[s.filterCount, filter === "UNREAD" && s.filterTextActive]}>
            {unreadCount}
          </Text>
        </Pressable>
      </View>

      {loadError && (
        <View style={s.errorCard}>
          <Ionicons name="alert-circle-outline" size={18} color={colors.red} />
          <Text style={s.errorText}>{t("notifications.loadError")}</Text>
          <Pressable onPress={() => void load()} accessibilityRole="button">
            <Ionicons name="refresh" size={18} color={colors.greenStrong} />
          </Pressable>
        </View>
      )}

      {loading ? (
        <View style={s.emptyCard}>
          <Ionicons name="hourglass-outline" size={27} color={colors.muted} />
          <Text style={s.emptyTitle}>{t("common.loading")}</Text>
        </View>
      ) : visibleItems.length ? (
        <View style={s.list}>
          {visibleItems.map((item) => {
            const isCustomer = item.type === "CUSTOMER_ADDED";
            const isDue = item.type === "DUE_ADDED";
            const iconName = isCustomer
              ? "person-add-outline"
              : isDue
                ? "alert-circle-outline"
                : "wallet-outline";
            const iconColor = isDue ? colors.red : colors.greenStrong;
            const iconBackground = isDue ? colors.redSoft : colors.greenSoft;
            const title = isCustomer
              ? t("notifications.customerTitle")
              : isDue
                ? t("notifications.dueTitle")
                : t("notifications.paymentTitle");
            const body = isCustomer
              ? t("notifications.customerBody", { name: item.customer_name })
              : isDue
                ? t("notifications.dueBody", {
                    name: item.customer_name,
                    amount: formatMoneyMinor(item.amount_minor ?? 0, language),
                  })
                : t("notifications.paymentBody", {
                    name: item.customer_name,
                    amount: formatMoneyMinor(item.amount_minor ?? 0, language),
                  });

            return (
              <Pressable
                key={item.id}
                onPress={() => void openNotification(item)}
                accessibilityRole="button"
                accessibilityLabel={`${title}. ${body}`}
                style={({ pressed }) => [
                  s.notificationCard,
                  item.is_read === 0 && s.notificationUnread,
                  pressed && { opacity: 0.78 },
                ]}
              >
                <View style={[s.notificationIcon, { backgroundColor: iconBackground }]}>
                  <Ionicons name={iconName} size={21} color={iconColor} />
                </View>
                <View style={s.notificationCopy}>
                  <View style={s.notificationTitleRow}>
                    <Text style={s.notificationTitle} numberOfLines={1}>{title}</Text>
                    {item.is_read === 0 && <View style={s.unreadDot} />}
                  </View>
                  <Text style={s.notificationBody}>{body}</Text>
                  <Text style={s.notificationTime}>
                    {formatNotificationTime(item.created_at, language)}
                  </Text>
                </View>
                <Ionicons name="chevron-forward" size={17} color={colors.muted} />
              </Pressable>
            );
          })}
        </View>
      ) : (
        <View style={s.emptyCard}>
          <View style={s.emptyIcon}>
            <Ionicons name="notifications-off-outline" size={29} color={colors.greenStrong} />
          </View>
          <Text style={s.emptyTitle}>
            {filter === "UNREAD" ? t("notifications.noUnread") : t("notifications.emptyTitle")}
          </Text>
          <Text style={s.emptyHint}>{t("notifications.emptyHint")}</Text>
        </View>
      )}

      <View style={s.footerNote}>
        <Ionicons name="shield-checkmark-outline" size={16} color={colors.green} />
        <Text style={s.footerText}>{t("home.footer")}</Text>
      </View>
    </Screen>
  );
}

function makeStyles(colors: ThemeColors) {
  return StyleSheet.create({
    header: {
      flexDirection: "row",
      alignItems: "center",
      gap: 12,
      minHeight: 54,
    },
    backButton: {
      width: 42,
      height: 42,
      borderRadius: 14,
      alignItems: "center",
      justifyContent: "center",
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.line,
    },
    headerCopy: { flex: 1, minWidth: 0, gap: 2 },
    title: { color: colors.ink, fontSize: 23, lineHeight: 29, fontWeight: "900" },
    subtitle: { color: colors.muted, fontSize: 11, lineHeight: 16 },
    summaryCard: {
      flexDirection: "row",
      alignItems: "center",
      gap: 11,
      padding: 14,
      borderRadius: 20,
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.line,
    },
    summaryIcon: {
      width: 44,
      height: 44,
      borderRadius: 15,
      backgroundColor: colors.greenSoft,
      alignItems: "center",
      justifyContent: "center",
    },
    summaryCopy: { flex: 1, minWidth: 0, gap: 3 },
    summaryCount: { color: colors.ink, fontSize: 14, fontWeight: "900" },
    summaryHint: { color: colors.muted, fontSize: 10, lineHeight: 14 },
    markAllButton: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      gap: 4,
      maxWidth: 126,
      paddingHorizontal: 8,
      paddingVertical: 8,
      borderRadius: 12,
      backgroundColor: colors.greenSoft,
    },
    markAllDisabled: { backgroundColor: colors.surface2 },
    markAllText: {
      color: colors.greenStrong,
      fontSize: 9,
      lineHeight: 12,
      fontWeight: "900",
      flexShrink: 1,
    },
    filterRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: 8,
    },
    filterButton: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      gap: 7,
      paddingHorizontal: 15,
      paddingVertical: 9,
      borderRadius: 999,
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.line,
    },
    filterButtonActive: {
      backgroundColor: colors.greenSoft,
      borderColor: colors.green,
    },
    filterText: { color: colors.muted, fontSize: 11, fontWeight: "800" },
    filterTextActive: { color: colors.greenStrong },
    filterCount: { color: colors.muted, fontSize: 10, fontWeight: "900" },
    list: { gap: 9 },
    notificationCard: {
      flexDirection: "row",
      alignItems: "center",
      gap: 11,
      padding: 13,
      borderRadius: 18,
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.line,
    },
    notificationUnread: {
      borderColor: colors.green,
      backgroundColor: colors.surface2,
    },
    notificationIcon: {
      width: 43,
      height: 43,
      borderRadius: 14,
      alignItems: "center",
      justifyContent: "center",
    },
    notificationCopy: { flex: 1, minWidth: 0, gap: 4 },
    notificationTitleRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: 6,
    },
    notificationTitle: {
      flex: 1,
      color: colors.ink,
      fontSize: 13,
      lineHeight: 18,
      fontWeight: "900",
    },
    unreadDot: {
      width: 8,
      height: 8,
      borderRadius: 4,
      backgroundColor: colors.green2,
    },
    notificationBody: {
      color: colors.muted,
      fontSize: 11,
      lineHeight: 16,
    },
    notificationTime: {
      color: colors.muted,
      fontSize: 9,
      lineHeight: 13,
      fontWeight: "700",
      marginTop: 2,
    },
    emptyCard: {
      minHeight: 210,
      alignItems: "center",
      justifyContent: "center",
      paddingHorizontal: 25,
      paddingVertical: 30,
      borderRadius: 22,
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.line,
      gap: 9,
    },
    emptyIcon: {
      width: 58,
      height: 58,
      borderRadius: 20,
      backgroundColor: colors.greenSoft,
      alignItems: "center",
      justifyContent: "center",
      marginBottom: 3,
    },
    emptyTitle: {
      color: colors.ink,
      fontSize: 15,
      lineHeight: 21,
      fontWeight: "900",
      textAlign: "center",
    },
    emptyHint: {
      color: colors.muted,
      fontSize: 11,
      lineHeight: 17,
      textAlign: "center",
    },
    errorCard: {
      flexDirection: "row",
      alignItems: "center",
      gap: 8,
      padding: 11,
      borderRadius: 13,
      backgroundColor: colors.redSoft,
    },
    errorText: { color: colors.red, fontSize: 11, flex: 1, lineHeight: 16 },
    footerNote: {
      flexDirection: "row",
      alignItems: "flex-start",
      gap: 7,
      paddingHorizontal: 4,
      paddingTop: 3,
    },
    footerText: { color: colors.muted, fontSize: 9, lineHeight: 14, flex: 1 },
  });
}
