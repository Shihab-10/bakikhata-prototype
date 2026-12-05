import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState
} from "react";

import {
  ActivityIndicator,
  View
} from "react-native";

import { getStorageItem, setStorageItem } from "../lib/storage";
import { useTheme } from "../theme/ThemeContext";

import {
  translations,
  type Language,
  type TranslationKey
} from "./translations";

const LANGUAGE_STORAGE_KEY = "bakikhata_language_preference";

type TranslationParams = Record<string, string | number>;

type LanguageContextValue = {
  language: Language;
  setLanguage: (language: Language) => Promise<void>;
  t: (key: TranslationKey, params?: TranslationParams) => string;
};

const LanguageContext = createContext<LanguageContextValue | undefined>(
  undefined
);

export function LanguageProvider({
  children
}: {
  children: React.ReactNode;
}) {
  const { colors } = useTheme();
  const [language, setLanguageState] = useState<Language>("bn");
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let active = true;

    async function loadLanguage() {
      try {
        const saved = await getStorageItem(
          LANGUAGE_STORAGE_KEY
        );

        if (active && (saved === "bn" || saved === "en")) {
          setLanguageState(saved);
        }
      } catch {
        // Use Bangla as the default if stored preference is unavailable.
      } finally {
        if (active) {
          setReady(true);
        }
      }
    }

    loadLanguage();

    return () => {
      active = false;
    };
  }, []);

  const setLanguage = useCallback(async (next: Language) => {
    setLanguageState(next);

    try {
      await setStorageItem(
        LANGUAGE_STORAGE_KEY,
        next
      );
    } catch {
      // The selected language remains active for the current session.
    }
  }, []);

  const t = useCallback(
    (key: TranslationKey, params?: TranslationParams) => {
      let result = translations[language][key];

      if (params) {
        for (const [name, value] of Object.entries(params)) {
          const localizedValue =
            typeof value === "number"
              ? new Intl.NumberFormat(
                  language === "bn" ? "bn-BD" : "en-BD"
                ).format(value)
              : String(value);

          result = result
            .split(`{${name}}`)
            .join(localizedValue);
        }
      }

      return result;
    },
    [language]
  );

  const contextValue = useMemo(
    () => ({
      language,
      setLanguage,
      t
    }),
    [language, setLanguage, t]
  );

  if (!ready) {
    return (
      <View
        style={{
          flex: 1,
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: colors.bg
        }}
      >
        <ActivityIndicator
          size="large"
          color={colors.green}
        />
      </View>
    );
  }

  return (
    <LanguageContext.Provider value={contextValue}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  const context = useContext(LanguageContext);

  if (!context) {
    throw new Error(
      "useLanguage must be used inside LanguageProvider"
    );
  }

  return context;
}
