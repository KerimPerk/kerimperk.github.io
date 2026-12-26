// Misst die Auslastung im Studio (öffentliche Anzeige-Seite) und führt je Wochentag und Stunde einen Durchschnitt.
// Aufruf: node gym.mjs <gym.json>. Zelle = [Durchschnitt in Prozent, Anzahl Messungen]. Feiertage zählen nur, bis ein normaler Tag kommt (Anzahl 0).
import fs from "node:fs";
const URL_="https://api.myfitapp.de/metric/display/160174",FREI=["01-01","05-01","10-03","11-01","12-24","12-25","12-26","12-31"];
export const lesen=h=>{for(const re of[/data-display-percentage="(\d{1,3})"/,/data-percentage="(\d{1,3})"/,/>\s*(\d{1,3})\s*(?:<[^>]*>\s*){0,3}%/]){const m=re.exec(h);if(m&&+m[1]<=100)return+m[1];}return null;};
export const zeit=(d=new Date())=>{const o=Object.fromEntries(new Intl.DateTimeFormat("en-CA",{timeZone:"Europe/Berlin",year:"numeric",month:"2-digit",day:"2-digit",hour:"2-digit",hourCycle:"h23"}).formatToParts(d).map(x=>[x.type,x.value])),t=o.year+"-"+o.month+"-"+o.day;return{tag:t,h:+o.hour,wd:new Date(t+"T00:00:00Z").getUTCDay()};};
export function dazu(g,v,z){const d=g.d[z.wd]||(g.d[z.wd]={}),c=d[z.h],frei=FREI.includes(z.tag.slice(5));
  if(frei){if(!c)d[z.h]=[v,0];else if(!c[1])c[0]=Math.round((c[0]+v)/2*10)/10;}
  else if(!c||!c[1])d[z.h]=[v,1];else{const n=Math.min(c[1],15);d[z.h]=[Math.round((c[0]*n+v)/(n+1)*10)/10,c[1]+1];}
  g.at=Date.now();return g;}
if(process.argv[1]&&import.meta.url===new URL("file://"+process.argv[1]).href){
  const f=process.argv[2];let g={v:1,d:{}};try{const o=JSON.parse(fs.readFileSync(f,"utf8"));if(o&&o.d)g=o;}catch{}
  let v=null;try{const r=await fetch(URL_,{signal:AbortSignal.timeout(20000),headers:{"User-Agent":"PocketLifeCoach (private Auslastungskurve)"}});v=r.ok?lesen(await r.text()):null;if(!r.ok)console.log("Antwort",r.status);}catch(e){console.log("Nicht erreichbar:",e.name);}
  if(v===null){console.log("Kein Wert.");process.exit(0);}
  const z=zeit();dazu(g,v,z);fs.writeFileSync(f,JSON.stringify(g)+"\n");console.log("Gemessen:",v,"% am",z.tag,"um",z.h,"Uhr");}
