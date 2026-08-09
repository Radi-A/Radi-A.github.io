const D={correctionFactor:40,target:120,morning:2.5,midday:1,evening:2},K="bolus-settings-v3";
const $=x=>document.getElementById(x);
let s={...D,...JSON.parse(localStorage.getItem(K)||"{}")},meal="midday";
const fmt=n=>new Intl.NumberFormat("de-DE",{maximumFractionDigits:2}).format(n);

function factor(){return s[meal]}
function calc(){
  let g=+$("glucose").value,c=+$("carbs").value,f=factor();
  $("activeFactor").textContent=fmt(f);
  if(!$("glucose").value||!$("carbs").value){
    ["bolus","ke","meal","corr","raw","rounded"].forEach(x=>$(x).textContent="–");
    $("note").textContent="Werte eingeben.";
    return;
  }
  let ke=c/10,mb=ke*f,cor=(g-s.target)/s.correctionFactor,raw=mb+cor,fin=raw,text="Keine Rundung";
  if(meal==="morning"){fin=Math.ceil(raw);text="Morgens: aufgerundet"}
  if(meal==="midday"){fin=Math.floor(raw);text="Mittags: abgerundet"}
  $("ke").textContent=fmt(ke)+" KE";
  $("meal").textContent=fmt(mb)+" IE";
  $("corr").textContent=fmt(cor)+" IE";
  $("raw").textContent=fmt(raw)+" IE";
  $("rounded").textContent=fmt(fin)+" IE";
  $("roundLabel").textContent=text;
  $("bolus").textContent=fmt(fin);
  $("note").textContent=text+" · Faktor "+fmt(f)+" IE/KE.";
  $("formula").textContent=`${fmt(c)} g ÷ 10 = ${fmt(ke)} KE · ${fmt(ke)} × ${fmt(f)} = ${fmt(mb)} IE · (${fmt(g)} − ${fmt(s.target)}) ÷ ${fmt(s.correctionFactor)} = ${fmt(cor)} IE · ungerundet ${fmt(raw)} IE → ${text.toLowerCase()} ${fmt(fin)} IE`;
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
  s={correctionFactor:+$("cf").value,target:+$("target").value,morning:+$("fm").value,midday:+$("fmi").value,evening:+$("fe").value};
  localStorage.setItem(K,JSON.stringify(s));
  $("settings").close();
  calc();
};
$("reset").onclick=()=>{
  s={...D};
  localStorage.setItem(K,JSON.stringify(s));
  fill();calc();
};

function setOfflineStatus(state,title,detail){
  const dot=$("offlineDot");
  dot.className="status-dot"+(state?" "+state:"");
  $("offlineStatus").textContent=title;
  $("offlineDetail").textContent=detail;
  if($("offlineSettingsStatus")) $("offlineSettingsStatus").textContent=title+" — "+detail;
}

async function requestPersistentStorage(){
  try{
    if(navigator.storage && navigator.storage.persist){
      const already=navigator.storage.persisted?await navigator.storage.persisted():false;
      if(!already) await navigator.storage.persist();
    }
  }catch(e){}
}

async function prepareOffline(){
  if(!("serviceWorker" in navigator)){
    setOfflineStatus("error","Offline-Modus nicht verfügbar","Dieser Browser unterstützt keinen Service Worker.");
    return false;
  }
  try{
    setOfflineStatus("","Offline-Modus wird vorbereitet ...","App-Dateien werden geprüft und lokal gespeichert.");
    const reg=await navigator.serviceWorker.register("./service-worker.js",{scope:"./",updateViaCache:"none"});
    await navigator.serviceWorker.ready;
    await requestPersistentStorage();

    const worker=reg.active||reg.waiting||reg.installing;
    if(!worker) throw new Error("Kein aktiver Service Worker");

    const result=await new Promise((resolve,reject)=>{
      const channel=new MessageChannel();
      const timer=setTimeout(()=>reject(new Error("Zeitüberschreitung")),10000);
      channel.port1.onmessage=e=>{clearTimeout(timer);resolve(e.data)};
      worker.postMessage({type:"PREPARE_OFFLINE"},[channel.port2]);
    });

    if(result&&result.ready){
      setOfflineStatus("ready","Offline bereit","Alle benötigten App-Dateien sind auf diesem Gerät gespeichert.");
      return true;
    }
    throw new Error(result?.error||"Offline-Cache unvollständig");
  }catch(e){
    setOfflineStatus("error","Offline noch nicht bereit","Bitte mit Internet öffnen und „Offline-Dateien neu speichern“ antippen.");
    return false;
  }
}

$("prepareOffline").onclick=prepareOffline;
window.addEventListener("online",()=>prepareOffline());
window.addEventListener("offline",()=>setOfflineStatus("offline","Offline aktiv","Die App verwendet die lokal gespeicherte Version."));

fill();calc();
if(navigator.onLine){prepareOffline()}
else{setOfflineStatus("offline","Offline aktiv","Die App verwendet die lokal gespeicherte Version.")}
