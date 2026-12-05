import React,{useState} from 'react';
import { View, Text, Alert, StyleSheet } from 'react-native';
import { router } from 'expo-router';
import { Screen } from '@/components/Screen';
import { Button, Card, Field } from '@/components/UI';
import { apiRegister } from '@/lib/api';
import { saveSession } from '@/lib/auth';
import { syncPendingOperations } from '@/lib/sync';
import { useTheme } from '@/theme/ThemeContext';
import type { ThemeColors } from '@/constants/theme';
import { useLanguage } from '@/i18n/LanguageContext';
import { localizeErrorMessage } from '@/i18n/errorMessages';
export default function Register(){const { colors } = useTheme();const s=makeStyles(colors);
 const { t, language } = useLanguage();
 const [shop,setShop]=useState('');const [owner,setOwner]=useState('');const [phone,setPhone]=useState('');const [password,setPassword]=useState('');const [busy,setBusy]=useState(false);
 const submit=async()=>{if(!shop.trim()||!owner.trim()||phone.trim().length<8||password.length<8){Alert.alert(t('register.incompleteTitle'),t('register.incompleteMessage'));return;}setBusy(true);try{const r=await apiRegister({shop_name:shop,owner_name:owner,phone,password});await saveSession(r.access_token, r.shop.id);try{await syncPendingOperations();}catch{}router.replace('/(tabs)');}catch(e){Alert.alert(t('register.failed'),localizeErrorMessage(e,language,t));}finally{setBusy(false);}};
 return <Screen><Text style={s.title}>{t('register.title')}</Text><Text style={s.sub}>{t('register.subtitle')}</Text><Card><Field label={t('register.shop')} value={shop} onChangeText={setShop} placeholder={t('register.shopPlaceholder')}/><Field label={t('register.owner')} value={owner} onChangeText={setOwner} placeholder={t('register.ownerPlaceholder')}/><Field label={t('register.phone')} value={phone} onChangeText={setPhone} keyboardType="phone-pad" placeholder={t('register.phonePlaceholder')}/><Field label={t('register.password')} value={password} onChangeText={setPassword} placeholder={t('register.passwordHint')}/><Button title={busy?t('register.submitting'):t('register.submit')} onPress={submit} disabled={busy}/></Card><Text style={s.note}>{t('register.backendRequired')}</Text></Screen>;
}
function makeStyles(colors: ThemeColors) { return StyleSheet.create({title:{fontSize:26,fontWeight:'900',color:colors.ink},sub:{fontSize:14,color:colors.muted},note:{fontSize:12,color:colors.muted,textAlign:'center'}});
}
