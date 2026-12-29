/* Brücke zwischen App (React Native) und Song-Engine.
   Ersetzt window.claude: Daten kommen aus der App, Änderungen gehen dorthin zurück. */
(function(){
  const BOOT=window.__BOOT||{db:{},ls:{},hash:''};
  const post=m=>{const s=JSON.stringify(m);if(window.ReactNativeWebView)window.ReactNativeWebView.postMessage(s);else if(parent!==window)parent.postMessage(s,'*')};
  const clone=d=>JSON.parse(JSON.stringify(d));

  /* ---- Datenbank ---- */
  const store={};['songs','gear','presets','progress','scores'].forEach(c=>store[c]=(BOOT.db&&BOOT.db[c])||{});
  const subs=[];
  const snapOf=col=>{const docs=Object.entries(store[col]).map(([id,d])=>({id,exists:true,data:()=>clone(d)}));return{docs,size:docs.length,empty:!docs.length,metadata:{fromCache:false,hasPendingWrites:false},docChanges:()=>[]}};
  const emit=col=>subs.filter(s=>s.col===col).forEach(s=>s.fn(snapOf(col)));
  const db={
    collection:col=>({onSnapshot:fn=>{const s={col,fn};subs.push(s);queueMicrotask(()=>fn(snapOf(col)));return()=>{const i=subs.indexOf(s);if(i>=0)subs.splice(i,1)}}}),
    doc:p=>{const [col,id]=p.split('/');return{
      get:async()=>{const d=store[col][id];return{id,exists:!!d,data:()=>d?clone(d):undefined}},
      set:async d=>{store[col][id]=clone(d);post({t:'set',col,id,data:d});emit(col)},
      delete:async()=>{delete store[col][id];post({t:'del',col,id});emit(col)}}}};
  window.claude={use:async n=>n==='db'?db:null,__standalone:true};

  /* ---- Einstellungen pro Song (Transponieren, Klang …) dauerhaft in der App halten ---- */
  const mem=Object.assign({},BOOT.ls);
  const ls={getItem:k=>k in mem?mem[k]:null,setItem:(k,v)=>{mem[k]=String(v);post({t:'ls',k,v:mem[k]})},removeItem:k=>{delete mem[k];post({t:'ls',k,v:null})}};
  try{Object.defineProperty(window,'localStorage',{value:ls,configurable:true})}catch(e){}

  /* ---- Klänge, Notensatz und Schrift liegen in der App (funktioniert offline) ---- */
  const wait={};
  const asset=path=>wait[path]?wait[path].p:((wait[path]={}).p=new Promise((ok,no)=>{Object.assign(wait[path],{ok,no});post({t:'asset',path})}));
  const bytes=b=>{const s=atob(b),u=new Uint8Array(s.length);for(let i=0;i<s.length;i++)u[i]=s.charCodeAt(i);return u};
  const realFetch=window.fetch.bind(window);
  window.fetch=(u,o)=>typeof u==='string'&&/^(snd|at)\//.test(u)?asset(u).then(a=>new Response(a.kind==='text'?a.data:bytes(a.data))):realFetch(u,o);
  const host=window.__host={post,
    recv(m){
      if(m.t==='asset'){const w=wait[m.path];if(!w)return;if(m.error){delete wait[m.path];w.no(new Error(m.error))}else w.ok(m)}
      else if(m.t==='cmd'&&host.cmd[m.name])host.cmd[m.name](m)},
    cmd:{},
    loadAlphaTab:()=>asset('at/alphaTab.min.js').then(a=>{(0,eval)(a.data);if(!window.alphaTab)throw new Error('alphaTab fehlt');host.alphaTabUrl=URL.createObjectURL(new Blob([a.data],{type:'text/javascript'}));return window.alphaTab}),
    bravura:()=>asset('at/font/Bravura.woff2').then(a=>'data:font/woff2;base64,'+a.data)};
  window.addEventListener('message',e=>{if(e.source!==parent||typeof e.data!=='string'||e.data[0]!=='{')return;try{host.recv(JSON.parse(e.data))}catch(x){}});
  host.bravura().then(u=>{const f=new FontFace('Bravura',`url(${u})`);document.fonts.add(f);return f.load()}).catch(()=>{});

  /* iPhone: Ton auch bei Stummschalter */
  host.audio=type=>{try{if(navigator.audioSession)navigator.audioSession.type=type}catch(e){}};
  host.audio('playback');
  document.addEventListener('click',e=>{if(e.target.closest&&e.target.closest('button,[role=tab],.bar'))post({t:'tap'})},true);
  if(BOOT.hash)try{history.replaceState(null,'','#'+BOOT.hash)}catch(e){location.hash=BOOT.hash}
})();
