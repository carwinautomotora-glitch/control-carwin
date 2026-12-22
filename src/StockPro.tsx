import {useState,useEffect,useMemo,useId} from 'react'
import {Search,ChevronDown,CarFront} from 'lucide-react'
import logos from './logos'
import {blocks} from './catalog'
import './stock-pro.css'
export const norm=(s:string)=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim()
const key=(s:string)=>norm(s).replace(/[^a-z0-9]/g,'')
const names=Object.keys(blocks).sort((a,b)=>b.length-a.length)
const alt:Record<string,string[]>={'Volkswagen':['VW'],'GWM':['Great Wall'],'Kia':['Kia Motors'],'Mercedes-Benz':['Mercedes Benz','Mercedes'],'Dongfeng':['DFM','Dong Feng'],'GAC':['GAC Motor'],'DS':['DS Automobiles'],'ZX Auto':['ZX'],'Lynk & Co':['Lynk Co']}
type Entry=[string,string[],string[],string]
type Models=Record<string,Record<string,Entry[]>>
type S={b:string,m:string,y:string,v:string,fields:string[],source:string,edits:number[]}
const blank=()=>({v:'',fields:Array(6).fill(''),source:'',edits:[] as number[]})
const labels=['Combustible','Transmisión','Cilindrada (cc)','Tracción','Carrocería','Puertas']
const options=[['Bencina','Diésel','Eléctrico','Híbrido','Híbrido enchufable'],['Mecánica','Automática','CVT','DCT','Automatizada'],[],['4x2 (2WD)','4x4 (AWD)','4WD','Delantera','Trasera'],['SUV','Sedán','Hatchback','Camioneta','Coupé','Cabriolet','Van','Furgón'],['2','3','4','5','6']]
const links=names.flatMap(b=>[b,...(alt[b]||[])].map(n=>[n,b])).sort((a,b)=>b[0].length-a[0].length)
function parse(name:string):S{
 let s=norm(name),pair=links.find(([n])=>s===norm(n)||s.startsWith(norm(n)+' '))
 return {b:pair?.[1]||'',m:name.slice(pair?.[0].length||0).trim(),y:'',...blank()}
}
const cache=new Map<string,Promise<Models>>()
async function decode(b:string):Promise<Models>{
 const bytes=Uint8Array.from(atob(blocks[b]),c=>c.charCodeAt(0))
 return new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).json()
}
function catalog(b:string){
 if(!cache.has(b)){if(cache.size>=4)cache.delete(cache.keys().next().value!);cache.set(b,decode(b))}
 return cache.get(b)!
}
export function Identity({name}:{name:string}){
 const [failed,fail]=useState(''),b=parse(name).b,url=logos[b]
 return <span className="sp-name">{url&&url!==failed?<i><img src={url} alt="" width="28" height="28" onError={()=>fail(url)}/></i>:null}<span>{name||'Sin identificar'}</span></span>
}
const source=(s:S)=>s.source+(s.edits.length?' · datos editados':'')
export function Specs({value:s}:{value?:S}){
 return s?<div className="tech"><p>{s.y||'Año pendiente'} · {source(s)||'Ingreso manual'}</p><dl>{labels.map((l,i)=><div key={l}><dt>{l}</dt><dd>{s.fields[i]||'—'}</dd></div>)}</dl></div>:null
}
export function BrandFields({value,rows,change,selection}:{value:string,rows:{model:string}[],change:(n:string,s:S)=>void,selection?:S}){
 const [p,set]=useState<S>(()=>selection||parse(value)),{b,m,y,v}=p
 const [open,show]=useState(!b),[q,search]=useState(''),[loaded,load]=useState<{b:string,data:Models}|null>(null),[error,warn]=useState(false),id=useId()
 useEffect(()=>{let active=true;warn(false)
 if(Object.prototype.hasOwnProperty.call(blocks,b))catalog(b).then(data=>{if(active)load({b,data})}).catch(()=>{if(active)warn(true)})
 return ()=>{active=false}},[b])
 const data=loaded?.b===b?loaded.data:null
 const models=useMemo(()=>Object.keys(data||{}).sort((a,b)=>a.localeCompare(b,'es',{numeric:true})),[data])
 const model=m?(models.find(t=>key(t)===key(m))||''):''
 const years=Object.keys(data?.[model]||{}).sort().reverse()
 const versions:Entry[]=years.includes(y)?data![model][y]:[]
 useEffect(()=>{
 if(!data||selection||!value||p.y||p.v||!m||p.edits.length)return
 const prefix=[...models].sort((a,b)=>b.length-a.length).find(t=>norm(m).startsWith(norm(t)+' '))
 if(prefix)set(old=>({...old,m:prefix,v:old.m.slice(prefix.length).trim()}))
 },[data])
 const sorted=useMemo(()=>{let count=new Map<string,number>()
 for(let r of rows){const brand=parse(r.model).b;count.set(brand,1+(count.get(brand)||0))}
 return [...names].sort((a,b)=>(count.get(b)||0)-(count.get(a)||0)||a.localeCompare(b,'es'))},[rows])
 const match=(name:string)=>[name,...(alt[name]||[])].some(t=>key(t).includes(key(q)))
 const results=sorted.filter(match)
 function update(next:S){set(next);change([next.b,next.m,next.v].map(s=>s.trim()).filter(Boolean).join(' '),next)}
 function choose(k:string){if(k!==b)update({b:k,m:b?'':m,y:'',...blank()});search('');show(false)}
 function selectModel(t:string){if(t!==m)update({...p,m:t,y:'',...blank()})}
 function selectYear(t:string){if(t!==y)update({...p,y:t,...blank()})}
 function selectVersion(t:string){
 const e=versions.find(r=>norm(r[0])===norm(t))
 if(t===v&&p.source)return
 if(!e){update({...p,...(p.source?blank():{}),v:t});return}
 update({...p,...blank(),m:model,v:e[0],fields:[...e[1]],source:e[3]==='Toyota Chile'?e[3]:'SII '+e[3]+' · '+e[2].slice(0,2).join(' / ')+(e[2].length>2?' y '+(e[2].length-2)+' más':'')})}
 const choices=!m||!model?models.filter(t=>key(t).includes(key(m))):!y||!years.includes(y)?years.filter(t=>t.includes(y)):!p.source?versions.map(r=>r[0]).filter(t=>norm(t).includes(norm(v))):[]
 const pick=!model?selectModel:!years.includes(y)?selectYear:selectVersion
 const known=Object.prototype.hasOwnProperty.call(blocks,b)
 return <div className="sp-fields">
 {open?<><div className="sp-line"><b>{q?results.length+' marcas':'Marcas · frecuentes primero'}</b>{b&&<button type="button" onClick={()=>{show(false);search('')}}>Volver a {b}</button>}</div>
 <label className="sp-search"><Search size={17}/><input autoComplete="off" aria-label="Buscar marca" placeholder="Buscar marca" value={q} onChange={e=>search(e.target.value)} onKeyDown={e=>{if(e.key==='Enter'){e.preventDefault();if(results.length)choose(results.find(k=>key(k)===key(q))||results[0]);else if(q.trim())choose(q.trim())}}}/></label>
 <div className="sp-options" key={q}>{results.map(k=><button type="button" key={k} onClick={()=>choose(k)}><Identity name={k}/></button>)}
 {q.trim()&&!results.some(k=>[k,...(alt[k]||[])].some(a=>key(a)===key(q)))&&<button type="button" onClick={()=>choose(q.trim())}>+ Usar «{q.trim()}»</button>}</div>
 </>:<button type="button" className="sp-picked" onClick={()=>show(true)}><Identity name={b}/><small>Cambiar <ChevronDown size={15}/></small></button>}
 {!open&&<><div className="sp-pair sp-my">
 <label className="field"><span>Modelo</span><input autoComplete="off" list={id+'m'} value={m} placeholder="Elegir o escribir" onChange={e=>selectModel(e.target.value)}/></label>
 <label className="field"><span>Año</span><input list={id+'y'} maxLength={4} autoComplete="off" inputMode="numeric" placeholder="AAAA" value={y} onChange={e=>selectYear(e.target.value.replace(/\D/g,'').slice(0,4))}/></label>
 </div>
 <label className="field"><span>Versión{versions.length?' · '+versions.length+' opciones':''}</span><input aria-label="Versión" list={id+'v'} autoComplete="off" value={v} placeholder="Elegir o escribir versión" onChange={e=>selectVersion(e.target.value)}/></label>
 {[models,years,versions.map(r=>r[0])].map((a,i)=><datalist key={i} id={id+'myv'[i]}>{a.map(t=><option key={t} value={t}/>)}</datalist>)}
 {choices.length>0&&<div className="suggest sp-list" key={m+y+v}>{choices.map(t=><button type="button" onClick={()=>pick(t)} key={t}>{t}</button>)}</div>}
 <div className="sp-info" role="status">{error?'Catálogo no disponible. Puedes ingresar los datos a mano.':known&&!data?'Cargando modelos…':p.source?source(p)+' · Revisa los datos sugeridos':!known||!models.length?'Ingreso manual':!model?'Elige un modelo o escríbelo.':!years.length?'Modelo sin años verificados. Completa la ficha manualmente.':!y?'Elige el año para ver las versiones.':!versions.length?'Sin datos confirmados para este año. Puedes completarlos.':'Selecciona una versión para autocompletar.'}</div>
 <details open={!!p.source||!!v||!!y} className="sp-tech"><summary>Ficha técnica · editable</summary><div className="sp-pair">{labels.map((l,i)=><label className="field" key={l}><span>{l}</span><input autoComplete="off" list={id+'f'+i} inputMode={i===2||i===5?'numeric':'text'} value={p.fields[i]} placeholder={i===2&&p.fields[0]==='Eléctrico'?'No aplica':'Sin dato'} onChange={e=>{const fields=[...p.fields];fields[i]=e.target.value;update({...p,fields,edits:Array.from(new Set([...p.edits,i]))})}}/><datalist id={id+'f'+i}>{options[i].map(t=><option key={t} value={t}/>)}</datalist></label>)}</div></details>
 </>}
 </div>
}