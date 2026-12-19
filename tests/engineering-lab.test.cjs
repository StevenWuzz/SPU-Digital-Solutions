// Pure-function regression suite. The browser IIFE is evaluated in an isolated VM;
// only its initialization call is replaced for testing. No test hooks ship publicly.
const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
const file=path.join(__dirname,'../public/js/engineering-lab.js'),source=fs.readFileSync(file,'utf8');
const marker='initialize();\n})();';
assert(source.endsWith(marker+'\n')||source.endsWith(marker),'Lab startup marker changed');
const code=source.replace(marker,'globalThis.api={parseCSV,validate,csvCell,restoreSnapshot,reconcile,reconciliationSales,reconciliationBank,synthetic,inventory,reorderEligible,reorderQty,projected,forecastDates,forecastSeries,forecastPredict,forecastBacktestRows,forecastBacktest,aiPredict,aiEvaluation,anomalyModel,anomalyScore,lexical,validTimestamp,grouped};\n})();');
const context=vm.createContext({document:{getElementById:()=>({dataset:{}}),documentElement:{lang:'en'}},console});
vm.runInContext(code,context,{timeout:3000});
const a=context.api,plain=v=>JSON.parse(JSON.stringify(v));
const header='order_id,date,branch,product,quantity,unit_price,status\n';
const row=(id='S-1',date='2026-01-02',branch='Surabaya',product='Sensor kit',quantity='2',price='50000',status='completed')=>[id,date,branch,product,quantity,price,status];
test('original sample validation exactly 72 accepted and 4 rejected',()=>{const r=a.validate(a.synthetic);assert.equal(r.accepted.length,72);assert.equal(r.exceptions.length,4);assert.equal(r.accepted.filter(x=>x.status==='completed').reduce((sum,x)=>sum+x.amount,0),155025000);});
test('quoted CSV fields, BOM, CRLF and escaped quotes are parsed correctly',()=>{const csv='\uFEFF'+header.replace('\n','\r\n')+'A,2026-01-02,Surabaya,"A, ""B""",2,50000,completed\r\n';assert.deepEqual(plain(a.parseCSV(csv)),[row('A','2026-01-02','Surabaya','A, "B"')]);});
test('CSV rejects malformed quote/header/extra columns/too many rows',()=>{for(const x of ['bad\n',header+'A,"broken',header+'A,"x"z,Surabaya,Kit,1,1,completed',header+'A,B,C,D,E,F,G,H',header+Array(5001).fill('A,2026-01-02,B,P,1,1,completed').join('\n')])assert.throws(()=>a.parseCSV(x));});
test('strict dates, integer ranges, reserved filters and hidden Unicode',()=>{const r=a.validate([row('valid','2024-02-29'),row('bad','2026-02-29'),row('bad2','2026-02-30'),row('bad3','2026-01-02','*'),row('bad4','2026-01-02','X','Te\u202Est'),row('bad5','2026-01-02','X','P','1e2'),row('bad6','2026-01-02','X','P','1','100000001'),row('bad7','2026-01-02','X','P','10001'),row('valid','2026-01-02')]);assert.equal(r.accepted.length,1);assert.equal(r.exceptions.length,8);});
test('invalid first duplicate does not reserve the ID; NFC normalization prevents equivalent IDs',()=>{const r=a.validate([row('e\u0301','2026-02-30'),row('é'),row('e\u0301')]);assert.equal(r.accepted.length,1);assert.match(r.exceptions[1].reason,/Duplicate/);});
test('exception previews are bounded and hidden characters replaced',()=>{const r=a.validate([row('a'.repeat(100000),'x\u202E','b'.repeat(100000))]);const x=r.exceptions[0];assert(x.order_id.length<=160);assert(x.branch.length<=160);assert(!x.date.includes('\u202E'));});
test('large valid amounts remain safely representable at maximum row count',()=>{const r=a.validate(Array.from({length:5000},(_,i)=>row('S'+i,'2026-01-02','Branch','Product','10000','100000000')));assert.equal(r.accepted.length,5000);assert(Number.isSafeInteger(r.accepted.reduce((s,v)=>s+v.amount,0)));});
test('CSV formula mitigation handles Unicode variants, whitespace, tabs, line feeds, quotes and separators',()=>{for(const v of ['=1+1',' +1','-1','@x','\tX','\rX','\nX','\u200b=1','＝1','＋1','－1','＠x',"'=1",'’=1'])assert.match(a.csvCell(v),/^"TEXT: /,JSON.stringify(v));assert.equal(a.csvCell('A,"B"'),'"A,""B"""');assert.equal(a.csvCell(-30),'-30');});
test('reconciliation never matches a duplicate or missing side; exact amounts and mismatch correct',()=>{const rows=plain(a.reconcile(a.reconciliationSales,a.reconciliationBank));const by=Object.fromEntries(rows.map(x=>[x.ref,x]));assert.equal(rows.length,7);assert.equal(by['TX-701'].difference,30000);assert.equal(by['TX-701'].result,'Amount mismatch');assert.equal(by['TX-702'].result,'Matched');assert.equal(by['TX-704'].result,'Sales only');assert.equal(by['TX-705'].result,'Duplicate reference');assert.equal(by['TX-705'].difference,null);assert.equal(by['TX-706'].result,'Duplicate reference');assert.equal(by['TX-799'].result,'Bank only');assert.equal(rows.filter(x=>x.result==='Matched').reduce((s,v)=>s+v.sale,0),3100000);});
test('replenishment considers incoming and blocks mismatched counts',()=>{const p=a.inventory[0];assert.equal(p.stock,4);assert.equal(p.incoming,5);assert.equal(a.projected(p),9);assert.equal(a.reorderQty(p),11);assert.equal(a.reorderEligible(p),true);assert.equal(a.reorderEligible({...p,counted:2}),false);assert.equal(a.reorderEligible({...p,incoming:7}),false);});
test('forecast is calendar-daily, uses only earlier observations, and weekly baseline reproduces example',()=>{assert.equal(a.forecastDates.length,84);assert.equal(a.forecastSeries.length,84);assert(a.forecastSeries.includes(0));for(let i=1;i<84;i++)assert.equal(Date.parse(a.forecastDates[i])-Date.parse(a.forecastDates[i-1]),86400000);const r=a.forecastBacktest(a.forecastSeries),weekly=r.find(x=>x.method==='Same weekday last week');assert.equal(weekly.next,27);assert.equal(weekly.mae.toFixed(2),'0.79');assert.equal(r[0].mae.toFixed(2),'8.71');for(const m of r){const backtest=a.forecastBacktestRows(a.forecastSeries,m.method);for(const x of backtest)assert.equal(x.predicted,a.forecastPredict(a.forecastSeries.slice(0,x.index),m.method));assert(Number.isFinite(m.rmse));}});
test('classification abstains on empty input; score is not used as a probability',()=>{assert.equal(a.aiPredict('',0).label,'Abstain');const r=a.aiPredict('Mohon pembayaran faktur vendor',.1);assert.equal(r.label,'Finance');assert(r.scores.every(([,v])=>v>=0&&v<=1.00000001));assert.equal(a.aiEvaluation(.1).rows.length,16);});
test('anomaly scale remains finite for constant data and lexical search returns only matching words',()=>{const m=a.anomalyModel([100,100,100]);assert.equal(m.scale,1);assert.equal(a.anomalyScore(100,m),0);assert.equal(a.anomalyScore(103,m),3);assert.equal(a.lexical('supplier invoice')[0].title,'Finance');assert.equal(a.lexical('zzzzzz').length,0);});
test('timestamps must be actual canonical ISO UTC values',()=>{assert(a.validTimestamp('2026-01-02T12:00:00.000Z'));for(const x of ['2026-02-30T12:00:00.000Z','2026-01-02','2026-01-02T12:00:00+00:00','bad'])assert(!a.validTimestamp(x));});
function state(){return {version:2,revision:1,sales:plain(a.validate(a.synthetic)),source:'Sample sales records',state:{requests:[],events:[],history:[],next:1}};}
test('restore reconstructs totals rather than trusting stored amounts and ignores extra properties',()=>{const x=state();x.sales.accepted[0].amount=1;x.sales.accepted[0].extra='ignored';const clean=a.restoreSnapshot(x);assert.equal(clean.sales.accepted[0].amount,clean.sales.accepted[0].quantity*clean.sales.accepted[0].unit_price);assert.equal(clean.sales.accepted[0].extra,undefined);});
test('restore rejects malformed sales, impossible workflow decisions, duplicated events and invalid revision',()=>{const request={id:'PR-1',position:0,branch:a.inventory[0].branch,product:a.inventory[0].product,quantity:11,status:'Approved',requester:'Operator',decision:'Approver'},event={event_id:'EV-2',device_id:'DEMO-GATE-01',badge:'EMP-11',kind:'entry',occurred:'2026-01-01T00:00:00.000Z'};let x=state();x.state={requests:[request],events:[event],history:[],next:3};assert.equal(a.restoreSnapshot(x).state.requests[0].quantity,11);for(const mutate of [y=>y.sales.accepted[0].branch='*',y=>y.state.requests[0].quantity=99,y=>y.state.requests[0].decision='Operator',y=>y.state.events.push({...event}),y=>y.state.next=1,y=>y.revision=-1,y=>y.state.requests[0].branch='Other']){const z=structuredClone(x);mutate(z);assert.throws(()=>a.restoreSnapshot(z));}});
test('v1 migration preserves valid sales and starts revised simulations fresh',()=>{const x=state();x.version=1;delete x.revision;x.state.requests=[{id:'old'}];const r=a.restoreSnapshot(x);assert.equal(r.sales.accepted.length,72);assert.equal(r.state.requests.length,0);assert.equal(r.legacy,true);});
test('grouping uses Map so prototype-looking names are ordinary labels',()=>{const result=a.grouped([{branch:'__proto__',amount:1},{branch:'constructor',amount:2}],'branch',r=>r.amount);assert.equal(result.length,2);assert.equal(result[0][0],'constructor');});

test('public worked examples stay consistent with the lab sample datasets in both languages',()=>{
 const recon=a.reconcile(a.reconciliationSales,a.reconciliationBank);
 const categories=['Matched','Amount mismatch','Duplicate reference'].map(x=>recon.filter(row=>row.result===x).length);
 assert.deepEqual(categories,[2,1,2]);
 assert.equal(recon.filter(row=>['Sales only','Bank only'].includes(row.result)).length,2);
 const item=a.inventory.find(row=>row.branch==='Surabaya'&&row.product==='Control panel');
 assert.equal(item.stock,26);assert.equal(item.counted,24);
 const week=plain(a.forecastSeries.slice(-7));
 const backtest=a.forecastBacktest(a.forecastSeries);
 assert.equal(backtest[0].n,34);
 const extract=(s,i)=>s.match(new RegExp('<figure class="case-visual case-visual-'+i+'">[\\s\\S]*?</figure>'))[0];
 for(const file of ['index.html','id/index.html']){
  const s=fs.readFileSync(path.join(__dirname,'../public',file),'utf8');
  assert(extract(s,0).includes('>2 / 7<'));
  assert.match(extract(s,1),/>26 units?</);assert.match(extract(s,1),/>24 units?</);
  assert.match(extract(s,4),/>4 \/ 4</);
  assert.match(extract(s,5),/>72</);assert.match(extract(s,5),/>4</);
  const values=[...extract(s,7).matchAll(/case-day day-v\d+[^"]*"><strong>(\d+)<\/strong>/g)].map(m=>Number(m[1]));
  assert.deepEqual(values,week);
  assert.match(extract(s,7),/34 (past predictions|perkiraan historis)/);
  assert.match(extract(s,6),/is-suggested.*?<strong>(Finance|Keuangan)<\/strong>/);
 }
});
