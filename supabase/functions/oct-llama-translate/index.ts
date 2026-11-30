import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.4";
import { translate,isLang,ambiguous,type Lang } from "./translate.ts";
const url=Deno.env.get("SUPABASE_URL")!, key=Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, anon=Deno.env.get("SUPABASE_ANON_KEY")!;
const account=(Deno.env.get("CLOUDFLARE_ACCOUNT_ID")||"").trim(), token=(Deno.env.get("CLOUDFLARE_API_TOKEN")||"").trim();
const db=createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false}});
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i, numerical=/^\d{1,19}$/;
const fields="id,role,content,attachment_name,translation_pt,translation_language,translation_checked_at";
const origin="https://admin.orlandocustomtees.com";
const cutoff=()=>new Date(Date.now()-120000).toISOString();
async function reserve(){
 const {data,error}=await db.rpc("oct_llama_reserve_translation");if(error||!data)throw Error("limit");
}
async function incoming(row:any,hint:Lang){
 if(row.translation_language)return row;
 if(row.role!=="user"||row.attachment_name)return null;
 const {data:claimed,error}=await db.from("oct_llama_messages").update({translation_checked_at:new Date().toISOString()}).eq("id",row.id).eq("role","user").is("translation_language",null).or("translation_checked_at.is.null,translation_checked_at.lt."+cutoff()).select(fields).maybeSingle();
 if(error||!claimed)return null;
 try{
  const result=ambiguous(row.content)?{language:hint,text:row.content}:await (async()=>{await reserve();return translate(row.content,"detect_pt",account,token,fetch,hint);})();
  const {data:updated,error:e}=await db.from("oct_llama_messages").update({translation_language:result.language,translation_pt:result.text}).eq("id",row.id).eq("role","user").is("translation_language",null).select(fields).maybeSingle();
  if(e)throw e;return updated;
 }catch{console.warn("OCT incoming translation unavailable");return null;}
}
Deno.serve(async req=>{
 const headers={"Access-Control-Allow-Origin":origin,"Access-Control-Allow-Headers":"authorization, apikey, content-type, x-client-info","Access-Control-Allow-Methods":"POST, OPTIONS","Content-Type":"application/json","Vary":"Origin"};
 const out=(v:unknown,status=200)=>new Response(JSON.stringify(v),{status,headers});
 if(req.headers.get("origin")!==origin)return out({error:"Origin not allowed"},403);
 if(req.method==="OPTIONS")return new Response(null,{status:204,headers});
 if(req.method!=="POST")return out({error:"Method not allowed"},405);
 try{
  const auth=req.headers.get("authorization")||"";
  if(!auth.startsWith("Bearer "))return out({error:"Sign-in required"},401);
  const admin=createClient(url,anon,{global:{headers:{Authorization:auth}},auth:{persistSession:false,autoRefreshToken:false}});
  const {data:user,error:ue}=await admin.auth.getUser(auth.slice(7));
  if(ue||!user.user)return out({error:"Sign-in required"},401);
  const raw=await req.text();if(raw.length>9000)return out({error:"Too large"},413);
  const body=JSON.parse(raw),id=String(body.conversation_id||"");
  if(!uuid.test(id))return out({error:"Invalid conversation"},400);
  // Existing conversation SELECT policy verifies admin membership before using service credentials.
  const {data:c,error:ce}=await admin.from("oct_llama_conversations").select("id,status,language,agent_accepted_at").eq("id",id).maybeSingle();
  if(ce||!c)return out({error:"Not authorized"},403);
  if(body.type==="incoming"){
   const ids=(Array.isArray(body.ids)?body.ids:[]).map(String).filter(x=>numerical.test(x)).slice(0,2);
   if(!ids.length)return out({ok:true,count:0});
   const {data:rows,error}=await db.from("oct_llama_messages").select(fields).eq("conversation_id",id).eq("role","user").in("id",ids);
   if(error)throw error;
   const hint:Lang=isLang(c.language)?c.language:"en";
   const results=await Promise.all((rows||[]).map(row=>incoming(row,hint)));
   return out({ok:true,count:results.filter(Boolean).length});
  }
  if(body.type==="send"){
   const text=String(body.text||"").trim(),request=String(body.request_id||"");
   if(!text||text.length>2500||!uuid.test(request))return out({error:"Invalid message"},400);
   const {data:existing,error:ee}=await db.from("oct_llama_messages").select("id").eq("conversation_id",id).eq("translation_request_id",request).maybeSingle();
   if(ee)throw ee;if(existing)return out({ok:true,id:existing.id});
   if(c.status!=="human"||!c.agent_accepted_at)return out({error:"Conversation closed"},409);
   const {data:recent,error:le}=await db.from("oct_llama_messages").select(fields).eq("conversation_id",id).eq("role","user").is("attachment_name",null).order("id",{ascending:false}).limit(20);
   if(le)throw le;
   let language:Lang=isLang(c.language)?c.language:"en";
   const last=(recent||[]).find(row=>!ambiguous(row.content));
   if(last){
    const localized=last.translation_language?last:await incoming(last,language);
    if(!localized||!isLang(localized.translation_language))return out({error:"Customer language pending; retry shortly"},409);
    language=localized.translation_language;
   }
   let delivered=text;
   if(language!=="pt"){
    await reserve();
    delivered=(await translate(text,language,account,token)).text;
   }
   if(delivered.length>2500)return out({error:"Translation too long; shorten your reply"},400);
   const {data:saved,error:se}=await db.rpc("oct_llama_send_translated_staff",{p_conversation:id,p_request:request,p_content:delivered,p_portuguese:text,p_language:language});
   if(se||saved?.error)return out({error:"Conversation changed; message not sent"},409);
   return out({ok:true,id:saved.id});
  }
  return out({error:"Invalid action"},400);
 }catch{console.warn("OCT translation request unavailable");return out({error:"Translation unavailable; message not sent"},503);}
});
