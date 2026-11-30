import {createClient} from "https://esm.sh/@supabase/supabase-js@2.49.4";
const url=Deno.env.get("SUPABASE_URL")!, key=Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const account=(Deno.env.get("CLOUDFLARE_ACCOUNT_ID")||"").trim(),token=(Deno.env.get("CLOUDFLARE_API_TOKEN")||"").trim();
const db=createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false}});
const origins=new Set(["https://orlandocustomtees.com","https://www.orlandocustomtees.com"]);
const maxBytes=44+26*16000*2;
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
async function hash(s:string){return Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(s)))).map(x=>x.toString(16).padStart(2,"0")).join("");}
async function readLimited(req:Request){
 if(Number(req.headers.get("content-length")||0)>maxBytes)throw Error("size");
 const reader=req.body?.getReader();if(!reader)throw Error("size");
 const chunks:Uint8Array[]=[];let count=0;
 while(true){const {done,value}=await reader.read();if(done)break;count+=value.length;if(count>maxBytes){await reader.cancel();throw Error("size");}chunks.push(value);}
 const bytes=new Uint8Array(count);let offset=0;for(const c of chunks){bytes.set(c,offset);offset+=c.length;}return bytes;
}
function duration(b:Uint8Array){
 if(b.length<44||b.length>maxBytes)return 0;
 const d=new DataView(b.buffer,b.byteOffset,b.byteLength),str=(offset:number)=>String.fromCharCode(...b.subarray(offset,offset+4));
 if(str(0)!=="RIFF"||str(8)!=="WAVE"||str(12)!=="fmt "||str(36)!=="data"||d.getUint32(4,true)!==b.length-8||d.getUint32(16,true)!==16||d.getUint16(20,true)!==1||d.getUint16(22,true)!==1||d.getUint32(24,true)!==16000||d.getUint32(28,true)!==32000||d.getUint16(32,true)!==2||d.getUint16(34,true)!==16||d.getUint32(40,true)!==b.length-44||(b.length-44)%2)return 0;
 return (b.length-44)/32000;
}
function base64(b:Uint8Array){let binary="";for(let i=0;i<b.length;i+=16384)binary+=String.fromCharCode(...b.subarray(i,i+16384));return btoa(binary);}
Deno.serve(async req=>{
 const origin=req.headers.get("origin")||"",headers={"Access-Control-Allow-Origin":origins.has(origin)?origin:"https://orlandocustomtees.com","Access-Control-Allow-Headers":"authorization, apikey, content-type, x-client-info, x-oct-session, x-oct-language","Access-Control-Allow-Methods":"POST, OPTIONS","Content-Type":"application/json","Vary":"Origin","Cache-Control":"no-store"};
 const out=(v:unknown,status=200)=>new Response(JSON.stringify(v),{status,headers});
 if(!origins.has(origin))return out({error:"Origin not allowed"},403);
 if(req.method==="OPTIONS")return new Response(null,{status:204,headers});
 if(req.method!=="POST")return out({error:"Method not allowed"},405);
 try{
  const session=req.headers.get("x-oct-session")||"",language=req.headers.get("x-oct-language")||"en";
  if(!uuid.test(session)||!["en","pt","es"].includes(language)||!(req.headers.get("content-type")||"").toLowerCase().startsWith("audio/wav"))return out({error:"Invalid audio session"},400);
  if(!/^[a-f0-9]{32}$/i.test(account)||!token)return out({error:"Voice unavailable"},503);
  let bytes:Uint8Array;try{bytes=await readLimited(req);}catch{return out({error:"Audio too large"},413);}
  const seconds=duration(bytes);if(seconds<0.25||seconds>26)return out({error:"Invalid audio"},400);
  const ip=await hash(key+"|voice|"+(req.headers.get("x-forwarded-for")||"unknown").split(",")[0].trim().slice(0,80)+"|"+new Date().toISOString().slice(0,10));
  const {data:reservation,error}=await db.rpc("oct_llama_reserve_voice",{p_hash:await hash(session),p_ip:ip,p_seconds:seconds});
  if(error)throw error;
  if(!reservation?.ok)return out({error:reservation?.error==="limit"?"Voice limit reached":"Open chat required"},reservation?.error==="limit"?429:409);
  const response=await fetch("https://api.cloudflare.com/client/v4/accounts/"+account+"/ai/run/@cf/openai/whisper-large-v3-turbo",{method:"POST",headers:{Authorization:"Bearer "+token,"Content-Type":"application/json"},signal:AbortSignal.timeout(22000),body:JSON.stringify({audio:base64(bytes),task:"transcribe",language,vad_filter:true,condition_on_previous_text:false})});
  const data=await response.json().catch(()=>null);
  if(!response.ok||data?.success!==true){console.warn("OCT voice provider status="+response.status);return out({error:"Voice unavailable"},response.status===429?429:503);}
  const text=typeof data.result?.text==="string"?data.result.text.trim():"";
  if(!text||text.length>1000)return out({error:"No clear speech; please retry"},422);
  return out({text,language});
 }catch{console.warn("OCT voice unavailable");return out({error:"Voice unavailable"},503);}
});
