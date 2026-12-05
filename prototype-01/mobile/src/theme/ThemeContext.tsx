import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import {
  ActivityIndicator,
  useColorScheme,
  View,
} from "react-native";
import {
  darkColors,
  lightColors,
  type ThemeColors,
} from "../constants/theme";
import { getStorageItem, setStorageItem } from "../lib/storage";

export type ThemeMode = "light" | "dark" | "system";
export type ResolvedTheme = "light" | "dark";

type ThemeContextValue = {
  mode: ThemeMode;
  resolvedTheme: ResolvedTheme;
  colors: ThemeColors;
  setMode: (mode: ThemeMode) => Promise<void>;
};

const THEME_STORAGE_KEY = "bakikhata_theme_preference";

const ThemeContext = createContext<ThemeContextValue | undefined>(undefined);

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const systemScheme = useColorScheme();
  const [mode, setModeState] = useState<ThemeMode>("light");
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let active = true;

    async function loadTheme() {
      try {
        const saved = await getStorageItem(THEME_STORAGE_KEY);
        if (
          active &&
          (saved === "light" || saved === "dark" || saved === "system")
        ) {
          setModeState(saved);
        }
      } catch {
        // Keep the existing light appearance if preference storage is unavailable.
      } finally {
        if (active) setReady(true);
      }
    }

    void loadTheme();
    return () => {
      active = false;
    };
  }, []);

  const setMode = useCallback(async (next: ThemeMode) => {
    setModeState(next);
    try {
      await setStorageItem(THEME_STORAGE_KEY, next);
    } catch {
      // The selected theme remains active for this session.
    }
  }, []);

  const resolvedTheme: ResolvedTheme =
    mode === "system"
      ? systemScheme === "dark"
        ? "dark"
        : "light"
      : mode;

  const colors = useMemo(
    () => (resolvedTheme === "dark" ? darkColors : lightColors),
    [resolvedTheme]
  );

  const value = useMemo(
    () => ({ mode, resolvedTheme, colors, setMode }),
    [mode, resolvedTheme, colors, setMode]
  );

  if (!ready) {
    return (
      <View
        style={{
          flex: 1,
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: lightColors.bg,
        }}
      >
        <ActivityIndicator size="large" color={lightColors.green} />
      </View>
    );
  }

  return (
    <ThemeContext.Provider value={value}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error("useTheme must be used inside ThemeProvider");
  }
  return context;
}
