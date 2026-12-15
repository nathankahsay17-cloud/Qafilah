/* Qafilah's small, editable bilingual pilot catalogue. Works in browsers and Node. */
(function (root) {
  'use strict';

  const sampleAr = 'عندي خمس عشرة علبة تمر خلاص، سعر العلبة خمسة وعشرين درهم، وعندي ثمان حبات رقاق، الحبة خمسة دراهم. الاستلام في مزيرعة.';
  const sampleEn = 'I have fifteen boxes of Khalas dates at twenty-five dirhams each, and eight pieces of regag at five dirhams each. Pickup in Mezaira’a.';
  const pricingRule = 'Illustrative AED prices per unit. For 20 or more units in stock, suggest 10% below the catalogue price, rounded to the nearest dirham. The seller chooses the final price.';

  function product(key, en, ar, unit, base, aliases, rates) {
    return { key, en, ar, unit, base, aliases: [en, ar].concat(aliases), rates: Object.assign({[unit]: base}, rates) };
  }

  const catalog = [
    product('khalas', 'Khalas dates', 'تمر خلاص', 'box', 25, ['khalas', 'khlas dates', 'khalas date', 'خلاص', 'الخلاص', 'تمور خلاص', 'تمور الخلاص', 'تمر الخلاص'], {kg: 30, bag: 18}),
    product('dabbas', 'Dabbas dates', 'تمر دباس', 'box', 22, ['dabbas', 'dabas', 'dabbas date', 'دباس', 'الدباس', 'تمور الدباس', 'تمور دباس', 'تمر الدباس'], {kg: 26, bag: 16}),
    product('fard', 'Fard dates', 'تمر فرض', 'box', 24, ['fard', 'fardh', 'fardh dates', 'fard date', 'فرض', 'الفرض', 'تمور الفرض', 'تمر الفرض'], {kg: 27, bag: 17}),
    product('khenaizi', 'Khenaizi dates', 'تمر خنيزي', 'box', 24, ['khenaizi', 'khenizi', 'khunaizi', 'khneizi', 'خنيزي', 'الخنيزي', 'تمور الخنيزي', 'تمر الخنيزي'], {kg: 27, bag: 17}),
    product('barhi', 'Barhi dates', 'تمر برحي', 'box', 23, ['barhi', 'barhee', 'barhi date', 'برحي', 'البرحي', 'تمور البرحي', 'تمر البرحي', 'رطب برحي'], {kg: 26, bag: 17}),
    product('lulu', 'Lulu dates', 'تمر لولو', 'box', 24, ['lulu date', 'lulu', 'لولو', 'اللولو', 'تمور اللولو', 'تمر اللولو'], {kg: 26, bag: 16}),
    product('medjool', 'Medjool dates', 'تمر مجدول', 'box', 30, ['medjool', 'majhool', 'majhoul', 'medjoul', 'مجدول', 'المجدول', 'مجهول', 'تمر المجدول', 'تمر المجهول'], {kg: 38, bag: 21}),
    product('dates', 'Dates', 'تمر', 'box', 20, ['date fruit', 'date fruits', 'fresh dates', 'تمور', 'التمور', 'رطب', 'التمر', 'الرطب'], {kg: 23, bag: 14}),
    product('regag', 'Regag bread', 'خبز رقاق', 'piece', 5, ['regag', 'ragag', 'rigag', 'rgaag', 'reqaq', 'rgeig', 'رقاق', 'الرقاق', 'خبز الرقاق', 'خبز رقاق', 'رقاق اماراتي'], {pack: 16, plate: 10}),
    product('coffee', 'Arabic coffee', 'قهوة عربية', 'cup', 6, ['emirati coffee', 'arabian coffee', 'arabic gahwa', 'gahwa', 'qahwa', 'gahwah', 'coffee', 'قهوة', 'قهوه', 'القهوة', 'قهوة عربيه', 'قهوة اماراتية', 'قهوه عربي', 'دلة قهوة'], {pot: 35, bottle: 18}),
    product('luqaimat', 'Luqaimat', 'لقيمات', 'portion', 12, ['luqaymat', 'luqemat', 'lugaimat', 'leqaimat', 'logaimat', 'اللقيمات', 'لقيمات اماراتية', 'لقيمات مقرمشة'], {piece: 2, box: 18, plate: 12}),
    product('basket', 'Palm-leaf basket', 'سلة خوص', 'piece', 35, ['palm baskets', 'palm basket', 'palm leaf baskets', 'palm leaf basket', 'handwoven basket', 'woven baskets', 'woven basket', 'خوص السلال', 'سلال الخوص', 'سلال خوص', 'سلة من الخوص', 'سلة الخوص']),
    product('mat', 'Palm-leaf mat', 'حصير خوص', 'piece', 48, ['palm mats', 'palm mat', 'palm leaf mats', 'palm leaf mat', 'woven mats', 'woven mat', 'حصير', 'حصيرة خوص', 'حصير الخوص', 'حصائر الخوص']),
    product('crafts', 'Palm-leaf handicrafts', 'مشغولات خوص', 'piece', 28, ['palm crafts', 'palm craft', 'palm handicrafts', 'palm leaf crafts', 'khoos', 'khoos crafts', 'خوص', 'الخوص', 'منتجات خوص', 'صناعات خوصية', 'مشغولات الخوص'])
  ];

  function place(id, en, ar, lat, lon, aliases) {
    return {id, en, ar, name: en, lat, lon, aliases: [en, ar].concat(aliases)};
  }
  // Coordinates correspond to landmarks in the bundled Liwa map. These are approximate pickup areas.
  const places = [
    place('fort', 'Mezaira’a Fort', 'حصن مزيرعة', 23.13891, 53.78048, ['mezairaa fort', 'mezaira fort', 'mezairah fort', 'mizairaa fort', 'قلعة مزيرعة', 'حصن المزيرعة', 'مزيرعة فورت']),
    place('festival', 'Liwa Festival grounds', 'موقع مهرجان ليوا', 22.97435, 53.78578, ['liwa festival', 'liwa international festival', 'festival grounds', 'مهرجان ليوا', 'موقع مهرجان ليوا', 'ارض المهرجان', 'ساحة مهرجان ليوا']),
    place('moreeb', 'Tel Moreeb', 'تل مرعب', 22.98050, 53.78660, ['tal moreeb', 'moreeb dune', 'moreeb', 'moreb dune', 'تل مريب', 'تلة مرعب', 'تل المرعب', 'تل مرهب']),
    place('mezairaa', 'Mezaira’a', 'مزيرعة', 23.14450, 53.77694, ['mezaira', 'mezairaa', 'mezairah', 'muzayriah', 'muzayri', 'mezayraa', 'mizairaa', 'mezayra', 'madinat mezairaa', 'المزيرعة', 'مزيرعه', 'مزيرعا']),
    place('zayed', 'Madinat Zayed', 'مدينة زايد', 23.61829, 53.72899, ['zayed city', 'madinat zayid', 'مدينة زايد الظفرة', 'مدينه زايد']),
    place('liwa', 'Liwa Oasis', 'واحة ليوا', 23.13, 53.78, ['liwa', 'liwa oasis', 'واحه ليوا', 'ليوا'])
  ];

  const unitNames = {
    box: ['box', 'boxes', 'علبة', 'علبه', 'علب', 'العلبة', 'صندوق', 'الصندوق', 'صناديق', 'كرتون', 'كراتين'],
    piece: ['piece', 'pieces', 'each', 'حبة', 'حبات', 'الحبة', 'قطعة', 'قطع', 'القطعة'],
    cup: ['cup', 'cups', 'فنجان', 'فناجين', 'كوب', 'اكواب', 'الكوب'],
    portion: ['portion', 'portions', 'serving', 'servings', 'حصة', 'حصص', 'وجبة', 'وجبات'],
    pot: ['pot', 'pots', 'flask', 'flasks', 'dallah', 'دلة', 'دلال', 'الدلة', 'ترمس', 'ترامس'],
    kg: ['kg', 'kgs', 'kilo', 'kilos', 'kilogram', 'kilograms', 'كيلو', 'كيلوغرام', 'كيلوجرام', 'كجم'],
    bag: ['bag', 'bags', 'كيس', 'اكياس', 'الكيس'], pack: ['pack', 'packs', 'packet', 'packets', 'عبوة', 'عبوات', 'باقه'],
    plate: ['plate', 'plates', 'tray', 'trays', 'طبق', 'اطباق', 'صحن', 'صحون', 'صينية', 'صواني'],
    bottle: ['bottle', 'bottles', 'قنينة', 'قارورة', 'قناني', 'قوارير', 'زجاجة', 'زجاجات']
  };
  const dualUnits = {علبتين:'box', علبتان:'box', صندوقين:'box', حبتين:'piece', قطعتين:'piece', كوبين:'cup', فنجانين:'cup', كيلوين:'kg', صحنين:'plate', طبقين:'plate', كيسين:'bag', دلتين:'pot'};

  const simpleEn = {
    zero:0, one:1, two:2, three:3, four:4, five:5, six:6, seven:7, eight:8, nine:9, ten:10, eleven:11,
    twelve:12, thirteen:13, fourteen:14, fifteen:15, sixteen:16, seventeen:17, eighteen:18, nineteen:19,
    twenty:20, thirty:30, forty:40, fifty:50, sixty:60, seventy:70, eighty:80, ninety:90, dozen:12
  };
  const arabicForms = [
    [0,'صفر'],[1,'واحد واحدة احد احدى وحدة وحده'],[2,'اثنان اثنين اثنتان اثنتين اثنا اثني اثنتا اثنتي ثنتين ثنين اتنين تنين اثنان'],
    [3,'ثلاث ثلاثة ثلاثه تلات تلاتة'],[4,'اربع اربعة'],[5,'خمس خمسة'],[6,'ست ستة'],[7,'سبع سبعة'],[8,'ثمان ثماني ثمانيه ثمانية تمن تمانية'],[9,'تسع تسعة'],
    [10,'عشر عشرة'],[11,'احدعشر حدعش احدعش حدعشر حداشر حدعش'],[12,'اثنعش اثناعش اثنعشر اثناشر ثنعش اطعش اتناشر'],
    [13,'ثلاثتعش ثلاثطعش ثلاثطاش تلاتاشر'],[14,'اربعتعش اربعطعش اربعتاشر'],[15,'خمستعش خمستعشر خمستاشر خمسطعش خمسطاش'],
    [16,'ستعش ستعشر ستاشر ستطعش'],[17,'سبعتعش سبعطعش سبعتاشر'],[18,'ثمانتعش ثمنطعش ثمنتعش تمنتاشر'],[19,'تسعتعش تسعطعش تسعتاشر'],
    [20,'عشرون عشرين'],[30,'ثلاثون ثلاثين تلاتين'],[40,'اربعون اربعين'],[50,'خمسون خمسين'],[60,'ستون ستين'],
    [70,'سبعون سبعين'],[80,'ثمانون ثمانين'],[90,'تسعون تسعين'],[100,'مئة مائة مية ميه'],[200,'مئتان مئتين مائتان مائتين ميتين'],
    [300,'ثلاثمئة ثلاثمائة ثلاثمية'],[400,'اربعمئة اربعمائة اربعمية'],[500,'خمسمئة خمسمائة خمسمية'],[600,'ستمئة ستمائة ستمية'],
    [700,'سبعمئة سبعمائة سبعمية'],[800,'ثمانمئة ثمانمائة ثمانمية'],[900,'تسعمئة تسعمائة تسعمية']
  ];

  function digits(text) {
    return String(text).replace(/[٠-٩]/g, c => String(c.charCodeAt(0)-0x660))
      .replace(/[۰-۹]/g, c => String(c.charCodeAt(0)-0x6f0)).replace(/٫/g,'.').replace(/٬/g,'')
      .replace(/(\d),(?=\d{3}(?:\D|$))/g,'$1');
  }
  function normalize(text) {
    return digits(text).toLowerCase().normalize('NFKC').replace(/د\s*\.\s*[إا]\.?/g,' درهم ').replace(/[\u064b-\u065f\u0670\u0640]/g,'')
      .replace(/[أإآٱ]/g,'ا').replace(/[ةۀ]/g,'ه').replace(/ى/g,'ي').replace(/[’‘'ʼ]/g,'')
      .replace(/[-–—]/g,' ').replace(/،/g,',').replace(/؛/g,';').replace(/؟/g,'?');
  }
  const arr = text => normalize(text).match(/\d+(?:\.\d+)?|[\p{L}]+|[.,;!?]/gu) || [];
  const arNumbers = {};
  arabicForms.forEach(([value, aliases]) => aliases.split(' ').forEach(word => { arNumbers[normalize(word)] = value; }));
  const dual = new Map(Object.entries(dualUnits).map(([word, unit]) => [normalize(word),unit]));
  const units = new Map();
  Object.entries(unitNames).forEach(([unit, words]) => words.forEach(word => units.set(normalize(word),unit)));
  const currencies = new Set(arr('aed dh dhs dhm dirham dirhams درهم درهما الدراهم دراهم دراهمه'));
  const prefixWords = new Set(arr('عندي عندنا عندي متوفر متوفره متاحة موجود موجوده ابيع معي وعندي للسعر سعر بسعر السعر للحبة الحبة العلبة لكل الاستلام استلام الموقع وفي وانا املك'));
  const products = catalog.flatMap(item => item.aliases.map(alias => ({key:item.key, item, tokens:arr(alias)})));
  const areas = places.flatMap(location => location.aliases.map(alias => ({location, tokens:arr(alias)})));
  const dictionary = new Set([...products,...areas].flatMap(a=>a.tokens).concat([...units.keys(),...currencies,...prefixWords,...Object.keys(arNumbers)]));
  const knownAr = w => Object.hasOwn(arNumbers,w);
  const numericToken = w => typeof w === 'string' && /^\d+(\.\d+)?$/.test(w);

  function tokens(text) {
    const result = [];
    for (let word of arr(text)) {
      if (word.startsWith('و') && word.length > 1 && !dictionary.has(word) && (dictionary.has(word.slice(1)) || word.slice(1).startsWith('ب') && knownAr(word.slice(2)))) {
        result.push('و'); word=word.slice(1);
      }
      if (word.startsWith('ب') && word.length > 1 && !dictionary.has(word) && knownAr(word.slice(1))) {
        result.push('ب'); word = word.slice(1);
      }
      result.push(word);
    }
    return result;
  }
  function startsWithAt(list, sequence, index) {
    return sequence.every((token, offset) => token === list[index+offset]);
  }
  function mentionsFrom(list, entries) {
    const matches = [];
    for (let i=0; i<list.length; i++) {
      let best = null;
      for (const entry of entries) {
        if (entry.tokens[0] === list[i] && (!best || best.tokens.length<entry.tokens.length) && startsWithAt(list,entry.tokens,i)) best=entry;
      }
      if (best) {
        matches.push({entry:best, start:i, end:i+best.tokens.length});
        i += best.tokens.length-1;
      }
    }
    return matches;
  }
  function englishNumber(words, start) {
    let end=start;
    function small() {
      const word=words[end];
      if (!Object.hasOwn(simpleEn, word)) return null;
      let value=simpleEn[word]; end++;
      if (value>=20 && value%10===0 && simpleEn[words[end]]>0 && simpleEn[words[end]]<10) value+=simpleEn[words[end++]];
      return value;
    }
    let value=small();
    if (value === null && words[end] !== 'hundred') return null;
    if (words[end]==='hundred') {
      value=(value || 1)*100; end++;
      if (words[end]==='and' && Object.hasOwn(simpleEn,words[end+1])) end++;
      value+=small() || 0;
    }
    return {start,end,value:value||0};
  }
  function arabicNumber(words,start) {
    if (!knownAr(words[start])) return null;
    let end=start+1, value=arNumbers[words[start]];
    if (value>0 && value<10 && arNumbers[words[end]]===10) { value+=10; end++; }
    if (value>0 && value<=9 && words[end]==='و' && arNumbers[words[end+1]]>=20 && arNumbers[words[end+1]]<=90) {
      value+=arNumbers[words[end+1]]; end+=2;
    }
    if (value>=100 && words[end]==='و' && knownAr(words[end+1]) && arNumbers[words[end+1]]<100) {
      const tail=arabicNumber(words,end+1); value+=tail.value; end=tail.end;
    }
    return {start,end,value};
  }
  function numbersIn(words) {
    const spans=[];
    for (let i=0; i<words.length;) {
      const word=words[i]; let span=null;
      if (numericToken(word)) span={start:i,end:i+1,value:Number(word)};
      else if (dual.has(word)) span={start:i,end:i+1,value:2,unit:dual.get(word)};
      else span=englishNumber(words,i) || arabicNumber(words,i);
      if (span) { spans.push(span); i=span.end; } else i++;
    }
    return spans;
  }
  const priceWords=new Set(arr('at priced price costs cost بسعر سعر ب السعر'));
  function isPrice(words,span) {
    const before=words[span.start-1], after=words[span.end];
    if (currencies.has(before)||currencies.has(after)||priceWords.has(before)) return true;
    if (['uae','emirati','اماراتي'].includes(after) && currencies.has(words[span.end+1])) return true;
    if (['each','apiece','per','للقطعه','للحبه','للعلبه','للكيلو','للكوب'].includes(after)) return true;
    return false;
  }
  function closest(words,span,mentions,kind) {
    let best=null, bestScore=Infinity;
    for (const m of mentions) {
      const before=span.end<=m.start;
      const inBetween=before ? words.slice(span.end,m.start) : words.slice(m.end,span.start);
      const score=inBetween.length + inBetween.filter(t=>['and','و','plus','ثم'].includes(t)).length*14
        + inBetween.filter(t=>[','].includes(t)).length*1.5 + inBetween.filter(t=>[';','.','!','?'].includes(t)).length*14
        + ((kind==='price'&&before)||(kind==='quantity'&&!before)?3:0);
      const connector=inBetween.findIndex(t=>['and','و','plus','ثم'].includes(t));
      if (connector>=0 && (kind==='quantity'||!['each','cost','costs','price','سعر','السعر','بسعر'].includes(inBetween[connector+1]))) continue;
      if (kind==='quantity' && inBetween.some(t=>[';','.','!','?'].includes(t))) continue;
      if (score<bestScore) { bestScore=score; best=m; }
    }
    return best ? {mention:best,score:bestScore} : null;
  }
  function unitFor(words,span,mention) {
    if (span.unit) return span.unit;
    const near=words.slice(span.end,span.end+4);
    for (const word of near) {
      if (units.has(word) && word!=='each') return units.get(word);
      if ([',','.',';','and','و'].includes(word)) break;
    }
    return mention.entry.item.unit;
  }
  function pricingUnit(words,span) {
    const tail=words.slice(span.end,span.end+5);
    if (currencies.has(tail[0])) tail.shift();
    if (['per','a','each','لل','لكل'].includes(tail[0])) {
      return units.get(tail[1]) || null;
    }
    if (typeof tail[0]==='string' && tail[0].startsWith('لل')) return units.get(tail[0].slice(2)) || null;
    return null;
  }
  const coordinates=/\b(2[2-6]\.\d{2,})\s*[,،]\s*(5[1-6]\.\d{2,})\b/;
  function pickup(text) {
    const norm=normalize(text);
    const pair=norm.match(coordinates);
    if (pair) return {place:'Pinned pickup',lat:Number(pair[1]),lon:Number(pair[2]),placeKey:'pin'};
    const cues=/\b(?:pick\s?up|collection|collect|meet)\b|(?:الاستلام|استلام|موقعي|الموقع)/gu;
    const cuesSeen=[...norm.matchAll(cues)];
    const phase=cuesSeen.length?norm.slice(cuesSeen[cuesSeen.length-1].index):norm;
    const matches=mentionsFrom(tokens(phase),areas);
    if (!matches.length) return {place:null,lat:null,lon:null,placeKey:null};
    const candidate=matches[0].entry.location;
    return {place:candidate.en,lat:candidate.lat,lon:candidate.lon,placeKey:candidate.id};
  }
  function suggestPrice(key,qty,unit) {
    const item=catalog.find(x=>x.key===key);
    if (!item) return null;
    const base=item.rates[unit||item.unit];
    if (base == null) return null;
    return Math.max(1,Math.round(base*(qty!=null && Number(qty)>=20 ? 0.90 : 1)));
  }
  function unknownFragments(text, hasKnown) {
    if (!hasKnown) return text.trim();
    const fragments=text.split(/[,،;؛!?؟\n]|\.(?!\d)|\band\s+(?=I\b|we\b|fresh\b|homemade\b|some\b|\d|[a-z])|\s+(?=و(?:عندي|عندنا|معي|نوفر|ابيع|أبيع|اقدم|أقدم))/iu);
    return fragments.map(t=>t.trim()).filter(fragment=>{
      if (!fragment) return false;
      const words=tokens(fragment);
      if (mentionsFrom(words,products).length) return false;
      const ignored=new Set(arr('i have we of and plus each a the in near at ready price prices per priced costs for is hundred uae emirati call phone collection pickup pick up الاستلام الموقع سعر السعر بسعر ب من في عند بالقرب قرب بجوار لدي عندي عندنا معي الحبه للعلبه للقطعه للحبه للكوب للكيس درهم اماراتي و'));
      if (['pickup','pick','collection','الاستلام','الموقع','call','phone'].includes(words[0])) return false;
      const locationWords=new Set();
      for (const m of mentionsFrom(words,areas)) for(let i=m.start;i<m.end;i++) locationWords.add(i);
      const left=words.filter((w,i)=>!locationWords.has(i) && !ignored.has(w) && !currencies.has(w) && !priceWords.has(w) && !knownAr(w) && !Object.hasOwn(simpleEn,w) && !numericToken(w) && !units.has(w) && !dual.has(w));
      return left.length>0;
    }).join(' · ');
  }

  function parse(input) {
    const sourceText=String(input == null ? '' : input).trim();
    const {shop,offer}=splitStall(sourceText);
    const inventoryText=normalize(offer).replace(coordinates,' ').replace(/\+[\d\s()-]{7,}/g,' ');
    const words=tokens(inventoryText);
    const mentions=mentionsFrom(words,products);
    for (const m of mentions) m.fields={qty:null,price:null,unit:m.entry.item.unit};
    const candidates=[];
    for (const span of numbersIn(words)) {
      if (!mentions.length) break;
      const kind=isPrice(words,span)?'price':'quantity';
      // Stop time, phone, and address numbers leaking into inventory and prices.
      const after=words.slice(span.end,span.end+2);
      if (after.some(w=>['pm','am','minutes','mins','km','دقيقه','دقائق','كيلومتر'].includes(w)) || span.value>9999) continue;
      const lead=words.slice(0,span.start).join(' ');
      if (/(?:\bpick\s?up\b|\bcall\b|\bphone\b|\bwhatsapp\b|الاستلام|الهاتف|الواتساب|رقمي)[^.;!?]*$/u.test(lead)) continue;
      const match=closest(words,span,mentions,kind);
      if (match) candidates.push({...match,span,kind});
    }
    candidates.sort((a,b)=>a.score-b.score);
    for (const {mention:m,span,kind} of candidates) {
      if (kind==='price' && m.fields.price==null) {
        m.fields.price=span.value; m.priceUnit=pricingUnit(words,span);
      }
      else if (kind==='quantity' && m.fields.qty==null) { m.fields.qty=span.value; m.fields.unit=unitFor(words,span,m); }
    }
    for (const m of mentions) if (m.priceUnit && m.fields.qty==null) m.fields.unit=m.priceUnit;
    const items=mentions.map(({entry,fields})=>({
      key:entry.item.key,en:entry.item.en,ar:entry.item.ar,unit:fields.unit,qty:fields.qty,price:fields.price,
      suggested:suggestPrice(entry.item.key,fields.qty,fields.unit)
    }));
    const unmatchedText=unknownFragments(offer,items.length>0);
    const location=pickup(offer);
    return {items,...location,shop,sourceText,unmatchedText,needsReview:!items.length||!location.place||!!unmatchedText||items.some(i=>i.qty==null||i.price==null)};
  }
  // A seller's explicit name must never be replaced with the demo identity.
  function splitStall(text) {
    const match=String(text).match(/(?:^|[،,\n.؛;!?]\s*|\s+)(?:my (?:stall|shop) is(?: called)?|(?:stall|shop)(?: name)?\s*[:=]|اسم (?:متجري|المتجر|المحل|محلي|البسطة|بسطتي)\s*[:=]?)\s*([^,،؛;.!?\n]{1,80})(?=[,،؛;.!?\n]|$)/iu);
    return {shop:match?.[1].trim()||'',offer:match?text.replace(match[0],' ').trim():text};
  }
  function fromAnalysis(transcript,draft){
    const {shop,offer}=splitStall(transcript);
    const spoken=pickup(offer);
    const named=draft.place?pickup(draft.place):null;
    const pin=spoken.placeKey==='pin'?spoken:(named||spoken);
    return {
      shop:draft.shop||shop,
      place:draft.place||pin.place||'',
      lat:pin.lat,lon:pin.lon,placeKey:pin.placeKey,
      items:draft.items.map(item=>{
        const match=catalog.find(entry=>entry.en.toLowerCase()===item.en.toLowerCase()||entry.ar===item.ar);
        return {...item,key:match?.key};
      })
    };
  }
  const api={parse,pickup,fromAnalysis,sampleAr,sampleEn,catalog,places,pricingRule,suggestPrice};
  root.QafilahCatalog=api;
  if (typeof module==='object'&&module.exports) module.exports=api;
})(typeof globalThis!=='undefined'?globalThis:window);
