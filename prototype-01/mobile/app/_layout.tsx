import React, { useEffect } from "react";
import { Stack } from "expo-router";
import * as Network from "expo-network";
import { syncPendingOperations } from "@/lib/sync";
import { StatusBar } from "expo-status-bar";
import { LanguageProvider } from "@/i18n/LanguageContext";
import { ThemeProvider, useTheme } from "@/theme/ThemeContext";

function AppNavigator() {
  const { colors, resolvedTheme } = useTheme();

  return (
    <>
      <StatusBar style={resolvedTheme === "dark" ? "light" : "dark"} />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: {
            backgroundColor: colors.bg,
          },
        }}
      />
    </>
  );
}

export default function RootLayout() {
  useEffect(() => {
    let wasConnected: boolean | null = null;

    const subscription = Network.addNetworkStateListener((state) => {
      const connected =
        !!state.isConnected && state.isInternetReachable !== false;

      if (connected && wasConnected === false) {
        syncPendingOperations().catch(() => undefined);
      }
      wasConnected = connected;
    });

    Network.getNetworkStateAsync()
      .then((state) => {
        wasConnected =
          !!state.isConnected && state.isInternetReachable !== false;
        if (wasConnected) {
          syncPendingOperations().catch(() => undefined);
        }
      })
      .catch(() => undefined);

    return () => subscription.remove();
  }, []);

  return (
    <ThemeProvider>
      <LanguageProvider>
        <AppNavigator />
      </LanguageProvider>
    </ThemeProvider>
  );
}
