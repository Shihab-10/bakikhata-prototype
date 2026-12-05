import React, { useState } from 'react';
import {
  ActivityIndicator,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/theme/ThemeContext';
import type { ThemeColors } from '@/constants/theme';
import { useLanguage } from '@/i18n/LanguageContext';
import { setDemoMode } from '@/lib/auth';
import { getDb, seedDemoData } from '@/lib/localDb';

export default function Welcome() {
  const { language, setLanguage, t } = useLanguage();
  const { colors } = useTheme();
  const styles = makeStyles(colors);
  const { width, height } = useWindowDimensions();
  const [startingDemo, setStartingDemo] = useState(false);
  const [demoError, setDemoError] = useState('');

  const compact = height < 760;
  const contentWidth = Math.min(Math.max(width - 36, 280), 440);
  const illustrationHeight = Math.min(contentWidth / 1.5, 294);

  const openDemo = async () => {
    if (startingDemo) return;

    setStartingDemo(true);
    setDemoError('');

    try {
      await setDemoMode();
      await getDb();
      await seedDemoData();
      router.replace('/(tabs)');
    } catch {
      setDemoError(t('errors.generic'));
    } finally {
      setStartingDemo(false);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}>
      <View style={styles.page}>
        <View pointerEvents="none" style={StyleSheet.absoluteFill}>
          <View style={styles.topGreenShape} />
          <View style={styles.topMintShape} />
          <View style={styles.bottomMintShape} />
          <View style={styles.bottomGreenShape} />
        </View>

        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          <View style={[styles.content, { width: contentWidth }]}>
            <View style={styles.topBar}>
              <View style={styles.topBarSpacer} />
              <View style={styles.languageSwitch} accessibilityLabel="Choose language">
                <Pressable
                  accessibilityRole="button"
                  accessibilityState={{ selected: language === 'bn' }}
                  onPress={() => void setLanguage('bn')}
                  style={({ pressed }) => [
                    styles.languageOption,
                    language === 'bn' && styles.languageOptionActive,
                    pressed && styles.pressed,
                  ]}
                >
                  <Text
                    style={[
                      styles.languageText,
                      language === 'bn' && styles.languageTextActive,
                    ]}
                  >
                    বাংলা
                  </Text>
                </Pressable>
                <Pressable
                  accessibilityRole="button"
                  accessibilityState={{ selected: language === 'en' }}
                  onPress={() => void setLanguage('en')}
                  style={({ pressed }) => [
                    styles.languageOption,
                    language === 'en' && styles.languageOptionActive,
                    pressed && styles.pressed,
                  ]}
                >
                  <Text
                    style={[
                      styles.languageText,
                      language === 'en' && styles.languageTextActive,
                    ]}
                  >
                    English
                  </Text>
                </Pressable>
              </View>
            </View>

            <View style={[styles.brandBlock, compact && styles.brandBlockCompact]}>
              <View style={styles.logoMark}>
                <Ionicons name="book" size={34} color={colors.green} />
                <View style={styles.logoCurrencyBadge}>
                  <Text style={styles.logoCurrencyText}>৳</Text>
                </View>
              </View>

              <Text style={styles.brandName} accessibilityRole="header">
                Baki<Text style={styles.brandNameAccent}>Khata</Text>
              </Text>

              <Text style={[styles.heroTagline, compact && styles.heroTaglineCompact]}>
                {t('welcome.brandTagline')}
              </Text>
              <Text style={styles.heroDescription}>
                {t('welcome.brandDescription')}
              </Text>
            </View>

            <Image
              source={require('../assets/welcome-shop-illustration.jpg')}
              style={[
                styles.heroIllustration,
                { height: illustrationHeight },
              ]}
              resizeMode="contain"
              accessibilityLabel={
                language === 'bn'
                  ? 'দোকানদার একজন গ্রাহককে মোবাইলে ডিজিটাল খাতা দেখাচ্ছেন'
                  : 'A shopkeeper showing a customer a digital ledger on a phone'
              }
            />

            <View style={styles.actions}>
              <Pressable
                accessibilityRole="button"
                onPress={() => router.push('/login')}
                style={({ pressed }) => [
                  styles.primaryButton,
                  pressed && styles.buttonPressed,
                ]}
              >
                <Ionicons name="log-in-outline" size={21} color={colors.white} />
                <Text style={styles.primaryButtonText}>
                  {t('welcome.loginButton')}
                </Text>
              </Pressable>

              <Pressable
                accessibilityRole="button"
                onPress={() => router.push('/register')}
                style={({ pressed }) => [
                  styles.secondaryButton,
                  pressed && styles.secondaryButtonPressed,
                ]}
              >
                <Ionicons name="storefront-outline" size={20} color={colors.green} />
                <Text style={styles.secondaryButtonText}>
                  {t('welcome.register')}
                </Text>
              </Pressable>

              <Pressable
                accessibilityRole="button"
                accessibilityState={{ disabled: startingDemo }}
                disabled={startingDemo}
                onPress={openDemo}
                style={({ pressed }) => [styles.demoButton, pressed && styles.pressed]}
              >
                {startingDemo ? (
                  <ActivityIndicator size="small" color={colors.green} />
                ) : (
                  <Ionicons name="play-circle-outline" size={19} color={colors.green} />
                )}
                <Text style={styles.demoButtonText}>
                  {startingDemo ? t('common.loading') : t('welcome.demoShort')}
                </Text>
              </Pressable>

              {!!demoError && (
                <Text accessibilityRole="alert" style={styles.errorText}>
                  {demoError}
                </Text>
              )}
            </View>

            <Text style={styles.footerText}>{t('welcome.footer')}</Text>
          </View>
        </ScrollView>
      </View>
    </SafeAreaView>
  );
}

function makeStyles(colors: ThemeColors) { return StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  page: {
    flex: 1,
    backgroundColor: colors.bg,
    overflow: 'hidden',
  },
  scrollContent: {
    flexGrow: 1,
    alignItems: 'center',
    paddingHorizontal: 18,
    paddingTop: 4,
    paddingBottom: 12,
  },
  content: {
    flexGrow: 1,
    justifyContent: 'space-between',
    alignItems: 'center',
    alignSelf: 'center',
    maxWidth: 440,
    paddingBottom: 2,
  },
  topBar: {
    width: '100%',
    minHeight: 34,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 2,
  },
  topBarSpacer: {
    flex: 1,
  },
  languageSwitch: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 3,
    borderRadius: 999,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.line,
  },
  languageOption: {
    minHeight: 29,
    paddingHorizontal: 12,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
  },
  languageOptionActive: {
    backgroundColor: colors.greenStrong,
  },
  languageText: {
    color: colors.muted,
    fontSize: 11,
    fontWeight: '700',
  },
  languageTextActive: {
    color: colors.white,
  },
  brandBlock: {
    width: '100%',
    alignItems: 'center',
    marginTop: 1,
    marginBottom: 3,
    gap: 4,
  },
  brandBlockCompact: {
    gap: 2,
  },
  logoMark: {
    width: 57,
    height: 57,
    borderRadius: 20,
    backgroundColor: colors.greenSoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 1,
  },
  logoCurrencyBadge: {
    position: 'absolute',
    right: 7,
    bottom: 7,
    width: 17,
    height: 17,
    borderRadius: 6,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoCurrencyText: {
    color: colors.green,
    fontSize: 11,
    fontWeight: '900',
  },
  brandName: {
    color: colors.ink,
    fontSize: 34,
    lineHeight: 40,
    fontWeight: '900',
    letterSpacing: -1.3,
  },
  brandNameAccent: {
    color: colors.green2,
  },
  heroTagline: {
    color: colors.ink,
    fontSize: 19,
    lineHeight: 27,
    fontWeight: '900',
    textAlign: 'center',
    marginTop: 2,
  },
  heroTaglineCompact: {
    fontSize: 18,
    lineHeight: 24,
  },
  heroDescription: {
    maxWidth: 390,
    color: colors.muted,
    fontSize: 12,
    lineHeight: 18,
    fontWeight: '500',
    textAlign: 'center',
    paddingHorizontal: 5,
  },
  heroIllustration: {
    width: '100%',
    maxWidth: 440,
    alignSelf: 'center',
    marginTop: 1,
    marginBottom: 1,
  },
  actions: {
    width: '100%',
    gap: 9,
    alignItems: 'center',
    marginTop: 1,
  },
  primaryButton: {
    width: '92%',
    minHeight: 49,
    borderRadius: 15,
    backgroundColor: colors.greenStrong,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    shadowColor: colors.green,
    shadowOpacity: 0.16,
    shadowRadius: 9,
    shadowOffset: { width: 0, height: 4 },
    elevation: 3,
  },
  primaryButtonText: {
    color: colors.white,
    fontSize: 16,
    fontWeight: '900',
  },
  secondaryButton: {
    width: '92%',
    minHeight: 47,
    borderRadius: 14,
    borderWidth: 1.2,
    borderColor: colors.green2,
    backgroundColor: colors.surface,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 9,
  },
  secondaryButtonPressed: {
    backgroundColor: colors.surface2,
  },
  secondaryButtonText: {
    color: colors.green,
    fontSize: 15,
    fontWeight: '800',
  },
  demoButton: {
    minHeight: 34,
    paddingHorizontal: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  demoButtonText: {
    color: colors.green2,
    fontSize: 12,
    fontWeight: '700',
    textDecorationLine: 'underline',
    textDecorationColor: colors.greenSoft,
  },
  errorText: {
    color: colors.red,
    fontSize: 12,
    textAlign: 'center',
    paddingHorizontal: 8,
  },
  footerText: {
    color: colors.muted,
    fontSize: 10,
    lineHeight: 15,
    textAlign: 'center',
    paddingHorizontal: 8,
    marginTop: 4,
  },
  topGreenShape: {
    position: 'absolute',
    top: -75,
    left: -74,
    width: 240,
    height: 170,
    borderBottomRightRadius: 170,
    backgroundColor: colors.greenSoft,
    transform: [{ rotate: '-8deg' }],
  },
  topMintShape: {
    position: 'absolute',
    top: -83,
    left: 65,
    width: 240,
    height: 120,
    borderBottomLeftRadius: 110,
    borderBottomRightRadius: 120,
    backgroundColor: colors.surface2,
    transform: [{ rotate: '8deg' }],
  },
  bottomMintShape: {
    position: 'absolute',
    bottom: -68,
    left: -55,
    width: '118%',
    height: 125,
    borderTopLeftRadius: 170,
    borderTopRightRadius: 150,
    backgroundColor: colors.greenSoft,
    transform: [{ rotate: '-3deg' }],
  },
  bottomGreenShape: {
    position: 'absolute',
    bottom: -86,
    right: -70,
    width: 260,
    height: 110,
    borderTopLeftRadius: 140,
    backgroundColor: colors.greenSoft,
    transform: [{ rotate: '9deg' }],
  },
  pressed: {
    opacity: 0.82,
  },
  buttonPressed: {
    opacity: 0.9,
    transform: [{ scale: 0.99 }],
  },
});
}
