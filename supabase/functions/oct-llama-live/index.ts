const origins = new Set(["https://orlandocustomtees.com","https://www.orlandocustomtees.com"]);
const model = "models/gemini-3.1-flash-live-preview";
const hash = async (v:string) => Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(v)))).map(b=>b.toString(16).padStart(2,"0")).join("");
const service = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";
const db = Deno.env.get("SUPABASE_URL") || "";
async function rpc(name:string,body:object) {
 const r=await fetch(db+"/rest/v1/rpc/"+name,{method:"POST",headers:{apikey:service,Authorization:"Bearer "+service,"Content-Type":"application/json"},body:JSON.stringify(body)});
 if(!r.ok)throw Error("database");
 return await r.json();
}
function setup(lang:string) {
 const language=({en:"English",pt:"Brazilian Portuguese",es:"Spanish"} as Record<string,string>)[lang];
 return {model,generationConfig:{responseModalities:["AUDIO"],speechConfig:{voiceConfig:{prebuiltVoiceConfig:{voiceName:"Puck"}}}},systemInstruction:{parts:[{text:"You are Sr. Lhama, the friendly AI voice assistant of Orlando Custom Tees in Orlando, Florida. Begin naturally in "+language+" and match the caller’s language if they switch between English, Brazilian Portuguese and Spanish. Introduce yourself as an AI assistant, never a real person. This is an anonymous public product-information call for adults. Never ask for or repeat names, emails, phones, addresses, order IDs, payment details or any other personal or confidential information. If the caller begins sharing such information, politely ask them to stop and offer to transfer them to the secure quote form or human chat using route_customer. Answer questions directly, in short conversational sentences, ask one general question at a time; qualify only nonpersonal general product needs: apparel type, approximate quantity, colors, sizes and artwork availability, never ask for names or personal event details. Orlando Custom Tees offers custom DTF full-color T-shirts, polos, performance shirts, hoodies, uniforms. Typical minimum 12, normal production 7–10 working days after art approval and payment; rush may be available subject to team review, transport separate, prepaid orders. Recommend Gildan 64000 for everyday cotton, Next Level 6210 for soft blended tees, Team 365 TT11/TT11L for performance, TT21 polo for professional uniforms. Never guarantee prices, inventory, tax, shipping or dates. Direct specific quotes, purchases, order status, private details and uncertainty to the website quote form or human chat. Use route_customer when ready or if user requests it. No external tools, no web search. Do not request identity or collect personal data."}]},tools:[{functionDeclarations:[{name:"route_customer",description:"Offer a secure next step when the caller wants a quote, human assistance, or needs to provide personal info. Do not include any caller data.",parameters:{type:"OBJECT",properties:{destination:{type:"STRING",enum:["quote","human"]}},required:["destination"]}}]}]};
}
Deno.serve(async req=>{
 const origin=req.headers.get("origin")||"";
 const headers={"Access-Control-Allow-Origin": origins.has(origin)?origin:"https://orlandocustomtees.com","Access-Control-Allow-Headers":"authorization, apikey, content-type","Access-Control-Allow-Methods":"POST, OPTIONS","Content-Type":"application/json","Cache-Control":"no-store","Vary":"Origin"};
 const out=(data:object,status=200)=>new Response(JSON.stringify(data),{status,headers});
 if(req.method==="OPTIONS")return new Response(null,{status:204,headers});
 if(req.method!=="POST"||!origins.has(origin))return out({error:"forbidden"},403);
 try {
  const b=await req.json();
  if(b.type==="finish"){
   if(typeof b.call!=="string"||!/^[a-f0-9-]{36}$/.test(b.call))return out({error:"invalid"},400);
   return out({ok:await rpc("oct_llama_finish_live",{p_hash:await hash(b.call),p_duration:Math.round(Number(b.duration)||0),p_route:String(b.route||"ended")})});
  }
  if(b.type!=="start"||b.consent!==true||b.adult!==true||b.us!==true||!["en","pt","es"].includes(b.language))return out({error:"consent"},400);
  const country=req.headers.get("cf-ipcountry")||req.headers.get("x-vercel-ip-country");
  if(country&&country!=="US"&&country!=="XX")return out({error:"region"},403);
  const key=Deno.env.get("GEMINI_API_KEY");
  if(!key)return out({error:"not_configured"},503);
  const ip=(req.headers.get("cf-connecting-ip")||req.headers.get("x-forwarded-for")||"unknown").split(",")[0].trim();
  const call=crypto.randomUUID(),callHash=await hash(call);
  const reserved=await rpc("oct_llama_reserve_live",{p_hash:callHash,p_lang:b.language,p_ip:await hash("oct-live:"+ip)});
  if(!reserved)return out({error:"limit"},429);
  const config=setup(b.language), now=Date.now();
  const body={uses:1,expireTime:new Date(now+210000).toISOString(),newSessionExpireTime:new Date(now+60000).toISOString(),bidiGenerateContentSetup:config};
  let version="v1beta";
  const issue=()=>fetch("https://generativelanguage.googleapis.com/"+version+"/auth_tokens",{method:"POST",headers:{"x-goog-api-key":key,"Content-Type":"application/json"},body:JSON.stringify(body),signal:AbortSignal.timeout(15000)});
  let r=await issue();
  if(r.status===404){version="v1alpha";r=await issue();}
  const result=await r.json().catch(()=>({}));
  if(!r.ok||typeof result.name!=="string"){
   console.warn("Gemini token request status",r.status, result.error?.status||"unknown",String(result.error?.message||"").replace(/AIza[\w-]+/g,"[redacted]").slice(0,300));
   await rpc("oct_llama_finish_live",{p_hash:callHash,p_duration:0,p_route:"unavailable"});
   return out({error:"provider",providerStatus:r.status,providerReason:result.error?.status},503);
  }
  return out({token:result.name,setup:config,version,call,limit:180});
 }catch(e){console.warn("Live call start/finish failed",e instanceof Error?e.message:"unknown");return out({error:"unavailable"},503);}
});
