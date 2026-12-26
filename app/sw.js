/* PocketLifeCoach: zeigt Mitteilungen an. Speichert keine Seiten zwischen und schickt nichts weg.
   Was Kerim trainiert hat, liest es nur hier auf dem Gerät (IndexedDB "plc-push", von der App geschrieben). */
self.addEventListener("install",()=>self.skipWaiting());
self.addEventListener("activate",e=>e.waitUntil(self.clients.claim()));
const stand=()=>new Promise(ok=>{try{const r=indexedDB.open("plc-push",1);r.onupgradeneeded=()=>r.result.createObjectStore("s");r.onerror=()=>ok(null);r.onsuccess=()=>{const d=r.result;try{const q=d.transaction("s").objectStore("s").get("stand");q.onsuccess=()=>{d.close();ok(q.result||null);};q.onerror=()=>{d.close();ok(null);};}catch(x){d.close();ok(null);}};}catch(x){ok(null);}});
function text(p,s){
  const woche=s&&s.m===p.m?s:null;
  if(p.a==="morgen"){const z=[p.b];
    if(woche&&woche.n>=3)z.push("Deine Trainingswoche ist schon voll. 🏅");
    else if(p.tr)z.push(woche&&woche.n?"Heute ist Training dran, das "+(woche.n+1)+". diese Woche.":"Heute ist Training dran.");
    if(p.s)z.push(p.s);return{t:p.t,b:z.join("\n")};}
  if(p.a==="stups"&&woche&&woche.w&&p.wz)return woche.gold?{t:"👑 "+woche.gold,b:"Viermal in einer Woche. Das goldene Wappen gehört dir."}:{t:"🏅 "+woche.w,b:woche.n>=3?"Dein Wappen von dieser Woche. Das hast du dir verdient, Kerim.":"Das Wappen hast du sicher. Noch einmal, dann wird es grün."};
  return{t:p.t||"PocketLifeCoach",b:p.b||""};}
self.addEventListener("push",e=>e.waitUntil((async()=>{let p={};try{p=e.data.json();}catch(x){}const o=text(p,await stand());
  await self.registration.showNotification(o.t,{body:o.b,icon:"icon.png",tag:(p.a||"plc")+"-"+(p.d||""),data:{url:"./"}});})()));
self.addEventListener("notificationclick",e=>{e.notification.close();e.waitUntil((async()=>{const l=await self.clients.matchAll({type:"window",includeUncontrolled:true});for(const c of l)if(c.url.includes("/app/")&&"focus"in c)return c.focus();return self.clients.openWindow("./");})());});
