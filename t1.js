const DEF={dayStart:"09:00",dayEnd:"18:00",lunchStart:"13:00",lunchEnd:"14:00",grace:10,minShift:60,exportTitle:"Цех 1",eveningFrom:"18:00"};
let st={settings:Object.assign({},DEF),absences:[],records:[]};
function toMin(hm){const p=hm.split(':');return +p[0]*60+ +p[1];}
function computeDay(empId,date){
 const s=st.settings;
 const abs=st.absences.find(a=>a.emp===empId&&a.date===date);
 if(abs)return{absent:abs.type,hours:0,day:0,eve:0,late:0,over:0,rec:null};
 const r=st.records.find(x=>x.emp===empId&&x.date===date);
 if(!r)return{absent:null,hours:0,day:0,eve:0,late:0,over:0,rec:null,no:true};
 const ds=toMin(s.dayStart),de=toMin(s.dayEnd),ls=toMin(s.lunchStart),le=toMin(s.lunchEnd);
 const ev=toMin(s.eveningFrom||'18:00');
 const inR=toMin(r.in);let out=r.out?toMin(r.out):null;
 if(out!==null&&out<=inR)out+=1440;
 const effIn=Math.max(inR,ds);
 let hours=0,day=0,eve=0;
 if(out!==null){
  const ov=ev>effIn?ev:effIn;
  const lunch=Math.max(0,Math.min(out,le)-Math.max(effIn,ls));
  const lunchE=Math.max(0,Math.min(out,le)-Math.max(ov,ls));
  const totM=Math.max(0,out-effIn-lunch);
  const evM=Math.min(Math.max(0,out-ov-lunchE),totM);
  hours=totM/60;eve=evM/60;day=(totM-evM)/60;
 }
 const late=inR>ds+s.grace?inR-ds-s.grace:0;
 const over=out!==null?Math.max(0,out-de):0;
 const rd=v=>Math.round(v*10000)/10000;
 return{absent:null,hours:rd(hours),day:rd(day),eve:rd(eve),late,over,rec:r};
}
function payFor(e,tot){
 if(!e.rate)return null;
 if(e.rt==='hour'){const re=(+e.rateEve>0)?+e.rateEve:+e.rate;return tot.day*(+e.rate)+tot.eve*re;}
 return tot.s*(+e.rate);
}
function money(v){return (Math.round(v*100)/100).toFixed(2).replace('.',',')+' ₽';}
function rateBadge(e){
 if(e.rt==='hour'&&e.rate)return ' <span class="tag tg-ok">'+e.rate+' ₽/ч'+(e.rateEve?' · веч. '+e.rateEve+' ₽/ч':'')+'</span>';
 if(e.rt==='shift'&&e.rate)return ' <span class="tag tg-ok">'+e.rate+' ₽/смена</span>';
 return '';
}

let pass=0,fail=0;
function t(n,a,b){const ok=JSON.stringify(a)===JSON.stringify(b);if(ok)pass++;else{fail++;console.log('FAIL '+n+' got='+JSON.stringify(a)+' want='+JSON.stringify(b));}}
st.records.push({emp:1,date:'2026-12-03',in:'09:00',out:'20:00'});
let c=computeDay(1,'2026-12-03');
t('total',c.hours,10);t('eve',c.eve,2);t('day',c.day,8);
st.records[0].out='17:59';c=computeDay(1,'2026-12-03');t('eve 17:59',c.eve,0);t('total 17:59',c.hours,7.9833);
st.records[0].out='18:00';c=computeDay(1,'2026-12-03');t('eve 18:00',c.eve,0);
st.settings.lunchStart='17:30';st.settings.lunchEnd='18:30';
st.records[0].in='09:00';st.records[0].out='20:00';
c=computeDay(1,'2026-12-03');t('lunch cross: total',c.hours,10);t('lunch cross: eve',c.eve,1.5);t('lunch cross: day',c.day,8.5);
st.settings.lunchStart='13:00';st.settings.lunchEnd='14:00';
// отпуск
st.absences.push({emp:1,date:'2026-12-03',type:'отпуск'});
c=computeDay(1,'2026-12-03');t('vacation hours',c.hours,0);t('vacation pay-base',payFor({rt:'hour',rate:100,rateEve:0},{day:0,eve:0,s:0}),0);
st.absences.pop();
// оплата
t('pay hour',payFor({rt:'hour',rate:150,rateEve:200},{day:8,eve:2,s:1}),1600);
t('pay hour no-eve(0)',payFor({rt:'hour',rate:100,rateEve:0},{day:8,eve:2,s:1}),1000);
t('pay shift',payFor({rt:'shift',rate:1200},{day:8,eve:0,s:3}),3600);
t('pay none',payFor({rt:'',rate:0},{day:8,eve:0,s:3}),null);
t('money',money(1234.5),'1234,50 ₽');
t('badge hour',rateBadge({rt:'hour',rate:150,rateEve:200}),' <span class="tag tg-ok">150 ₽/ч · веч. 200 ₽/ч</span>');
t('badge shift',rateBadge({rt:'shift',rate:1200}),' <span class="tag tg-ok">1200 ₽/смена</span>');
t('badge none',rateBadge({rt:'',rate:0}),'');
console.log('PASS',pass,'FAIL',fail);
