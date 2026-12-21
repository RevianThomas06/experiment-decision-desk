'use strict';
(function(root){
const HEAD=['user_id','variant','converted','guardrail','segment','assigned_date'];
function parse(csv){
 const rows=[];let row=[],field='',quoted=false,closed=false,record=1;
 for(let i=0;i<csv.length;i++){
  const c=csv[i];
  if(quoted){if(c==='"'&&csv[i+1]==='"'){field+='"';i++;}else if(c==='"'){quoted=false;closed=true;}else field+=c;}
  else if(c===','||c==='\n'||c==='\r'){
   row.push(field);field='';closed=false;
   if(c!==','){if(c==='\r'&&csv[i+1]==='\n')i++;if(row.some(x=>x.trim()))rows.push({row,record});row=[];record++;}
  }else if(closed){throw Error('Unexpected text after a closing quote in CSV record '+record+'.');}
  else if(c==='"'){if(field!=='')throw Error('Unexpected quote in CSV record '+record+'.');quoted=true;}
  else field+=c;
 }
 if(quoted)throw Error('CSV ends inside a quoted field.');
 if(field||row.length){row.push(field);if(row.some(x=>x.trim()))rows.push({row,record});}
 return rows;
}
function ingest(text){
 if(typeof text!=='string'||!text.trim())throw Error('Choose a non-empty CSV.');
 if(text.length>8000000)throw Error('CSV is larger than the 8 MB demo limit.');
 const [header,...tail]=parse(text.replace(/^\uFEFF/,''));
 if(!header)throw Error('CSV header is missing.');
 const names=header.row.map(x=>x.trim().toLowerCase());
 if(new Set(names).size!==names.length)throw Error('CSV column names must be unique.');
 for(const k of HEAD.slice(0,4))if(!names.includes(k))throw Error('Missing required column: '+k);
 const bad=[],valid=[],seen=new Set();
 for(const {row,record} of tail){
  const val=k=>(row[names.indexOf(k)]??'').trim();
  const id=val('user_id'),variant=val('variant').toUpperCase(),c=val('converted'),g=val('guardrail'),date=val('assigned_date');
  let reason='';
  if(row.length!==names.length)reason='Wrong number of fields';
  else if(!id)reason='Missing user ID';
  else if(!['A','B'].includes(variant))reason='Variant must be A or B';
  else if(!['0','1'].includes(c)||!['0','1'].includes(g))reason='Outcomes must be 0 or 1';
  else if(date&&!validDate(date))reason='Invalid assignment date';
  else if(seen.has(id))reason='Duplicate user ID';
  if(reason){bad.push({record,reason});continue;}
  seen.add(id);valid.push({id,variant,c:+c,g:+g,segment:val('segment')||'Unspecified',date});
 }
 return {valid,bad,total:tail.length};
}
function validDate(s){if(!/^\d{4}-\d{2}-\d{2}$/.test(s))return false;const d=new Date(s+'T00:00:00Z');return Number.isFinite(+d)&&d.toISOString().slice(0,10)===s;}
const z=1.9599639845;
function wilson(x,n){if(!n)return [0,1];const p=x/n,d=1+z*z/n,m=(p+z*z/(2*n))/d,r=z*Math.sqrt(p*(1-p)/n+z*z/(4*n*n))/d;return [Math.max(0,m-r),Math.min(1,m+r)];}
function diff(xa,na,xb,nb){if(!na||!nb)return null;const a=xa/na,b=xb/nb,[al,au]=wilson(xa,na),[bl,bu]=wilson(xb,nb);return {value:b-a,lo:Math.max(-1,b-a-Math.hypot(b-bl,au-a)),hi:Math.min(1,b-a+Math.hypot(bu-b,a-al))};}
function normal(x){const a=Math.abs(x),t=1/(1+.2316419*a),tail=.3989422804014327*Math.exp(-a*a/2)*t*(.31938153+t*(-.356563782+t*(1.781477937+t*(-1.821255978+t*1.330274429))));return x>=0?1-tail:tail;}
function summarize(rows){
 const a={n:0,c:0,g:0},b={n:0,c:0,g:0};for(const r of rows){const v=r.variant==='A'?a:b;v.n++;v.c+=r.c;v.g+=r.g;}return {a,b};
}
function settings(p){
 const v={expectedB:Number(p.expectedB??.5),minN:Number(p.minN??500),mde:Number(p.mde??.01),maxHarm:Number(p.maxHarm??.015)};
 if(!Number.isFinite(v.expectedB)||v.expectedB<=0||v.expectedB>=1||!Number.isInteger(v.minN)||v.minN<1||!Number.isFinite(v.mde)||v.mde<0||v.mde>1||!Number.isFinite(v.maxHarm)||v.maxHarm<0||v.maxHarm>1)throw Error('Choose valid decision thresholds.');
 return v;
}
function run(data,policy={}){
 const p=settings(policy),{a,b}=summarize(data.valid),n=a.n+b.n,ea=n*(1-p.expectedB),eb=n*p.expectedB;
 const chi=ea>=5&&eb>=5?(a.n-ea)**2/ea+(b.n-eb)**2/eb:null;
 const srm=chi==null?null:Math.max(0,Math.min(1,2*(1-normal(Math.sqrt(chi)))));
 const lift=diff(a.c,a.n,b.c,b.n),harm=diff(a.g,a.n,b.g,b.n);
 let decision='Keep testing',reason='The interval does not yet support a clear decision.';
 if(data.bad.length){decision='Investigate';reason='Validate or remove rejected source records before approving an experiment decision.';}
 else if(srm!==null&&srm<.01){decision='Investigate';reason='Allocation differs from plan (sample ratio mismatch). Check assignment and event logging first.';}
 else if(a.n<p.minN||b.n<p.minN||!lift||!harm||srm===null){reason='There are not enough assigned users or expected counts for the planned checks.';}
 else if(harm.lo>p.maxHarm){decision='Do not ship';reason='The increase in the guardrail event rate exceeds the acceptable harm threshold.';}
 else if(lift.hi<p.mde){decision='Do not ship';reason='Even the upper confidence bound falls below the minimum worthwhile conversion lift.';}
 else if(lift.lo>=p.mde&&harm.hi<=p.maxHarm){decision='Ship candidate';reason='The conversion lift clears the practical threshold and the guardrail stays within bounds.';}
 else if(harm.hi>p.maxHarm){reason='The guardrail interval still allows more harm than your limit.';}
 const segments=new Map();for(const r of data.valid){if(!segments.has(r.segment))segments.set(r.segment,[]);segments.get(r.segment).push(r);}
 const bySegment=[...segments].sort(([a],[b])=>a.localeCompare(b)).map(([name,rows])=>({name,...summarize(rows)}));
 return {a,b,n,srm,lift,harm,decision,reason,p,bySegment,bad:data.bad};
}
function demo(which){
 const config={win:[2200,2200,.20,.25,.020,.020,false],harm:[2200,2200,.20,.25,.010,.065,false],mismatch:[2600,1400,.20,.25,.020,.020,false],early:[140,140,.20,.24,.02,.02,false],quality:[1800,1800,.20,.24,.02,.02,true]}[which];
 if(!config)throw Error('Unknown demo.');
 const [na,nb,ca,cb,ga,gb,q]=config;let output=[HEAD.join(',')];
 for(const [variant,n,c,g] of [['A',na,ca,ga],['B',nb,cb,gb]]){
  let prng=variant==='A'?2567:837;
  const next=()=>{prng=(Math.imul(1664525,prng)+1013904223)>>>0;return prng/4294967296;};
  for(let i=0;i<n;i++)output.push([variant+i,variant,+(next()<c),+(next()<g),i%3===0?'Desktop':'Mobile','2026-12-'+String(1+i%12).padStart(2,'0')].join(','));
 }
 if(q)output.push('A0,A,1,0,Desktop,2026-12-01','BAD,C,1,0,Mobile,2026-12-01');
 return output.join('\n');
}
function margins(d){
 if(!d.lift||!d.harm||d.decision==="Investigate")return null;
 return {lift:d.lift.lo-d.p.mde,harm:d.p.maxHarm-d.harm.hi};
}
const api={margins,ingest,run,demo,parse,wilson,diff};
if(typeof module==='object'&&module.exports)module.exports=api;else root.Desk=api;
})(globalThis);
