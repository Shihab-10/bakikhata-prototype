import type { Customer } from './localDb';

const digitMap: Record<string,string> = {'০':'0','১':'1','২':'2','৩':'3','৪':'4','৫':'5','৬':'6','৭':'7','৮':'8','৯':'9'};
const words: Record<string,number> = {
  'শূন্য':0,'এক':1,'একটা':1,'একটি':1,'দুই':2,'দু':2,'দুটো':2,'তিন':3,'চার':4,'পাঁচ':5,'ছয়':6,'ছয়':6,'সাত':7,'আট':8,'নয়':9,'নয়':9,
  'দশ':10,'এগারো':11,'বারো':12,'তেরো':13,'চৌদ্দ':14,'পনেরো':15,'ষোল':16,'সতেরো':17,'আঠারো':18,'উনিশ':19,
  'বিশ':20,'ত্রিশ':30,'চল্লিশ':40,'পঞ্চাশ':50,'ষাট':60,'সত্তর':70,'আশি':80,'নব্বই':90,
  'একশ':100,'একশত':100,'দুইশ':200,'তিনশ':300,'চারশ':400,'পাঁচশ':500,'ছয়শ':600,'ছয়শ':600,'সাতশ':700,'আটশ':800,'নয়শ':900,'নয়শ':900,
};
function normalize(text: string) { return text.toLowerCase().replace(/[০-৯]/g, d => digitMap[d]).replace(/[৳,।!?]/g,' ').replace(/\s+/g,' ').trim(); }
function parseWordAmount(tokens: string[]): number | null {
  let total=0, current=0, found=false;
  for (const token of tokens) {
    if (token === 'লাখ' || token === 'লক্ষ') { total += Math.max(current,1) * 100000; current=0; found=true; continue; }
    if (token === 'হাজার') { total += Math.max(current,1) * 1000; current=0; found=true; continue; }
    if (token === 'শত' || token === 'শো') { current = Math.max(current,1) * 100; found=true; continue; }
    if (token in words) { current += words[token]; found=true; }
  }
  const value=total+current;
  return found && value>0 ? value : null;
}
export function parseBanglaAmount(text: string): number | null {
  const n=normalize(text);
  const digitMatch=n.match(/(?:^|\s)(\d+(?:\.\d+)?)(?=\s*(?:টাকা|টাক|৳|$))/);
  if (digitMatch) return Math.round(Number(digitMatch[1])*100);
  const tokens=n.split(' ').filter(t=>t && !['টাকা','টাক','টাকার','মাত্র','দেন','দিল','দিলো','দিছে','দিছি','নিল','নিলো','নিয়েছে','নিয়েছে','বাকি','জমা','করল','করেছে','করেন','আমাকে','দাও','দেন'].includes(t));
  const amount=parseWordAmount(tokens);
  return amount === null ? null : amount*100;
}
export type VoiceDraft = { entry_type:'DUE'|'PAYMENT'|null; amount_minor:number|null; customer_matches:Customer[]; customer_query:string; transcript:string; needs_clarification:boolean };
export function parseVoiceIntent(transcript: string, customers: Customer[]): VoiceDraft {
  const n=normalize(transcript);
  const dueWords=['বাকি','ধার','লিখে রাখ','নিল','নিয়েছে','নিয়েছে','বাকি কর'];
  const paymentWords=['জমা','পরিশোধ','দিল','দিলো','দিছে','দিছি','পেমেন্ট','টাকা দিল'];
  const hasDue=dueWords.some(w=>n.includes(w)); const hasPayment=paymentWords.some(w=>n.includes(w));
  const entry_type: 'DUE'|'PAYMENT'|null = hasDue && !hasPayment ? 'DUE' : hasPayment && !hasDue ? 'PAYMENT' : null;
  const amount_minor=parseBanglaAmount(transcript);
  const matches=customers.filter(c=>{
    const name=normalize(c.name); const alias=c.alias ? normalize(c.alias) : '';
    return (name.length>1 && n.includes(name)) || (alias.length>1 && n.includes(alias));
  });
  const customer_matches=matches.length ? matches : [];
  const customer_query=customer_matches[0]?.name || '';
  return {entry_type,amount_minor,customer_matches,customer_query,transcript,needs_clarification:!entry_type || !amount_minor || customer_matches.length!==1};
}
