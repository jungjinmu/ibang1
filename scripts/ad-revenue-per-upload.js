'use strict';
const {readFileSync}=require('node:fs');
const {csv}=require('../parse');

const units=new Map([
 ['ibang | stats card 1','card1'],['4196230332','card1'],
 ['ibang | stats card 2','card2'],['5545659387','card2'],
 ['ibang | stats bottom banner','bottom'],['5552884899','bottom']
]);

function records(text, columns) {
 const rows=csv(text.replace(/^\uFEFF/,''));
 const key=value=>String(value??'').trim().toLowerCase();
 for(const [i,row] of rows.entries()){
  const names=row.map(key);
  const positions=columns.map(choices=>names.findIndex(name=>choices.includes(name)));
  if(positions.every(position=>position>=0))return rows.slice(i+1).map(line=>positions.map(position=>String(line[position]??'').trim()));
 }
 throw Error('Expected CSV columns: '+columns.map(names=>names[0]).join(', '));
}

function dateKey(value) {
 const iso=/^(\d{4})[-/.]\s*(\d{1,2})[-/.]\s*(\d{1,2})\.?$/.exec(value);
 const us=/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(value);
 const parts=iso?.slice(1)||(us&&[us[3],us[1],us[2]]);
 if(!parts)return '';
 const ymd=parts.map((part,i)=>i?part.padStart(2,'0'):part).join('-');
 const time=Date.parse(ymd+'T00:00:00Z');
 return Number.isFinite(time)&&new Date(time).toISOString().slice(0,10)===ymd?ymd:'';
}

function count(value) {
 const digits=value.replaceAll(',','');
 if(!/^\d+$/.test(digits)||!Number.isSafeInteger(Number(digits)))throw Error('Expected a nonnegative count in the report.');
 return Number(digits);
}

function usdMicros(value) {
 const digits=value.replace(/^\$\s*|\s*USD$/gi,'').replaceAll(',','').trim();
 if(!/^\d+(?:\.\d{1,6})?$/.test(digits))throw Error('Export earnings in USD using a decimal point.');
 return Math.round(Number(digits)*1_000_000);
}

function revenuePerUpload({ads,starts,from,to}) {
 if(dateKey(from)!==from||dateKey(to)!==to||!from||from>to)throw Error('Use a valid inclusive YYYY-MM-DD date range.');
 const inRange=day=>day&&day>=from&&day<=to;
 const days=new Map(),placements={card1:{impressions:0,micros:0},card2:{impressions:0,micros:0},bottom:{impressions:0,micros:0}};
 const dateColumns=['date','day','날짜','일'];
 for(const [rawDay,num] of records(starts,[dateColumns,['uploads']])){
  const day=dateKey(rawDay);
  if(!inRange(day))continue;
  if(days.has(day))throw Error('Upload CSV has a duplicate date.');
  days.set(day,count(num));
 }
 for(const [rawDay,name,rawImpressions,rawEarnings] of records(ads,[dateColumns,
  ['ad unit','광고 단위'],['impressions','노출수','노출 수'],['estimated earnings','estimated earnings (usd)','예상 수입','예상 수익','예상 수입 (usd)','예상 수익 (usd)']])){
  const day=dateKey(rawDay);
  const placement=placements[units.get(name.toLowerCase())];
  if(!inRange(day)||!placement)continue;
  placement.impressions+=count(rawImpressions);
  placement.micros+=usdMicros(rawEarnings);
 }
 const uploads=[...days.values()].reduce((sum,value)=>sum+value,0);
 const total=Object.values(placements).reduce((sum,placement)=>sum+placement.micros,0);
 const dollars=micros=>micros/1_000_000;
 const rate=micros=>uploads?Number(dollars(micros/uploads).toFixed(8)):null;
 return {from,to,reportingTimeZone:'America/Los_Angeles',uploads,
  estimatedEarningsUsd:dollars(total),estimatedEarningsPerUploadUsd:rate(total),
  estimatedEarningsPer1000UploadsUsd:rate(total*1000),
  placements:Object.fromEntries(Object.entries(placements).map(([id,p])=>[id,{impressions:p.impressions,
   estimatedEarningsUsd:dollars(p.micros),estimatedEarningsPerUploadUsd:rate(p.micros)}]))};
}

if(require.main===module){
 const [adsPath,startsPath,from,to]=process.argv.slice(2);
 try{
  if(!to)throw Error('Usage: node scripts/ad-revenue-per-upload.js adsense.csv uploads.csv FROM TO');
  const report=revenuePerUpload({ads:readFileSync(adsPath,'utf8'),starts:readFileSync(startsPath,'utf8'),from,to});
  console.log(JSON.stringify(report,null,2));
 }catch(error){console.error(error.message);process.exitCode=1;}
}
module.exports={revenuePerUpload};
