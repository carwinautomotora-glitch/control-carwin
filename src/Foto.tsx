import {useState,useEffect} from 'react'
import {CarFront} from 'lucide-react'
import {supabase} from './lib/supabase'
export async function miniatura(photo:File){
 const bmp=await createImageBitmap(photo)
 try{
 const ratio=Math.min(1,288/bmp.width,216/bmp.height)
 const canvas=document.createElement('canvas')
 canvas.width=Math.max(1,Math.round(bmp.width*ratio));canvas.height=Math.max(1,Math.round(bmp.height*ratio))
 const ctx=canvas.getContext('2d')!
 ctx.imageSmoothingQuality='high';ctx.drawImage(bmp,0,0,canvas.width,canvas.height)
 const blob=await new Promise<Blob|null>(resolve=>canvas.toBlob(resolve,'image/webp',.84))
 if(!blob||blob.type!=='image/webp')throw Error('No se pudo preparar la miniatura en este navegador.')
 return new File([blob],'mini.webp',{type:blob.type})
 }finally{bmp.close()}
}
export function Preview({photo}:{photo:File}){
 const [url,set]=useState('')
 useEffect(()=>{const u=URL.createObjectURL(photo);set(u);return()=>URL.revokeObjectURL(u)},[photo])
 return url?<img alt="Vista previa de la fotografía principal" src={url} style={{width:140,height:96,objectFit:'contain'}}/>:null
}
export function VehiclePhoto({path,large=false,thumb}:{path?:string|null,large?:boolean,thumb?:string|null}){
 const [url,set]=useState('')
 const [bad,fail]=useState('')
 const src=thumb&&thumb!==bad?thumb:path
 useEffect(()=>{let on=true;set('')
 if(!src||src===bad)return
 const load=async()=>{const {data}=await supabase.storage.from('carwin-vehicle-photos').createSignedUrl(src,900);if(on)set(data?.signedUrl||'')}
 const retry=()=>{if(navigator.onLine && !document.hidden)void load()};
 window.addEventListener('online',retry);document.addEventListener('visibilitychange',retry);
 load();const t=setInterval(load,720000);return()=>{on=false;clearInterval(t);window.removeEventListener('online',retry);document.removeEventListener('visibilitychange',retry)}
 },[src,bad])
 return <div className={'vehicle-avatar cw-photo '+(url?(large?'big':'small'):'empty')}>{url?<img loading="lazy" decoding="async" src={url} alt="Fotografía principal del vehículo" onError={()=>{if(src===path)set('');else fail(src||'')}}/>:<CarFront size={18} aria-hidden/>}</div>
}