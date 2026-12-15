'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const candidates = [
  process.env.QAFILAH_CATALOG,
  '../public/pilot/catalog.js'
].filter(Boolean).map(name => path.resolve(__dirname, name));
const file = candidates.find(name => fs.existsSync(name));
if (!file) throw new Error('Set QAFILAH_CATALOG to the path of catalog.js.');
const source = fs.readFileSync(file, 'utf8');
const context = vm.createContext({});
vm.runInContext(source, context, {filename:file});
const q = context.QafilahCatalog;
const fields = note => JSON.parse(JSON.stringify(q.parse(note).items))
  .map(({key,unit,qty,price,suggested}) => [key,unit,qty,price,suggested]);

test('transcribes the same listing fields from the Arabic and English sample transcripts', () => {
  for (const note of [q.sampleAr,q.sampleEn]) {
    assert.deepEqual(fields(note),[['khalas','box',15,25,25],['regag','piece',8,5,5]]);
    const {place,lat,lon,unmatchedText,needsReview} = q.parse(note);
    assert.equal(place,'Mezaira’a'); assert.equal(lat,23.1445); assert.equal(lon,53.77694);
    assert.equal(unmatchedText,''); assert.equal(needsReview,false);
  }
});

test('reads Arabic, Western and Persian digits and preserves decimals', () => {
  assert.deepEqual(fields('١٢ قطعة حصير خوص بسعر ٣٥٫٥٠ درهم'),[['mat','piece',12,35.5,48]]);
  assert.deepEqual(fields('۲۰ أكواب قهوة، سعر الكوب ۶ دراهم'),[['coffee','cup',20,6,5]]);
  assert.deepEqual(fields('15 boxes of dates at AED 20.50'),[['dates','box',15,20.5,20]]);
});

test('handles dual forms, Gulf number words, and an attached Arabic price preposition', () => {
  assert.deepEqual(fields('عندي علبتين تمر دباس بعشرين درهم، وثلاثة أكواب قهوة عربية بستة دراهم.'), [
    ['dabbas','box',2,20,22],['coffee','cup',3,6,6]
  ]);
  assert.deepEqual(fields('عندي خمستعش علبة تمر خنيزي بخمسة وعشرين درهم'),[['khenaizi','box',15,25,24]]);
});

test('reads long spoken quantities, unit changes, and decimal prices without splitting one hundred and five', () => {
  const note='Twenty-one kg of Barhi dates for AED 27.50 per kg and one hundred and five woven baskets at thirty-five dirhams each.';
  assert.deepEqual(fields(note),[['barhi','kg',21,27.5,23],['basket','piece',105,35,32]]);
  assert.equal(q.parse(note).unmatchedText,'');
});

test('keeps a seller price separate from its stock-adjusted price suggestion', () => {
  const item=fields('25 boxes of Fard dates at AED 30.')[0];
  assert.deepEqual(item,['fard','box',25,30,22]);
  assert.equal(q.suggestPrice('fard',19),24);
  assert.equal(q.suggestPrice('fard',20),22);
  assert.equal(q.suggestPrice('missing',20),null);
});

test('does not invent missing prices or quantities, including a second product', () => {
  const note='15 boxes of fresh Khalas dates and homemade regag ready near Mezaira’a';
  assert.deepEqual(fields(note),[['khalas','box',15,null,25],['regag','piece',null,null,5]]);
  assert.deepEqual(fields('Arabic coffee at AED 35 per pot.'),[['coffee','pot',null,35,35]]);
  assert.deepEqual(fields('رقاق بسعر د.إ ٥'),[['regag','piece',null,5,5]]);
  assert.deepEqual(fields('0 portions of luqaimat at AED 0.'),[['luqaimat','portion',0,0,12]]);
});

test('does not attach quantities or prices from an unrecognized offer to a known listing', () => {
  const a='I have 12 packets of fresh basbousa and 8 pieces of regag.';
  assert.deepEqual(fields(a),[['regag','piece',8,null,5]]);
  assert.match(q.parse(a).unmatchedText,/basbousa/);
  const b='Five boxes of Dabbas dates and six jars of saffron honey near Mezaira’a at AED 33.';
  assert.deepEqual(fields(b),[['dabbas','box',5,null,22]]);
  assert.match(q.parse(b).unmatchedText,/saffron honey/);
});

test('retains unfamiliar transcripts for manual bilingual entries', () => {
  const original='عندي عسل سدر منزلي جاهز في مزيرعة.';
  const {items,sourceText,unmatchedText,place,needsReview}=q.parse(original);
  assert.equal(items.length,0); assert.equal(sourceText,original); assert.equal(unmatchedText,original);
  assert.equal(place,'Mezaira’a'); assert.equal(needsReview,true);
  assert.equal(q.parse('').needsReview,true);
});

test('prioritizes the pickup landmark, preserves a supplied exact pin, and leaves unknown locations unset', () => {
  assert.equal(q.parse('Going to Tel Moreeb. Pickup in Mezaira’a Fort.').placeKey,'fort');
  assert.equal(q.parse('الاستلام في موقع مهرجان ليوا').placeKey,'festival');
  assert.equal(q.parse('الاستلام في مدينة زايد.').placeKey,'zayed');
  assert.equal(q.parse('Meet at Moreeb Dune').placeKey,'moreeb');
  const pin=q.parse('Khalas dates, pickup ٢٣٫١٤٥، ٥٣٫٧٧٧.');
  assert.equal(pin.lat,23.145); assert.equal(pin.lon,53.777); assert.equal(pin.items[0].qty,null);
  const unlocated=q.parse('Three portions of luqaimat. Pickup in a private garden.');
  assert.equal(unlocated.lat,null); assert.equal(unlocated.lon,null);
});

test('filters phone numbers, pickup times and transit distances from inventory', () => {
  assert.deepEqual(fields('I have regag. Call +971 50 111 2222 for pickup.'),[['regag','piece',null,null,5]]);
  assert.deepEqual(fields('Regag ready at 6 pm, 5 km from the site.'),[['regag','piece',null,null,5]]);
});

test('a stall name is not a second product or an invented pickup location',()=>{
 const a=q.parse('اسم المتجر: بيت التمر، عندي ١٢ علبة تمر خلاص بسعر ٢٥ درهم. الاستلام في مزيرعة.');
 assert.equal(a.shop,'بيت التمر');assert.equal(a.items.length,1);assert.equal(a.items[0].qty,12);
 const b=q.parse('Stall name: Liwa Dates. Selling 9 boxes of Khalas dates.');
 assert.equal(b.shop,'Liwa Dates');assert.equal(b.items.length,1);assert.equal(b.items[0].price,null);
 assert.equal(b.place,null);assert.equal(b.lat,null);
});
test('AI offers use the provided coordinates ahead of approximate landmarks and keep missing prices empty',()=>{
 const row={en:'Khalas dates',ar:'تمر خلاص',qty:3,price:null,unit:'box'};
 const a=q.fromAnalysis('Three boxes of Khalas dates at Mezaira’a. 23.13910, 53.78765',{place:'Mezaira’a',items:[row]});
 assert.equal(a.lat,23.1391);assert.equal(a.lon,53.78765);assert.equal(a.items[0].price,null);
 assert.equal(a.items[0].key,'khalas');assert.equal(a.shop,'');
 const b=q.fromAnalysis('Stall name: Liwa Dates. Three boxes. Pickup in Unknown Valley.',{place:'Unknown Valley',items:[row]});
 assert.equal(b.place,'Unknown Valley');assert.equal(b.lat,null);assert.equal(b.lon,null);
});
