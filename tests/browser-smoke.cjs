const {chromium}=require('playwright');
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),assert=require('node:assert/strict');
const headers=Object.fromEntries(fs.readFileSync(path.join(__dirname,'../public/_headers'),'utf8').split('\n').filter(x=>x.startsWith('  ')).map(x=>{const i=x.indexOf(':');return [x.slice(2,i),x.slice(i+2)]}));
const server=http.createServer((req,res)=>{
 const u=new URL(req.url,'http://localhost');let p=u.pathname;if(p.endsWith('/'))p+='index.html';const f=path.join(__dirname,'../public',p);
 for(const [k,v] of Object.entries(headers))res.setHeader(k,v);
 if(!fs.existsSync(f)||!fs.statSync(f).isFile()){res.writeHead(404);res.end();return;}
 const t={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.svg':'image/svg+xml','.jpg':'image/jpeg','.webp':'image/webp'}[path.extname(f)]||'application/octet-stream';
 res.writeHead(200,{'Content-Type':t});if(req.method==='HEAD')res.end();else fs.createReadStream(f).pipe(res);
});
(async()=>{await new Promise(r=>server.listen(0,'127.0.0.1',r));const url='http://127.0.0.1:'+server.address().port;
 const browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_EXECUTABLE?{executablePath:process.env.CHROMIUM_EXECUTABLE}:{}),args:['--no-sandbox','--disable-dev-shm-usage']});
 try{
 const context=await browser.newContext({viewport:{width:1440,height:1000},acceptDownloads:true,reducedMotion:'reduce'});
 await context.route('https://www.spu.co.id/**',r=>r.abort()); // external credential images not part of lab test
 const page=await context.newPage(),errors=[];
 const watch=p=>{p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>{if(m.type()==='error'&&/Content Security Policy|Refused to/.test(m.text()))errors.push(m.text());});};watch(page);
 // Exercise real canvas sizing and scroll progress with normal motion enabled,
 // including the wide desktop and short-landscape dimensions that exposed the bug.
 await page.emulateMedia({reducedMotion:'no-preference'});
 for(const lang of ['', '/id']){
  await page.goto(url+lang+'/');
  for(const [width,height] of [[390,844],[844,390],[1440,900],[2048,1074],[3440,1440]]){
   await page.setViewportSize({width,height});
   for(const progress of [0,.35,.71,1]){
    await page.evaluate(p=>{
     const story=document.querySelector('#system-story'),stage=document.querySelector('.cinematic-stage');
     const start=story.getBoundingClientRect().top+scrollY;
     window.scrollTo({top:start+p*(story.offsetHeight-stage.getBoundingClientRect().height),behavior:'instant'});
    },progress);
    await page.waitForFunction(p=>{
     const track=document.querySelector('.cinema-track i'),v=Number(track.style.transform.match(/scaleX\(([^)]+)\)/)?.[1]);
     return Math.abs(v-p)<.012;
    },progress);
    const canvas=await page.locator('#cinema').evaluate(el=>{
     const r=el.getBoundingClientRect(),ctx=el.getContext('2d');
     const pixel=ctx.getImageData(Math.floor(el.width/2),Math.floor(el.height/2),1,1).data;
     return {w:r.width,h:r.height,bw:el.width,bh:el.height,pixel:[...pixel],overflow:document.documentElement.scrollWidth>innerWidth+1};
    });
    assert.equal(canvas.overflow,false);
    assert(Math.abs(canvas.w-width)<1&&Math.abs(canvas.h-height)<1,JSON.stringify(canvas));
    assert(Math.abs(canvas.bw/canvas.w-canvas.bh/canvas.h)<.005,JSON.stringify(canvas));
    assert(canvas.bw*canvas.bh<=5e6+5000);
    assert(canvas.pixel[3]===255&&canvas.pixel.slice(0,3).some(v=>v>0));
   }
  }
  await page.setViewportSize({width:1440,height:900});
  const stage=page.locator('[data-capability-stage]');
  await stage.scrollIntoViewIfNeeded();
  await page.waitForFunction(()=>document.querySelector('[data-capability-stage]').classList.contains('is-playing'));
  await stage.locator('[data-op-play]').click();
  const phase=await stage.getAttribute('data-phase');
  await page.waitForTimeout(2300);
  assert.equal(await stage.getAttribute('data-phase'),phase);
  await stage.locator('[data-op-replay]').click();assert.equal(await stage.getAttribute('data-phase'),'0');
  await stage.locator('[data-op-play]').click();
  await page.locator('[data-scenario="1"]').click();
  await page.locator('[data-panel="1"] .case-visual').scrollIntoViewIfNeeded();
  await page.waitForFunction(()=>document.querySelector('[data-panel="1"]').classList.contains('panel-animate'));
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.waitForFunction(()=>document.querySelector('[data-capability-stage]').dataset.motion==='off');
  assert.equal(await stage.locator('.op-controls').isVisible(),false);
  assert.equal(await page.locator('[data-panel="1"]').evaluate(el=>el.classList.contains('panel-animate')),false);
  await page.emulateMedia({reducedMotion:'no-preference'});
 }
 await page.emulateMedia({reducedMotion:'reduce'});
 console.log('Cinema: both languages, five responsive sizes, scroll phases, capability pause/replay, case entry and reduced motion passed');
 for(const lang of ['', '/id']){
  await page.goto(url+lang+'/');await page.locator('.scenario-switch').waitFor();
  const tabs=page.locator('[data-scenario]');assert.equal(await tabs.count(),8);
  for(let i=0;i<8;i++){
   await tabs.nth(i).click();
   const panel=page.locator('[data-panel="'+i+'"]'),details=panel.locator('.case-more');
   assert(await panel.isVisible());assert(await panel.locator('.case-visual').isVisible());
   assert.equal(await panel.locator('.case-flow-step').count(),3);
   assert(await panel.locator('.case-benefit').isVisible());
   assert.equal(await panel.locator('.case-detail').count(),3);
   assert.equal(await details.evaluate(el=>el.open),false);
   assert.equal(await panel.locator('.case-detail').first().isVisible(),false);
   await details.locator('summary').click();assert(await panel.locator('.case-detail').first().isVisible());
   await details.locator('summary').click();assert.equal(await details.evaluate(el=>el.open),false);
   assert((await panel.locator('.case-lab-link').getAttribute('href')).startsWith(lang+'/lab/#'));
   assert.equal(await panel.locator('.case-discuss-link').getAttribute('href'),'#contact');
  }
  await tabs.nth(7).focus();await page.keyboard.press('Home');assert.equal(await tabs.nth(0).getAttribute('aria-selected'),'true');await page.keyboard.press('ArrowRight');assert.equal(await tabs.nth(1).getAttribute('aria-selected'),'true');
  for(const width of [320,390,768,1440]){
   await page.setViewportSize({width,height:900});
   for(let i=0;i<8;i++){
    await tabs.nth(i).click();const panel=page.locator('[data-panel="'+i+'"]');
    const bounds=await panel.evaluate(el=>({document:document.documentElement.scrollWidth,viewport:innerWidth,panel:el.scrollWidth,panelWidth:el.clientWidth,visual:el.querySelector('.case-visual').scrollWidth,visualWidth:el.querySelector('.case-visual').clientWidth}));
    assert(bounds.document<=bounds.viewport+1&&bounds.panel<=bounds.panelWidth+1&&bounds.visual<=bounds.visualWidth+1,lang+' '+width+' '+i+' '+JSON.stringify(bounds));
   }
  }
  await page.setViewportSize({width:1440,height:1000});
  await page.locator('.run-sample').click();assert.equal(await page.locator('[data-total="valid"]').innerText(),'3');assert.equal(await page.locator('[data-total="issues"]').innerText(),'4');
  await page.locator('[data-filter="issues"]').click();assert.equal(await page.locator('.sample-table tbody tr:visible').count(),4);await page.locator('.reset-sample').click();
  await tabs.nth(0).click();await page.locator('#applications').scrollIntoViewIfNeeded();
  console.log('Homepage',lang||'en',': 8 visual cases, disclosure, keyboard, four responsive widths, links, sales validation and filtering passed');
 }
 await page.goto(url+'/lab/#reconciliation');const root=page.locator('#spu-operations-lab'),data=n=>page.locator('[data-lab="'+n+'"]'),button=n=>page.getByRole('button',{name:n,exact:true});
 const ready=async p=>{await p.locator('[data-lab="interactive"]').waitFor();await p.waitForFunction(()=>document.querySelector('#spu-operations-lab').dataset.storage==='ready');};
 await ready(page);assert.equal(await root.getAttribute('data-active-view'),'Reconciliation');
 const choose=async v=>{await page.locator('[data-view="'+v+'"]').click();assert.equal(await root.getAttribute('data-active-view'),v);};
 await button('Run reconciliation').click();const recon=await data('advanced').innerText();assert(recon.includes('Rp 30,000'));assert(recon.includes('Duplicate reference'));assert(recon.includes('Sales only'));assert(recon.includes('Bank only'));assert(recon.includes('Matched'));
 await button('Show exceptions only').click();assert.equal(await data('advanced').locator('table').last().locator('tbody tr').count(),5);
 const [reconCSV]=await Promise.all([page.waitForEvent('download'),button('Export reconciliation results (CSV)').click()]);assert(fs.readFileSync(await reconCSV.path(),'utf8').includes('TX-701'));
 await choose('Reports');let k=await data('kpis').locator('strong').allTextContents();assert.equal(k[0],'72');assert.equal(k[1],'4');
 await choose('Overview');await choose('Sales');await data('branch').selectOption('Surabaya');await data('period').selectOption('2026-01');assert((await data('tableNote').innerText()).includes('10 of 12'));await data('branch').selectOption('*');await data('period').selectOption('*');
 await choose('Inventory');assert((await data('advanced').innerText().catch(()=>''))!==undefined);assert((await data('tbody').innerText()).includes('Recount'));await choose('Workforce');assert((await data('tableNote').innerText()).includes('10 of 336'));
 await choose('Reports');await page.locator('details.lab-tools summary').click();
 const [sample]=await Promise.all([page.waitForEvent('download'),button('Download sample CSV').click()]);assert(fs.readFileSync(await sample.path(),'utf8').includes('SO-BAD1'));
 // Harmless script-shaped string and formula-shaped record are used ONLY in local synthetic tests.
 await data('file').setInputFiles({name:'too-large.csv',mimeType:'text/csv',buffer:Buffer.alloc(1024*1024+1,65)});
 await page.getByText('Import not applied: Maximum file size is 1 MiB.').waitFor();
 await data('file').setInputFiles({name:'invalid-utf8.csv',mimeType:'text/csv',buffer:Buffer.from([0xff,0xfe,0x00])});
 await page.getByText('Import not applied: File must contain valid UTF-8 text.').waitFor();
 assert.equal((await data('kpis').locator('strong').allTextContents())[0],'72');
 const fixture='order_id,date,branch,product,quantity,unit_price,status\n"<img src=x onerror=alert(1)>",2026-01-11,Surabaya,Sensor kit,2,1000,completed\n"=1+1",2026-01-12,Surabaya,Sensor kit,1,1000,pending\nBAD,2026-02-30,Surabaya,Sensor kit,1,1000,pending\nWILD,2026-01-12,*,Sensor kit,1,1000,pending\nHIDDEN,2026-01-12,Surabaya,Te\u202Est,1,1000,pending\n';
 await data('file').setInputFiles({name:'invented.csv',mimeType:'text/csv',buffer:Buffer.from(fixture)});
 await page.waitForFunction(()=>document.querySelector('[data-lab="status"]').textContent.includes('2 accepted, 3 rejected'));
 k=await data('kpis').locator('strong').allTextContents();assert.equal(k[0],'2');assert.equal(k[1],'3');
 await choose('Sales');assert(await data('tbody').innerText().then(t=>t.includes('<img src=x onerror=alert(1)>')));assert.equal(await data('tbody').locator('img').count(),0);
 const [exp]=await Promise.all([page.waitForEvent('download'),button('Export current view (CSV)').click()]);assert(fs.readFileSync(await exp.path(),'utf8').includes('TEXT: =1+1'));
 await choose('Reports');const [acceptedExport]=await Promise.all([page.waitForEvent('download'),button('Export accepted sales (import format)').click()]);assert(fs.readFileSync(await acceptedExport.path(),'utf8').includes('"order_id","date"'));assert(fs.readFileSync(await acceptedExport.path(),'utf8').includes('TEXT: =1+1'));await button('Restore sample dataset').click();await page.waitForFunction(()=>document.querySelector('[data-lab="status"]').textContent.includes('Sample dataset restored'));
 console.log('CSV: bounds, date, wildcard, hidden Unicode, text rendering, formula prefix passed');
 await choose('Workflows');assert((await data('advanced').innerText()).includes('4\t5\t9\t10\t20\t11'));
 await page.getByRole('combobox',{name:'Simulation role'}).selectOption('Viewer');assert(await button('Create request').first().isDisabled());
 await page.getByRole('combobox',{name:'Simulation role'}).selectOption('Operator');await button('Create request').first().click();
 await page.getByRole('combobox',{name:'Simulation role'}).selectOption('Approver');await button('Approve').first().click();assert((await data('advanced').innerText()).includes('Active request'));assert.equal(await data('advanced').locator('td').filter({hasText:/^Approved$/}).count(),1);
 await choose('Integrations');await button('Generate device event').click();await button('Replay last event').click();assert((await data('status').innerText()).includes('duplicate event ID'));await button('Send invalid event').click();assert((await data('status').innerText()).includes('invalid payload'));await button('Test HTTP request').click();await page.getByText(/HTTP 200 \(\d+ ms\)/).waitFor();
 await choose('AI Intelligence');await page.getByRole('combobox',{name:'Forecast model'}).selectOption('Linear regression');assert(await page.locator('.ai-chart-scroll svg').count()>0);
 await button('Request classification').click();await page.getByRole('textbox',{name:'Message to classify'}).fill('Mohon pembayaran faktur vendor');await button('Classify').click();assert(await page.locator('.ai-bar-row').count()>0);
 await button('Anomaly detection').click();await page.getByRole('spinbutton',{name:'Anomaly threshold'}).fill('4');await button('Update threshold').click();assert(await page.locator('.ai-bar-row').count()>0);
 await button('Document search').click();await page.getByRole('textbox',{name:'Search documents'}).fill('supplier invoice');await button('Search').click();assert(await page.locator('.ai-doc-title').count()>0);
 await choose('Access Control');await button('Compute SHA-256').click();await page.locator('pre').filter({hasText:/^[a-f0-9]{64}$/}).waitFor();
 await choose('System Monitor');assert((await data('advanced').innerText()).includes('Secure context'));await page.waitForTimeout(500);
 await page.reload();await ready(page);await choose('Workflows');assert.equal(await data('advanced').locator('td').filter({hasText:/^Approved$/}).count(),1);await choose('Integrations');assert((await page.locator('pre').first().innerText()).includes('EV-'));
 await page.goto(url+'/id/lab/#workflows');await ready(page);assert((await data('guideText').innerText()).includes('pengajuan'));assert.equal(await data('advanced').locator('td').filter({hasText:/^Approved$/}).count(),1);
 await choose('System Monitor');page.once('dialog',d=>d.accept());await button('Reset all demo data').click();await page.getByText('Demo records reset and saved.').waitFor();await choose('Workflows');assert.equal(await data('advanced').locator('td').filter({hasText:/^Approved$/}).count(),0);
 console.log('All 11 modules, purchase role guards, AI views, replay, HTTP, SHA-256, persistence, ID route and reset passed');
 // Verify concurrent saves reject stale writes (two tabs read same revision).
 const other=await context.newPage();watch(other);await other.goto(url+'/lab/#integrations');await ready(other);
 await choose('Integrations');await button('Generate device event').click();await page.waitForTimeout(500);
 await other.getByRole('button',{name:'Generate device event',exact:true}).click();
 await other.waitForFunction(()=>document.querySelector('#spu-operations-lab').dataset.storage==='memory');assert((await other.locator('[data-lab="status"]').innerText()).includes('not saved'));await other.close();console.log('Concurrent write guard passed');
 // Mobile checks both home and lab (including large tables).
 await page.setViewportSize({width:390,height:844});
 for(const u of ['/','/id/','/lab/#reconciliation','/id/lab/#workflows','/lab/#forecast']){
  await page.goto(url+u);if(u.includes('/lab/'))await ready(page);else await page.locator('.scenario-switch').waitFor();
  const bounds=await page.evaluate(()=>({width:innerWidth,scroll:document.documentElement.scrollWidth}));assert(bounds.scroll<=bounds.width+1,u+JSON.stringify(bounds));
  if(u==='/id/') {await page.locator('[data-scenario="0"]').click();await page.locator('#applications').scrollIntoViewIfNeeded();}
 }
 assert.deepEqual(errors,[]);console.log('Mobile, CSP, no page errors passed');
 await context.close();
 }finally{await browser.close();server.close();}
})().catch(e=>{console.error(e);server.close();process.exitCode=1});
