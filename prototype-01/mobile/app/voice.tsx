import React,{useEffect,useState} from 'react';
import { Text,View,Pressable,Alert,StyleSheet } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { ExpoSpeechRecognitionModule,useSpeechRecognitionEvent } from 'expo-speech-recognition';
import { Screen } from '@/components/Screen';
import { Card,Button,Field,Pill } from '@/components/UI';
import { useTheme } from '@/theme/ThemeContext';
import type { ThemeColors } from '@/constants/theme';
import { useLanguage } from '@/i18n/LanguageContext';
import { listCustomers,addLedgerLocal,type Customer } from '@/lib/localDb';
import { parseVoiceIntent,type VoiceDraft } from '@/lib/voiceParser';
import { formatMoneyMinor,toPaisa,localizeDigits } from '@/lib/format';
import { localizeErrorMessage } from '@/i18n/errorMessages';
import { getDemoCustomerFields } from '@/i18n/demoContent';
import { useDemoMode } from '@/i18n/useDemoMode';
import { syncPendingOperations } from '@/lib/sync';
function amountMinorToInput(amountMinor: number | null, language: 'bn' | 'en'): string {
 const amount = amountMinor ? amountMinor / 100 : 0;
 if (!amount) return '';
 const value = Number.isInteger(amount)
   ? String(amount)
   : amount.toFixed(2).replace(/0+$/, '').replace(/\.$/, '');
 return localizeDigits(value, language);
}

export default function Voice(){const { colors } = useTheme();const s=makeStyles(colors);
 const { t, language } = useLanguage();
 const isDemo = useDemoMode();
 const [busy,setBusy]=useState(false);
 const [transcript,setTranscript]=useState('');const [listening,setListening]=useState(false);const [customers,setCustomers]=useState<Customer[]>([]);const [draft,setDraft]=useState<VoiceDraft|null>(null);const [selectedId,setSelectedId]=useState('');const [amountText,setAmountText]=useState('');const [type,setType]=useState<'DUE'|'PAYMENT'|null>(null);const [message,setMessage]=useState('');
 useEffect(()=>{listCustomers().then(setCustomers);},[]);
 useSpeechRecognitionEvent('start',()=>{setListening(true);setMessage(t('voice.listening'));});
 useSpeechRecognitionEvent('end',()=>setListening(false));
 useSpeechRecognitionEvent('result',(event)=>{const text=event.results?.[0]?.transcript||'';if(text){setTranscript(text);}});
 useSpeechRecognitionEvent('error',()=>{setListening(false);setMessage(`${t('voice.error')}. ${t('voice.manualContinue')}`);});
 useEffect(()=>{if(transcript.trim()){const parsed=parseVoiceIntent(transcript,customers);setDraft(parsed);setType(parsed.entry_type);setAmountText(amountMinorToInput(parsed.amount_minor, language));if(parsed.customer_matches.length===1)setSelectedId(parsed.customer_matches[0].id);else setSelectedId('');}},[transcript,customers,language]);
 const start=async()=>{try{if(!ExpoSpeechRecognitionModule.isRecognitionAvailable()){setMessage(t('voice.unavailable'));return;}const permission=await ExpoSpeechRecognitionModule.requestPermissionsAsync();if(!permission.granted){setMessage(t('voice.permission'));return;}const onDevice=ExpoSpeechRecognitionModule.supportsOnDeviceRecognition();if(!onDevice){setMessage(t('voice.noOnDevice'));return;}setTranscript('');setDraft(null);ExpoSpeechRecognitionModule.start({lang:'bn-BD',interimResults:true,continuous:false,requiresOnDeviceRecognition:true,maxAlternatives:3});}catch(e){setMessage(localizeErrorMessage(e,language,t));}};
 const prepareManual=()=>{const parsed=parseVoiceIntent(transcript,customers);setDraft(parsed);setType(parsed.entry_type);setAmountText(amountMinorToInput(parsed.amount_minor, language));};
 const confirm=async()=>{
  if(busy)return;
  const customer=customers.find(c=>c.id===selectedId);
  const minor=toPaisa(amountText);
  if(!customer){Alert.alert(t('voice.customerRequired'),t('voice.customerRequiredMessage'));return;}
  if(!type){Alert.alert(t('voice.typeRequired'),t('voice.typeRequiredMessage'));return;}
  if(!minor){Alert.alert(t('voice.amountRequired'),t('voice.amountRequiredMessage'));return;}
  setBusy(true);
  let saved = false;
  try{
   await addLedgerLocal({customer_id:customer.id,entry_type:type,amount_minor:minor,source:'VOICE',note:transcript});
   try{await syncPendingOperations();}catch{}
   saved = true;
  }catch(e){
   Alert.alert(t('voice.notSavedTitle'),localizeErrorMessage(e,language,t));
  }finally{
   setBusy(false);
  }
  if(saved){
   const displayCustomer=getDemoCustomerFields(customer,language,isDemo);
   Alert.alert(t('voice.saved'),`${displayCustomer.name} · ${formatMoneyMinor(minor,language)}`);
   router.back();
  }
 };
 const matches=draft?.customer_matches||[];
 return <Screen><Pressable onPress={()=>router.back()} style={s.back}><Ionicons name="arrow-back" size={20} color={colors.ink}/><Text style={s.backText}>{t('common.back')}</Text></Pressable><Text style={s.title}>{t('voice.title')}</Text><Text style={s.sub}>{t('voice.subtitle')}</Text>
 <Card style={{alignItems:'center'}}><Pressable onPress={listening?()=>ExpoSpeechRecognitionModule.stop():start} style={[s.mic,{backgroundColor:listening?colors.redStrong:colors.greenStrong}]}><Ionicons name={listening?'stop':'mic'} size={34} color="white"/></Pressable><Text style={s.micTitle}>{listening?t('voice.listening'):t('voice.mic')}</Text><Text style={s.sub}>{t('voice.onDeviceHint')}</Text><Text style={s.sub}>{t('voice.banglaOnly')}</Text>{message?<Text style={s.message}>{message}</Text>:null}</Card>
 <Card><Text style={s.label}>{t('voice.manualTitle')}</Text><Field label={t('voice.manualLabel')} value={transcript} onChangeText={setTranscript} placeholder={t('voice.manualPlaceholder')} multiline/><Button title={t('voice.createDraft')} variant="soft" onPress={prepareManual}/></Card>
 {draft&&<Card><View style={s.draftHead}><Text style={s.label}>{t('voice.draft')}</Text><Pill text={t('voice.notSaved')} tone="amber"/></View><Text style={s.sub}>{t('voice.transcript')}: {transcript}</Text>
  <Text style={s.label}>{t('voice.selectCustomer')}</Text>{matches.length>1?<Text style={s.warning}>{t('voice.duplicate')}</Text>:null}
  {matches.map(c=>{const display=getDemoCustomerFields(c,language,isDemo);return <Pressable key={c.id} onPress={()=>setSelectedId(c.id)} style={[s.match,{borderColor:selectedId===c.id?colors.green:colors.line,backgroundColor:selectedId===c.id?colors.greenSoft:colors.surface}]}><Text style={{fontWeight:'800',color:colors.ink}}>{display.name}{display.alias?` · ${display.alias}`:''}</Text><Text style={s.sub}>{display.phone||display.area||t('common.noIdentity')}</Text></Pressable>;})}
  {matches.length===0?<Text style={s.warning}>{t('voice.noMatch')}</Text>:null}
  {matches.length!==customers.length&&<View style={{gap:7}}>{customers.filter(c=>!matches.some(m=>m.id===c.id)).map(c=>{const display=getDemoCustomerFields(c,language,isDemo);return <Pressable key={c.id} onPress={()=>setSelectedId(c.id)} style={[s.match,{borderColor:selectedId===c.id?colors.green:colors.line,backgroundColor:selectedId===c.id?colors.greenSoft:colors.surface}]}><Text style={{fontWeight:'700',color:colors.ink}}>{display.name}{display.alias?` · ${display.alias}`:''}</Text></Pressable>;})}</View>}
  <Text style={s.label}>{t('voice.chooseType')}</Text><View style={s.typeRow}><Button title={t('voice.due')} variant={type==='DUE'?'danger':'soft'} onPress={()=>setType('DUE')} style={{flex:1}}/><Button title={t('voice.payment')} variant={type==='PAYMENT'?'primary':'soft'} onPress={()=>setType('PAYMENT')} style={{flex:1}}/></View>
  <Field label={t('voice.amount')} value={amountText} onChangeText={setAmountText} keyboardType="numeric" placeholder={t('voice.amountPlaceholder')}/>
  <Button title={busy?t('entry.saving'):t('voice.confirm')} onPress={confirm} disabled={busy}/><Text style={s.warning}>{t('voice.warning')}</Text>
 </Card>}
 </Screen>;
}
function makeStyles(colors: ThemeColors) { return StyleSheet.create({back:{flexDirection:'row',alignItems:'center',gap:8},backText:{fontWeight:'700',color:colors.ink},title:{fontSize:25,fontWeight:'900',color:colors.ink},sub:{fontSize:13,color:colors.muted,lineHeight:20},mic:{width:86,height:86,borderRadius:43,alignItems:'center',justifyContent:'center'},micTitle:{fontSize:17,fontWeight:'900',color:colors.ink},message:{fontSize:12,color:colors.amber,textAlign:'center'},label:{fontSize:14,fontWeight:'900',color:colors.ink},draftHead:{flexDirection:'row',justifyContent:'space-between',alignItems:'center'},match:{borderWidth:1,borderRadius:12,padding:11,gap:3},warning:{fontSize:12,color:colors.amber,lineHeight:18},typeRow:{flexDirection:'row',gap:8}});
}
