import React,{useState} from 'react';
import { Text, Alert, StyleSheet } from 'react-native';
import { router } from 'expo-router';
import { Screen } from '@/components/Screen';
import { Button, Card, Field } from '@/components/UI';
import { apiLogin } from '@/lib/api';
import { saveSession } from '@/lib/auth';
import { syncPendingOperations } from '@/lib/sync';
import { useTheme } from '@/theme/ThemeContext';
import type { ThemeColors } from '@/constants/theme';
import { useLanguage } from '@/i18n/LanguageContext';
import { localizeErrorMessage } from '@/i18n/errorMessages';
export default function Login(){const { colors } = useTheme();const s=makeStyles(colors);
 const { t, language } = useLanguage();
 const [phone,setPhone]=useState('');const [password,setPassword]=useState('');const [busy,setBusy]=useState(false);
 const submit=async()=>{setBusy(true);try{const r=await apiLogin(phone,password);await saveSession(r.access_token, r.shop.id);try{await syncPendingOperations();}catch{}router.replace('/(tabs)');}catch(e){Alert.alert(t('login.failed'),localizeErrorMessage(e,language,t));}finally{setBusy(false);}};
 return <Screen><Text style={s.title}>{t('login.title')}</Text><Card><Field label={t('login.phone')} value={phone} onChangeText={setPhone} keyboardType="phone-pad" placeholder={t('login.phonePlaceholder')}/><Field label={t('login.password')} value={password} onChangeText={setPassword} placeholder={t('login.passwordPlaceholder')}/><Button title={busy?t('login.submitting'):t('login.submit')} onPress={submit} disabled={busy}/></Card></Screen>;
}
function makeStyles(colors: ThemeColors) { return StyleSheet.create({title:{fontSize:26,fontWeight:'900',color:colors.ink}});
}
