import React, { useEffect, useState } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { Redirect } from 'expo-router';
import {
  hasRestorableSession,
  isDemoMode,
} from '@/lib/auth';
import { seedDemoData } from '@/lib/localDb';
import { useTheme } from '@/theme/ThemeContext';

export default function Index() {
  const { colors } = useTheme();
  const [destination, setDestination] = useState<'home' | 'welcome' | null>(null);

  useEffect(() => {
    let active = true;

    async function restore() {
      try {
        if (await isDemoMode()) {
          // Ensure a demo database created by an earlier app version is populated.
          await seedDemoData();
          if (active) setDestination('home');
          return;
        }

        const hasSession = await hasRestorableSession();
        if (active) setDestination(hasSession ? 'home' : 'welcome');
      } catch {
        if (active) setDestination('welcome');
      }
    }

    void restore();
    return () => {
      active = false;
    };
  }, []);

  if (!destination) {
    return (
      <View
        style={{
          flex: 1,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: colors.bg,
        }}
      >
        <ActivityIndicator size="large" color={colors.green} />
      </View>
    );
  }

  return <Redirect href={destination === 'home' ? '/(tabs)' : '/welcome'} />;
}
