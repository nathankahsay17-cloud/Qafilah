const letters=/[\u064B-\u065F\u0670]/g;
function normalize(text) {
 return String(text??'').toLowerCase().normalize('NFKC').replace(letters,'').replace(/[أإآ]/g,'ا').replace(/ى/g,'ي')
  .replace(/[٠-٩]/g,ch=>String(ch.charCodeAt(0)-1632)).replace(/[۰-۹]/g,ch=>String(ch.charCodeAt(0)-1776))
  .replace(/[٫]/g,'.').replace(/[؟!،,؛:]/g,' ').replace(/[.?!]+$/,'').replace(/\s+/g,' ').trim();
}
const numbers={one:1,two:2,three:3,four:4,five:5,six:6,seven:7,eight:8,nine:9,ten:10,eleven:11,twelve:12,thirteen:13,fourteen:14,fifteen:15,twenty:20,thirty:30,'خمسة عشر':15,'خمستعش':15,'اثني عشر':12,'اثنا عشر':12,'اثنتا عشرة':12,'ثنتعش':12,'اثنعش':12,'اثنعشر':12,'ثنعش':12,'عشرين':20,'ثلاثين':30};
const prices=/(\bprice\b|\baed\b|dirham|السعر|سعر|درهم|دراهم)/;
const quantity=/(\bqty\b|\bquantity\b|\bstock\b|\bbox(?:es)?\b|portion|pieces?|الكمية|الكميه|كمية|كميه|صناديق|صندوق|علبة|علب|حبات|حبة|حصص)/;
const edits=/(\bmake\b|\bchange\b|\bcorrect\b|\bset\b|\bupdate\b|خلي|خلها|خله|عدل|بدل|غير|صحح)/;
export function intentFor(text,items=[]) {
 const str=normalize(text);
 if(/^(?:(?:please|نعم|هيه|موافق)\s+)?(?:publish(?: (?:it|this|the listing|the offer))?|انشر(?:ي|ه|يه)?(?: (?:العرض|الاعلان))?)(?: (?:please|لو سمحت))?$/.test(str))return {kind:'publish'};
 if(/^(new offer|new listing|عرض يديد|عرض جديد)(?:\s|$)/.test(str))return {kind:'new'};
 if(/^(?:cancel(?: this)?(?: draft)?|الغ(?:ي)?(?: المسودة)?|كنسل)(?:\s*)$/.test(str))return {kind:'cancel'};
 if(/\b(?:no|not|don.t|never)\b|(?:^|\s)(?:مب|مبغيت|مو|لا|ما)(?:\s|$)|\bminus\b|(?:^|\s)-\d/.test(str))return {kind:'review'};
 // A correction changes exactly one known field, on one named product or the sole product.
 const price=prices.test(str),qty=quantity.test(str),edit=edits.test(str);
 if(!price&&!qty&&!edit)return {kind:'review'};
 if(price&&qty&&/\b(?:quantity|qty|stock)\b|الكمية|الكميه|كمية|كميه/.test(str))return {kind:'ambiguous'};
 let spelled=str;
 for(const [word,num] of Object.entries(numbers).sort((a,b)=>b[0].length-a[0].length))spelled=spelled.replace(new RegExp('(^|\\s)'+word+'(?=\\s|$)','g'),'$1'+num);
 const ns=spelled.match(/[-+]?\d+(?:\.\d+)?/g)||[];
 if(ns.length!==1)return {kind:'ambiguous'};
 const val=Number(ns[0]);if(val<=0||(price?(val>100000||!/^\d+(?:\.\d{1,2})?$/.test(ns[0])):(!Number.isSafeInteger(val)||val>10000)))return {kind:'ambiguous'};
 const matched=items.map((item,i)=>[item,i]).filter(([it])=>[it.en,it.ar].some(name=>name&&str.includes(normalize(name))));
 if(items.length!==1&&matched.length!==1)return {kind:'ambiguous'};
 return {kind:'correct',index:items.length===1?0:matched[0][1],field:price?'price':'qty',val};
}
const unitName={box:'علبة',boxes:'علبة',portion:'حصة',pack:'عبوة',piece:'قطعة',kg:'كيلوغرام',kilogram:'كيلوغرام',cup:'كوب',bottle:'قارورة'};
export const validPin=(lat,lon)=>Number.isFinite(lat)&&lat>=22&&lat<=25&&Number.isFinite(lon)&&lon>=51&&lon<=55;
const validText=(v,max)=>typeof v==='string'&&v.trim().length>0&&v.trim().length<=max;
export function readyItems(items) {
 return Array.isArray(items)&&items.length>0&&items.length<=8&&items.every(i=>i&&validText(i.en,90)&&validText(i.ar,90)&&validText(i.unit,24)&&
  Number.isInteger(i.qty)&&i.qty>0&&i.qty<=10000&&Number.isFinite(i.price)&&i.price>=.01&&i.price<=100000&&Math.abs(i.price*100-Math.round(i.price*100))<1e-6);
}
function itemText(i) {
 const qty=i.qty??'الكمية مب مذكورة',price=i.price!=null?i.price+' درهم':'السعر مب مذكور',unit=unitName[i.unit?.toLowerCase()]||i.unit||'وحدة';
 return i.ar+'، '+qty+' '+unit+'، بسعر '+price+' للوحدة';
}
export function reviewMessage(record,lead='') {
 const items=record.draft?.items||[],ready=readyItems(items),pin=validPin(record.lat,record.lon);
 const parts=[lead,items.length?'سمعت عرضك بهالشكل. '+items.map(itemText).join('. ')+'.':'ما قدرت أحدد كل تفاصيل العرض. افتح رابط المراجعة الخاص وكمل البيانات.'];
 if(record.draft?.shop)parts.push('اسم البسطة '+record.draft.shop+'.');
 if(record.draft?.hasPhoto)parts.push('ستُنشر صورة المنتج الأول مع العرض.');
 if(items.length)parts.push('هالتفاصيل صح؟ إذا تبا تعدّل، قول الكمية أو السعر اليديد.');
 if(!ready&&items.length)parts.push('كمّل الاسم والوحدة والكمية والسعر في الرابط، أو أرسل تصحيح للكمية أو السعر.');
 if(!pin)parts.push('أرسل موقع الاستلام الدقيق من زر الموقع في واتساب.');
 if(pin&&ready)parts.push('موقع الاستلام '+(record.draft.place||'الموقع اللي أرسلته')+'. إذا قلت «انشر»، توافق إن رقم واتسابك وموقع الاستلام الدقيق يظهرون للزوار مع العرض.');
 return {reply:parts.filter(Boolean).join(' '),prompt:pin&&ready?1:0};
}
