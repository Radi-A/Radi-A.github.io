const D={correctionFactor:40,target:120,morning:2.5,midday:1,evening:2};
const K="bolus-settings-v4";
const VERSION="v4-github-pages";
const $=x=>document.getElementById(x);

let s={...D,...JSON.parse(localStorage.getItem(K)||"{}")},meal="midday";
const fmt=n=>new Intl.NumberFormat("de-DE",{maximumFractionDigits:2}).format(n);

function factor(){return s[meal]}

function calc(){
  const g=+$("glucose").value;
  const c=+$("carbs").value;
  const f=factor();

  $("activeFactor").textContent=fmt(f);

  if(!$("glucose").value||!$("carbs").value){
    ["bolus","ke","meal","corr","raw","rounded"].forEach(x=>$(x).textContent="–");
    $("note").textContent="Werte eingeben.";
    return;
  }

  const ke=c/10;
  const mb=ke*f;
  const cor=(g-s.target)/s.correctionFactor;
  const raw=mb+cor;
  let fin=raw;
  let text="Keine Rundung";

  if(meal==="morning"){
    fin=Math.ceil(raw);
    text="Morgens: aufgerundet";
  }
  if(meal==="midday"){
    fin=Math.floor(raw);
    text="Mittags: abgerundet";
  }

  $("ke").textContent=fmt(ke)+" KE";
  $("meal").textContent=fmt(mb)+" IE";
  $("corr").textContent=fmt(cor)+" IE";
  $("raw").textContent=fmt(raw)+" IE";
  $("rounded").textContent=fmt(fin)+" IE";
  $("roundLabel").textContent=text;
  $("bolus").textContent=fmt(fin);
  $("note").textContent=text+" · Faktor "+fmt(f)+" IE/KE.";
  $("formula").textContent=
    `${fmt(c)} g ÷ 10 = ${fmt(ke)} KE · `+
    `${fmt(ke)} × ${fmt(f)} = ${fmt(mb)} IE · `+
    `(${fmt(g)} − ${fmt(s.target)}) ÷ ${fmt(s.correctionFactor)} = ${fmt(cor)} IE · `+
    `ungerundet ${fmt(raw)} IE → ${text.toLowerCase()} ${fmt(fin)} IE`;
}

document.querySelectorAll(".seg button").forEach(b=>b.onclick=()=>{
  meal=b.dataset.meal;
  document.querySelectorAll(".seg button").forEach(x=>x.classList.toggle("active",x===b));
  calc();
});

["glucose","carbs"].forEach(x=>$(x).oninput=calc);

function fill(){
  $("cf").value=s.correctionFactor;
  $("target").value=s.target;
  $("fm").value=s.morning;
  $("fmi").value=s.midday;
  $("fe").value=s.evening;
}

$("settingsBtn").onclick=()=>{fill();$("settings").showModal()};
$("close").onclick=()=>$("settings").close();

$("save").onclick=()=>{
  s={
    correctionFactor:+$("cf").value,
    target:+$("target").value,
    morning:+$("fm").value,
    midday:+$("fmi").value,
    evening:+$("fe").value
  };
  localStorage.setItem(K,JSON.stringify(s));
  $("settings").close();
  calc();
};

$("reset").onclick=()=>{
  s={...D};
  localStorage.setItem(K,JSON.stringify(s));
  fill();
  calc();
};

const APP_FILES=[
  "./index.html",
  "./styles.css",
  "./app.js",
  "./manifest.webmanifest",
  "./icons/icon-192.png",
  "./icons/icon-512.png"
];

function setDiag(lines){
  const el=$("diagText");
  if(el) el.textContent=Array.isArray(lines)?lines.join("\n"):String(lines);
}

function setOfflineStatus(state,title,detail){
  const dot=$("offlineDot");
  dot.className="status-dot"+(state?" "+state:"");
  $("offlineStatus").textContent=title;
  $("offlineDetail").textContent=detail;
  if($("offlineSettingsStatus")){
    $("offlineSettingsStatus").textContent=title+" — "+detail;
  }
}

async function requestPersistentStorage(){
  try{
    if(navigator.storage?.persist){
      const already=navigator.storage.persisted ? await navigator.storage.persisted() : false;
      if(!already) await navigator.storage.persist();
    }
  }catch(_){}
}

async function verifyCache(){
  const cacheNames=await caches.keys();
  const relevant=cacheNames.filter(n=>n.startsWith("bolus-pwa-v4-"));
  if(!relevant.length){
    return {ready:false,cacheName:null,missing:[...APP_FILES]};
  }

  const cacheName=relevant.sort().at(-1);
  const cache=await caches.open(cacheName);

  const missing=[];
  for(const file of APP_FILES){
    const absolute=new URL(file,location.href).href;
    const match=await cache.match(absolute) || await cache.match(file);
    if(!match) missing.push(file);
  }

  return {ready:missing.length===0,cacheName,missing};
}

async function prepareOffline(){
  if(!("serviceWorker" in navigator)){
    setOfflineStatus("error","Offline-Modus nicht verfügbar","Service Worker wird in diesem Kontext nicht unterstützt.");
    setDiag([
      `Version: ${VERSION}`,
      `URL: ${location.href}`,
      `Sicherer Kontext: ${window.isSecureContext ? "ja" : "nein"}`,
      `Service Worker API: ${"serviceWorker" in navigator ? "ja" : "nein"}`
    ]);
    return false;
  }

  setOfflineStatus("","Offline-Modus wird geprüft ...","Service Worker wird registriert und Cache geprüft.");
  setDiag([
    `Version: ${VERSION}`,
    `URL: ${location.href}`,
    `Origin: ${location.origin}`,
    `Pfad: ${location.pathname}`,
    `Sicherer Kontext: ${window.isSecureContext ? "ja" : "nein"}`
  ]);

  try{
    // GitHub Pages: always register relative to the current repository path.
    const swUrl=new URL("./service-worker.js",location.href);
    const scopeUrl=new URL("./",location.href);

    const reg=await navigator.serviceWorker.register(swUrl.href,{
      scope:scopeUrl.pathname,
      updateViaCache:"none"
    });

    await navigator.serviceWorker.ready;
    await requestPersistentStorage();

    // Give Safari/WebKit a short moment to finish the install/activate cycle.
    await new Promise(r=>setTimeout(r,800));

    let check=await verifyCache();

    // If cache is incomplete, ask the SW to warm it once, then verify again.
    if(!check.ready){
      const target=reg.active||reg.waiting||reg.installing;
      if(target){
        target.postMessage({type:"WARM_CACHE"});
        await new Promise(r=>setTimeout(r,1200));
        check=await verifyCache();
      }
    }

    const diag=[
      `Version: ${VERSION}`,
      `Seite: ${location.href}`,
      `Service Worker: registriert`,
      `Scope: ${reg.scope}`,
      `Controller aktiv: ${navigator.serviceWorker.controller ? "ja" : "noch nicht"}`,
      `Cache: ${check.cacheName || "nicht gefunden"}`
    ];

    if(check.ready){
      diag.push("Alle App-Dateien im Cache: ja");
      setDiag(diag);
      setOfflineStatus("ready","Offline bereit","Alle benötigten Dateien sind für GitHub Pages lokal gespeichert.");
      return true;
    }else{
      diag.push("Fehlende Dateien:");
      check.missing.forEach(x=>diag.push(" - "+x));
      setDiag(diag);
      setOfflineStatus("error","Offline noch nicht bereit","Mindestens eine Datei fehlt im lokalen Cache. Diagnose öffnen.");
      return false;
    }
  }catch(err){
    setDiag([
      `Version: ${VERSION}`,
      `Seite: ${location.href}`,
      `Fehler: ${err?.name || "Error"}`,
      String(err?.message || err)
    ]);
    setOfflineStatus("error","Offline-Fehler","Service Worker oder Cache konnte nicht vollständig eingerichtet werden.");
    return false;
  }
}

$("prepareOffline").onclick=prepareOffline;

window.addEventListener("online",()=>prepareOffline());
window.addEventListener("offline",()=>{
  setOfflineStatus("offline","Offline aktiv","Die App verwendet die lokal gespeicherte Version.");
});

navigator.serviceWorker?.addEventListener("controllerchange",()=>{
  // On first install Safari may only control after activation; re-check once.
  setTimeout(()=>prepareOffline(),300);
});

fill();
calc();

if(navigator.onLine){
  prepareOffline();
}else{
  setOfflineStatus("offline","Offline aktiv","Die App verwendet die lokal gespeicherte Version.");
}
