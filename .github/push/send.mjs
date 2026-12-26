// Schickt Kerim eine Mitteilung aufs Handy (Web Push, RFC 8291 und 8292). Ohne fremde Pakete.
// PLC_PUSH ist ein Geheimnis im Repository: base64url von {"v":1,"d":privater Schlüssel,"p":öffentlicher Schlüssel,"s":Anmeldung des Handys}.
import crypto from "node:crypto";import fs from "node:fs";
const b64=b=>Buffer.from(b).toString("base64url"),un=s=>Buffer.from(s,"base64url");
export function verschluesseln(text,p256dh,auth){
  const ua=un(p256dh),e=crypto.createECDH("prime256v1");e.generateKeys();const as=e.getPublicKey(),geheim=e.computeSecret(ua),salz=crypto.randomBytes(16);
  const hk=(ikm,salt,info,n)=>Buffer.from(crypto.hkdfSync("sha256",ikm,salt,info,n));
  const ikm=hk(geheim,un(auth),Buffer.concat([Buffer.from("WebPush: info\0"),ua,as]),32);
  const key=hk(ikm,salz,Buffer.from("Content-Encoding: aes128gcm\0"),16),iv=hk(ikm,salz,Buffer.from("Content-Encoding: nonce\0"),12);
  const c=crypto.createCipheriv("aes-128-gcm",key,iv),k=Buffer.concat([c.update(Buffer.concat([Buffer.from(text),Buffer.from([2])])),c.final(),c.getAuthTag()]);
  const kopf=Buffer.alloc(5);kopf.writeUInt32BE(4096,0);kopf[4]=65;return Buffer.concat([salz,kopf,as,k]);}
export function ausweis(endpoint,d,p){const roh=un(p),key=crypto.createPrivateKey({format:"jwk",key:{kty:"EC",crv:"P-256",d,x:b64(roh.subarray(1,33)),y:b64(roh.subarray(33,65))}});
  const t=b64(JSON.stringify({typ:"JWT",alg:"ES256"}))+"."+b64(JSON.stringify({aud:new URL(endpoint).origin,exp:Math.floor(Date.now()/1000)+43200,sub:"https://kerimperk.github.io"}));
  return"vapid t="+t+"."+b64(crypto.sign("sha256",Buffer.from(t),{key,dsaEncoding:"ieee-p1363"}))+", k="+p;}
/* ---- Inhalt ---- */
const TZ="Europe/Berlin";
export const jetzt=(d=new Date())=>{const o=Object.fromEntries(new Intl.DateTimeFormat("en-CA",{timeZone:TZ,year:"numeric",month:"2-digit",day:"2-digit",hour:"2-digit",minute:"2-digit",hourCycle:"h23"}).formatToParts(d).map(x=>[x.type,x.value]));return{tag:o.year+"-"+o.month+"-"+o.day,min:Number(o.hour)*60+Number(o.minute)};};
const T=t=>Date.parse(t+"T00:00:00Z"),montag=t=>new Date(T(t)-((new Date(T(t)).getUTCDay()+6)%7)*864e5).toISOString().slice(0,10);
const WET=c=>c===0?"sonnig ☀️":c<=2?"heiter 🌤️":c===3?"bewölkt ☁️":c===45||c===48?"neblig 🌫️":c<=57?"Nieselregen 🌦️":c<=67?"Regen 🌧️":c<=77?"Schnee ❄️":c<=82?"Regenschauer 🌦️":c<=86?"Schneeschauer 🌨️":c>=95?"Gewitter ⛈️":"wechselhaft";
async function holen(u){try{const r=await fetch(u,{signal:AbortSignal.timeout(15000)});return r.ok?await r.json():null;}catch{return null;}}
export async function inhalt(art,tag,lies=holen){const m=montag(tag),g={a:art,d:tag,m};
  if(art==="test")return{...g,t:"Es klappt, Kerim! ❤️",b:"Ab jetzt melde ich mich morgens mit deinem Tagesbriefing und einmal am Tag einfach so."};
  if(art==="stups"){const s=JSON.parse(fs.readFileSync(new URL("./sprueche.json",import.meta.url),"utf8")),n=Math.floor(s.liste.length/3),k=Math.round((T(tag)-T(s.start))/864e5),x=s.liste[(((k%n)+n)%n)*3+1];return{...g,t:x[0],b:x[1],wz:((k%3)+3)%3===1};}
  if(art==="woche")return{...g,t:"Deine Woche, Kerim ❤️",b:"Schau rein, was du alles geschafft hast."};
  const w=await lies("https://api.open-meteo.com/v1/forecast?latitude=50.94&longitude=6.96&daily=weather_code,temperature_2m_max,temperature_2m_min&timezone=Europe%2FBerlin&forecast_days=1"),d=w&&w.daily,nw=await lies("https://kerimperk.github.io/app/news.json?t="+Date.now());
  const heute=new Date(T(tag)).getUTCDay();
  return{...g,t:"Guten Morgen, Kerim ❤️",b:d&&d.weather_code?"Köln heute: "+WET(d.weather_code[0])+", "+Math.round(d.temperature_2m_min[0])+" bis "+Math.round(d.temperature_2m_max[0])+" Grad.":"Dein Tagesbriefing ist da.",tr:tag>="2026-12-28"&&[1,3,5].includes(heute),s:nw&&nw.tag===tag&&typeof nw.s==="string"?nw.s.slice(0,220):""};}
/* ---- Zeitplan: morgens gegen halb acht; der Stups kommt jeden Tag zu einer anderen von vier Zeiten ---- */
export function dran(ereignis,plan,wunsch,j,stupse){
  if(ereignis==="workflow_dispatch")return{art:wunsch||"test",warte:0};
  if(ereignis==="push")return{art:"test",warte:0};
  if(plan===WOCHE)return j.min>=16*60?{art:"woche",warte:Math.max(0,20*60-j.min)}:null; // nach Mitternacht nicht mehr
  const i=stupse.indexOf(plan);
  if(i>=0){const h=crypto.createHash("sha256").update("plc"+j.tag).digest()[0]%stupse.length;return h===i&&j.min<21*60?{art:"stups",warte:0}:null;}
  return j.min<13*60?{art:"morgen",warte:Math.max(0,450-j.min)}:null;}
export const WOCHE="13 17 * * 0";
export const STUPSE=["11 11 * * *","41 12 * * *","11 14 * * *","41 15 * * *"];
if(process.argv[1]&&import.meta.url===new URL("file://"+process.argv[1]).href){
  const roh=(process.env.PLC_PUSH||"").trim();
  if(!roh){console.log("Noch kein Handy angemeldet.");process.exit(0);}
  let g;try{g=JSON.parse(un(roh).toString());if(!g.d||!g.p||!g.s.endpoint||!g.s.keys.auth)throw 0;}catch{console.log("Der Code ist unvollständig. Bitte noch mal ganz kopieren.");process.exit(1);}
  if(!/^https:\/\/([a-z0-9-]+\.)*(push\.apple\.com|googleapis\.com|push\.services\.mozilla\.com)\//.test(g.s.endpoint)){console.log("Unbekannter Mitteilungsdienst.");process.exit(1);}
  const j=jetzt(),x=dran(process.env.EREIGNIS,process.env.PLAN,process.env.ART,j,STUPSE);
  if(!x){console.log("Diesmal nichts zu schicken.");process.exit(0);}
  if(x.warte)await new Promise(r=>setTimeout(r,Math.min(x.warte,115)*6e4));
  const p=await inhalt(x.art,jetzt().tag),r=await fetch(g.s.endpoint,{method:"POST",headers:{Authorization:ausweis(g.s.endpoint,g.d,g.p),"Content-Encoding":"aes128gcm","Content-Type":"application/octet-stream",TTL:"21600",Urgency:"normal"},body:verschluesseln(JSON.stringify(p),g.s.keys.p256dh,g.s.keys.auth)});
  console.log("Art:",x.art,"Antwort:",r.status);
  if(!r.ok){console.log((await r.text()).slice(0,200));process.exit(1);}
}
