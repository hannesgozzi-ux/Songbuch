/* Songbuch ohne Claude: Speicher im Browser (localStorage), Startdaten aus data/db.json.
   In Claude (window.claude vorhanden) macht diese Datei nichts. */
(function(){
  if(window.claude&&window.claude.use)return;
  const KEY='songbuch-db-v1',COLS=['songs','gear','presets','progress','scores'];
  let store=null;const subs=[];
  const load=()=>{try{return JSON.parse(localStorage.getItem(KEY))||null}catch(e){return null}};
  const persist=()=>{try{localStorage.setItem(KEY,JSON.stringify(store))}catch(e){toastLite('Speicher voll: bitte Daten exportieren')}};
  const stamp=d=>+(d&&(d.updated||d.t||0))||0;
  function merge(base,file){ // Datei-Dokumente übernehmen, wenn neuer oder lokal unbekannt
    const out=base||{_seed:0};COLS.forEach(c=>{out[c]=out[c]||{};const f=(file&&file[c])||{};
      Object.entries(f).forEach(([id,d])=>{const l=out[c][id];if(!l||stamp(d)>stamp(l))out[c][id]=d})});
    out._seed=(file&&file.exported)||out._seed||0;return out}
  async function init(){
    store=load();let file=null;
    try{const r=await fetch('data/db.json',{cache:'no-cache'});if(r.ok)file=await r.json()}catch(e){}
    if(!store)store=merge(null,file);else if(file&&(file.exported||0)>(store._seed||0))store=merge(store,file);
    COLS.forEach(c=>store[c]=store[c]||{});persist();return store}
  const ready=init();
  function snapOf(col){const docs=Object.entries(store[col]||{}).map(([id,d])=>({id,exists:true,data:()=>JSON.parse(JSON.stringify(d))}));
    return{docs,size:docs.length,empty:!docs.length,metadata:{fromCache:false,hasPendingWrites:false},docChanges:()=>[]}}
  const emit=col=>subs.filter(s=>s.col===col).forEach(s=>{try{s.fn(snapOf(col))}catch(e){console.error(e)}});
  const db={
    collection:col=>({onSnapshot:(fn,err)=>{const s={col,fn};subs.push(s);ready.then(()=>fn(snapOf(col))).catch(e=>err&&err(e));return()=>{const i=subs.indexOf(s);if(i>=0)subs.splice(i,1)}}}),
    doc:p=>{const [col,id]=p.split('/');return{
      get:async()=>{await ready;const d=(store[col]||{})[id];return{id,exists:!!d,data:()=>d?JSON.parse(JSON.stringify(d)):undefined}},
      set:async d=>{await ready;(store[col]=store[col]||{})[id]=JSON.parse(JSON.stringify(d));persist();emit(col)},
      delete:async()=>{await ready;if(store[col])delete store[col][id];persist();emit(col)}}}};
  window.claude={use:async n=>n==='db'?db:null,__standalone:true};

  /* Daten-Leiste: Export / Import */
  function toastLite(t){const e=document.createElement('div');e.textContent=t;e.style.cssText='position:fixed;left:50%;bottom:70px;transform:translateX(-50%);background:#1c1a19;color:#fff;padding:10px 14px;border-radius:10px;z-index:9999;font:14px system-ui';document.body.appendChild(e);setTimeout(()=>e.remove(),2600)}
  function exportData(){const data={exported:Date.now()};COLS.forEach(c=>data[c]=store[c]||{});
    const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(data,null,1)],{type:'application/json'}));
    a.download='songbuch-'+new Date().toISOString().slice(0,10)+'.json';document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},500)}
  function importData(){const i=document.createElement('input');i.type='file';i.accept='application/json,.json';
    i.onchange=async()=>{try{const f=JSON.parse(await i.files[0].text());const before=JSON.stringify(store);store=merge(store,f);persist();COLS.forEach(emit);
      toastLite(JSON.stringify(store)===before?'Nichts Neues in der Datei':'Daten übernommen')}catch(e){toastLite('Datei nicht lesbar')}};i.click()}
  window.addEventListener('DOMContentLoaded',()=>{
    const bar=document.createElement('div');bar.className='sabar';
    bar.innerHTML='<span>Gespeichert in diesem Browser</span><button type="button" data-a="ex">Daten sichern</button><button type="button" data-a="im">Daten laden</button>';
    bar.addEventListener('click',e=>{const a=e.target.closest('[data-a]');if(!a)return;a.dataset.a==='ex'?exportData():importData()});
    const st=document.createElement('style');st.textContent='.sabar{display:flex;gap:8px;align-items:center;justify-content:center;flex-wrap:wrap;padding:14px;font:13px system-ui;color:#777}.sabar button{font:inherit;padding:6px 10px;border-radius:8px;border:1px solid #ccc;background:transparent;color:inherit;cursor:pointer}';
    document.head.appendChild(st);document.body.appendChild(bar)});
})();
