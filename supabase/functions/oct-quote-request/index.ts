import { customSelection, getQuoteStyle, printableSide, type Selection } from "../_shared/custom-quote.ts";
import { OCTProduction } from "./production-calendar.js";
import { customerEmail, quoteWelcome } from "./customer-email.ts";
import { createClient } from "npm:@supabase/supabase-js@2.95.0";
import { websitePaymentFollowup } from "./checkout-followup.ts";
import {
 CheckoutInputError, checkCheckoutArtwork, checkStandardCheckout, checkoutContext, checkoutInputs,
 checkoutMethod, checkoutSettings, checkoutStatus, checkoutTax, finalizedPricing, formattedCheckoutAddress,
 isCheckoutKey, verifyDisplayedAmount
} from "./website-checkout.ts";
const origins=new Set(["https://sr-lhama.github.io","https://orlandocustomtees.com","https://www.orlandocustomtees.com"]);
const cors=(origin:string|null)=>({"Access-Control-Allow-Origin":origin&&origins.has(origin)?origin:"https://sr-lhama.github.io","Vary":"Origin","Access-Control-Allow-Headers":"content-type,apikey,authorization,x-client-info","Access-Control-Allow-Methods":"POST, OPTIONS"});
const response=(status:number,body:unknown,origin:string|null)=>new Response(JSON.stringify(body),{status,headers:{"Content-Type":"application/json","Cache-Control":"no-store",...cors(origin)}});
function field(form:FormData,name:string,max=500){const v=form.get(name);return typeof v==="string"?v.trim().slice(0,max):""}
function validEmail(v:string){return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)&&v.length<=190}
function safeFilename(v:string){return v.replace(/[^a-zA-Z0-9._-]/g,"_").slice(-90)||"artwork"}
async function ipHash(req:Request,secret:string){
 const ip=req.headers.get("cf-connecting-ip")||req.headers.get("x-forwarded-for")?.split(",")[0]?.trim()||"unknown";
 const key=await crypto.subtle.importKey("raw",new TextEncoder().encode(secret),{name:"HMAC",hash:"SHA-256"},false,["sign"]);
 const out=new Uint8Array(await crypto.subtle.sign("HMAC",key,new TextEncoder().encode(ip)));
 return Array.from(out).map(x=>x.toString(16).padStart(2,"0")).join("");
}


function htmlEscape(v:unknown){return String(v??"").replace(/[&<>"']/g,k=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[k]!))}
const OCT_ADMIN_EMAILS=["fabio@orlandocustomtees.com","orlandotshirt@gmail.com"];
function octEmailWrap(label:string,title:string,preheader:string,content:string){
 return customerEmail({label,title,preheader,content});
}
function octRows(rows:[string,unknown][]){
 return '<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="border-collapse:collapse;width:100%">'+rows.map(([k,v])=>'<tr><td style="padding:10px 8px;border-bottom:1px solid #e7edf4;color:#718196;font-size:13px;vertical-align:top;width:37%">'+htmlEscape(k)+'</td><td style="padding:10px 8px;border-bottom:1px solid #e7edf4;color:#1a2d45;font-size:13px;line-height:1.5;font-weight:bold;vertical-align:top">'+htmlEscape(v||"—")+'</td></tr>').join("")+'</table>';
}
async function octSendEmail(to:string[],subject:string,html:string){
 const key=Deno.env.get("RESEND_API_KEY");
 if(!key)return {sent:false,reason:"RESEND_API_KEY is not configured"};
 try{
  const r=await fetch("https://api.resend.com/emails",{method:"POST",headers:{"Authorization":"Bearer "+key,"Content-Type":"application/json"},
   body:JSON.stringify({from:"Orlando Custom Tees <info@orlandocustomtees.com>",to,reply_to:"order@orlandocustomtees.com",subject,html})});
  if(!r.ok){console.error("Resend message rejected",r.status,(await r.text()).slice(0,400));return {sent:false,reason:"Provider returned "+r.status}}
  return {sent:true};
 }catch(e){console.error("Resend email failed",e);return {sent:false,reason:"Mail provider unreachable"}}
}
async function octSendNewQuoteMail(input:{id:string;num:string;name:string;email:string;phone:string;company:string;product:string;color:string;qty:number;sizes:Record<string,number>;front:string;back:string;delivery:string;address:string;notes:string;files:string[];layoutSummary?:string;pricing?:any;production?:{mode:string;date:string|null;days:number|null;fee:number}}){
 const rows:[string,unknown][]=[
  ["Reference",input.num],["Garment",input.product],["Garment color",input.color],["Quantity",input.qty],
  ["Sizes",Object.entries(input.sizes).filter(([,v])=>v>0).map(([k,v])=>k+": "+v).join(" / ")],
  ...(input.layoutSummary?[["Artwork dimensions",input.layoutSummary.replaceAll("\n"," · ")] as [string,unknown]]:
   [["Front printing",input.front],["Back printing",input.back]] as [string,unknown][]),
  ["Delivery",input.delivery==="shipping"?"Shipping":"Local pickup"],
  ...(input.production?[["Production",input.production.mode==="rush"?"Rush · "+input.production.days+" working day(s)":input.production.mode==="manual"?"Team will confirm lead time":"Standard · 10 working days"] as [string,unknown],["Estimated production completion (not shipping)",input.production.date||"To be confirmed"] as [string,unknown],...(input.production.mode==="rush"?[["Rush fee (per order)","$"+input.production.fee.toFixed(2)] as [string,unknown]]:[])]:[]),
  ...(input.delivery==="shipping"?[["Shipping address",input.address] as [string,unknown]]:[]),
  ...(input.pricing?[["Estimated apparel subtotal",input.pricing.apparel_subtotal===null?"Team will confirm":money(input.pricing.apparel_subtotal)],["Custom artwork",money(input.pricing.artwork_fee)],["Rush fee",money(input.pricing.rush_fee)],["Estimated sales tax (reference)",input.pricing.tax===null?"Team will confirm":money(input.pricing.tax)],["Estimated shipping",input.pricing.shipping===null?"Team will confirm":money(input.pricing.shipping)],["Estimated total",input.pricing.total===null?"Team will confirm":money(input.pricing.total)]] as [string,unknown][]:[]),
  ["Original artwork",input.layoutSummary?input.files.length+" artwork file"+(input.files.length===1?"":"s"):
   input.files.map(f=>f==="frontArtwork"?"Front artwork":"Back artwork").join(" and ")||"No uploaded files"]
 ];
 const customerHtml=quoteWelcome(input.name,input.num,octRows(rows));
 const adminHtml=octEmailWrap("NEW WEBSITE REQUEST · STAFF NOTICE","New custom apparel request",input.num+" · staff action needed",
  '<p style="font-size:14px;line-height:1.7;color:#435670">A new website request needs commercial review. The submitted artwork is available privately in the dashboard.</p>'+
  octRows([["Customer",input.name],["Company",input.company||"—"],["Email",input.email],["Phone",input.phone],...rows,["Notes",input.notes||"—"]])+
  '<p style="margin-top:22px"><a href="https://sr-lhama.github.io/oct-auth-preview/dashboard.html#inbox" style="background:#00a9df;padding:13px 22px;border-radius:9px;color:#ffffff;text-decoration:none;font-weight:bold">OPEN ADMIN DASHBOARD</a></p>');
 const customer=await octSendEmail([input.email],"We received your Orlando Custom Tees quote request · "+input.num,customerHtml);
 const admin=await octSendEmail(OCT_ADMIN_EMAILS,"OCT · New website request "+input.num,adminHtml);
 return{customer,admin};
}
const garmentStyles:Record<string,string>={"Gildan 64000 Softstyle":"64000","Next Level 6210 CVC":"6210","Team 365 TT11 Performance":"TT11","Team 365 TT11L Long Sleeve":"TT11L","Team 365 TT21 Polo":"TT21"};
const round=(n:number)=>Math.round((n+Number.EPSILON)*100)/100;
const money=(v:number)=>"$"+v.toFixed(2);
async function websitePricing(url:string,form:FormData,product:string,sizes:Record<string,number>,qty:number,shipping:boolean,rush:number,layout:Selection|null){
 const style=garmentStyles[product],color=field(form,"color",100),items=Object.entries(sizes).filter(([,qty])=>qty>0).map(([size,qty])=>({size,qty})),zip=field(form,"shipping_zip",10).slice(0,5);
 const anon=Deno.env.get("SUPABASE_ANON_KEY")||"";
 async function call(name:string,payload:unknown){try{const r=await fetch(url+"/functions/v1/"+name,{method:"POST",headers:{"Content-Type":"application/json",Origin:"https://orlandocustomtees.com",apikey:anon,Authorization:"Bearer "+anon},body:JSON.stringify(payload),signal:AbortSignal.timeout(30000)});return r.ok?await r.json():null}catch{return null}}
 const selected = layout ? {styleId:layout.styleId,colorCode:layout.colorCode,items:layout.items} : {style,color,items};
 const prints = layout ? {prints:layout.prints} : {front:field(form,"front",80),back:field(form,"back",80)};
 const [p,sh] = await Promise.all([
  (layout||style)&&qty<=500 ? call("oct-public-pricing",{...selected,...prints}) : null,
  shipping&&(layout||style)&&qty<=100 ? call("oct-public-shipping",{...selected,zip}) : null,
 ]);
 const valid=p?.currency==="USD"&&p.quantity===qty&&Number.isFinite(p.unitPrice)&&p.unitPrice>0&&Math.abs(p.subtotal-p.unitPrice*qty)<.011;
 const ship=shipping?(sh?.currency==="USD"&&sh.quantity===qty&&sh.destinationZIPCode===zip&&Number.isFinite(sh.amount)&&sh.amount>0?round(sh.amount):null):0;
 const artwork=field(form,"artwork_option",16)==="create"?25:0;
 const subtotal=valid?round(p.subtotal+rush+artwork):null,taxRate=6.5,tax=subtotal===null?null:round(subtotal*taxRate/100);
 return {unit_price:valid?round(p.unitPrice):null,apparel_subtotal:valid?round(p.subtotal):null,rush_fee:rush,artwork_fee:artwork,subtotal,tax_rate:taxRate,tax,shipping:ship,shipping_service:shipping&&ship!==null?"USPS Ground Advantage":null,shipping_zip:shipping?zip:null,total:subtotal!==null&&tax!==null&&ship!==null?round(subtotal+tax+ship):null,estimated:true};
}
// A customer preview is advisory. Commercial pricing still uses the full standardized area.
const DESIGN_AREAS:Record<string,Record<string,number[]>>={
 front:{"Full front":[12,12],"Upper chest":[12,4],"Right chest":[3.5,3.5],"Left chest":[3.5,3.5],"Lower left (front view)":[5,5],"Lower right (front view)":[5,5],"Vertical left (front view)":[3,12],"Vertical right (front view)":[3,12],"Lower front":[12,4],"Above pocket":[4,3],"Centered front":[8,8]},
 back:{"Center back":[11,11],"Top back":[12,4],"Vertical back right":[3,12],"Vertical back left":[3,12],"Lower back":[12,4],"Below collar":[4,2],"Small back":[6,6],"Compact square back":[10,10],"Medium square back":[10.5,10.5],"Medium back":[8,10],"Full back":[10,12]}
};
function validatedDesign(form:FormData,product:string,attachments:[string,File][]){
 const raw=form.get("design_studio");
 if(raw===null||raw==="")return {};
 if(typeof raw!=="string"||raw.length>4000)throw Error("Invalid customization");
 const input=JSON.parse(raw);if(!input||typeof input!=="object"||Array.isArray(input)||Object.keys(input).some(k=>!["front","back"].includes(k)))throw Error("Invalid customization");
 const out:Record<string,any>={};
 for(const side of ["front","back"]){
  if(!(side in input))continue;
  const d=input[side],pos=field(form,side,80),area=Object.hasOwn(DESIGN_AREAS[side],pos)?DESIGN_AREAS[side][pos]:null;
  if(!d||!area||d.position!==pos||d.product!==product||d.color!==field(form,"color",100)||/cap/i.test(product)||!attachments.some(([key,f])=>key===side+"Artwork"&&["image/png","image/jpeg"].includes(f.type)))throw Error("Customization does not match garment and original artwork");
  const nums=["x","y","scale","rotation","width","height","dpi"];
  if(nums.some(k=>typeof d[k]!=="number"||!Number.isFinite(d[k]))||d.x<0||d.x>1||d.y<0||d.y>1||d.width<=0||d.height<=0||d.scale<10||d.scale>100||Math.abs(d.rotation)>180||d.dpi<0||d.dpi>1000000)throw Error("Invalid artwork dimensions");
  const rad=d.rotation*Math.PI/180,c=Math.abs(Math.cos(rad)),s=Math.abs(Math.sin(rad)),bw=d.width*c+d.height*s,bh=d.width*s+d.height*c;
  // Floating-point tolerance only; never extend the chargeable area.
  if(bw>area[0]+.003||bh>area[1]+.003||d.x*area[0]-bw/2<-.003||d.x*area[0]+bw/2>area[0]+.003||d.y*area[1]-bh/2<-.003||d.y*area[1]+bh/2>area[1]+.003)throw Error("Artwork exceeds the print area");
  out[side]={product, color:d.color,position:pos,x:d.x,y:d.y,scale:d.scale,rotation:d.rotation,width:d.width,height:d.height,dpi:Math.floor(d.dpi),area_width:area[0],area_height:area[1]};
 }
 return out;
}

Deno.serve(async(req:Request)=>{
 const origin=req.headers.get("origin");
 if(req.method==="OPTIONS")return new Response(null,{status:204,headers:cors(origin)});
 if(req.method!=="POST")return response(405,{error:"Method not allowed"},origin);
 if(origin&&!origins.has(origin))return response(403,{error:"Invalid origin"},origin);
 const url=Deno.env.get("SUPABASE_URL")||"";
 const service=Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")||"";
 if(!url||!service)return response(500,{error:"Server not configured"},origin);
 const db=createClient(url,service,{auth:{persistSession:false,autoRefreshToken:false}});
 async function savedQuote(key:string){
  const result=await db.from("quote_requests").select("id,request_number,converted_estimate_id,checkout_method").eq("request_key",key).maybeSingle();
  if(result.error)throw result.error;
  return result.data;
 }
 async function receipt(row:{id:string;request_number:string;converted_estimate_id:string|null;checkout_method:"paypal"|"zelle"|null},finish:boolean,existing:boolean){
  let checkout=null;
  if(row.checkout_method){
   try{checkout=await checkoutStatus(db,url,service,row,finish);}
   catch{console.warn("Website checkout confirmation pending");checkout={pending:true,payment_method:row.checkout_method};}
  }
  return response(200,{request_id:row.request_number,existing,...(checkout?{checkout}:{})},origin);
 }
 if(req.headers.get("content-type")?.startsWith("application/json")){
  try{
   const raw=await req.text();
   if(raw.length>2400)return response(413,{error:"Request too large"},origin);
   const input=JSON.parse(raw);
   if(input?.action==="website-payment-followup"&&!origin){
    return await websitePaymentFollowup(db,req.headers.get("x-oct-job-token"),url,service);
   }
   if(input?.action==="checkout-context")return response(200,await checkoutContext(db,input),origin);
   if(input?.action==="checkout-status"&&isCheckoutKey(input.requestKey)){
    const row=await savedQuote(input.requestKey);
    if(!row||!row.checkout_method)return response(404,{error:"Checkout not found"},origin);
    return await receipt(row,input.finish===true,true);
   }
   return response(400,{error:"Invalid checkout action"},origin);
  }catch{return response(503,{error:"Checkout is temporarily unavailable"},origin);}
 }
 if(Number(req.headers.get("content-length")||0)>13*1024*1024)return response(413,{error:"Request too large"},origin);
 let form:FormData;try{form=await req.formData()}catch{return response(400,{error:"Invalid form submission"},origin)}
 if(field(form,"company_email",150))return response(200,{request_id:"RECEIVED"},origin);
 if(!["on","true","1"].includes(field(form,"consent",8)))return response(400,{error:"Consent is required"},origin);
 const name=field(form,"name",120),email=field(form,"email",190).toLowerCase(),phone=field(form,"phone",35),product=field(form,"product",120);
 if(!name||!validEmail(email)||!product)return response(400,{error:"Complete all required contact and product fields"},origin);
 let layout:Selection|null=null;
 const layoutField=form.get("custom_quote");
 if(layoutField!==null){
  if(typeof layoutField!=="string"||layoutField.length>6000)return response(400,{error:"Invalid artwork layout"},origin);
  try{layout=customSelection(JSON.parse(layoutField))}catch{return response(400,{error:"Invalid garment, sizes or artwork dimensions"},origin)}
 }
 const sizes:Record<string,number>=Object.create(null);let qty=0;
 if(layout){
  for(const item of layout.items){sizes[item.size]=item.qty;qty+=item.qty;}
 }else{
  const standardSizes = ["XS","S","M","L","XL","2XL","3XL","4XL"];
  for(const size of [...standardSizes,"5XL","6XL","One Size"]){
   const raw=field(form,"size-"+size,8);const n=Number(raw||0);
   if(!Number.isInteger(n)||n<0||n>1000)return response(400,{error:"Invalid size quantities"},origin);
   if(n > 0 || standardSizes.includes(size)) sizes[size]=n;
   qty+=n;
  }
 }
 if(qty<12||qty>5000)return response(400,{error:"The order requires at least 12 pieces"},origin);
 const requestedMode=field(form,"production_mode",16),requestedDate=field(form,"need_by",12);
 let production: {mode:string;date:string|null;days:number|null;fee:number}|undefined;
 if(requestedMode){
  if(!["standard","rush","manual"].includes(requestedMode))return response(400,{error:"Invalid production option."},origin);
  if(requestedMode==="rush"&&qty>100)return response(400,{error:"Rush production is available for up to 100 pieces. Our team will confirm the lead time for larger orders."},origin);
  if(requestedMode==="manual"&&qty<=100)return response(400,{error:"Choose a valid production option."},origin);
  const p=OCTProduction.plan(qty,requestedMode,requestedDate);
  if(p.error)return response(400,{error:"Choose a valid rush date from the next 1–5 working days, excluding Sundays and holidays."},origin);
  production={mode:p.mode!,date:p.date??null,days:p.days??null,fee:p.fee??0};
 }

 const shipping=field(form,"delivery",30)==="shipping";
 if(shipping){
  if(!field(form,"shipping_street",180)||!field(form,"shipping_city",90)||!/^[A-Z]{2}$/.test(field(form,"shipping_state",2))||!/^[0-9]{5}(-[0-9]{4})?$/.test(field(form,"shipping_zip",10))){
   return response(400,{error:"Complete the street, city, state and ZIP Code for shipping."},origin);
  }
 }
 if(!field(form,"color",100))return response(400,{error:"Select a garment color."},origin);
 if(!layout&&field(form,"front",80)==="None"&&field(form,"back",80)==="None")return response(400,{error:"Choose at least one print position."},origin);
 const attachments:[string,File][]=[];
 for(const fieldName of layout ? layout.prints.map((_,i)=>"customArtwork"+i) : ["frontArtwork","backArtwork"]){
  const v=form.get(fieldName);
  if(v instanceof File&&v.size>0){
   if(!["image/png","image/jpeg","application/pdf"].includes(v.type))return response(400,{error:"Artwork must be PNG, JPEG or PDF"},origin);
   if(layout && !["image/png","image/jpeg"].includes(v.type))return response(400,{error:"Artwork must be PNG or JPEG"},origin);
   attachments.push([fieldName,v]);
  }else if(layout)return response(400,{error:"The design is missing an artwork file"},origin);
 }
 if(attachments.reduce((n,x)=>n+x[1].size,0)>10*1024*1024)return response(400,{error:"Artwork exceeds 10MB combined"},origin);
 let designs:Record<string,any>;try{designs=layout?{}:validatedDesign(form,product,attachments)}catch{return response(400,{error:"The design is outside its selected print area or does not match the artwork. Reopen Design Studio and save again."},origin)}
 const pendingMethod=field(form,"checkout_method",12);
 const language=field(form,"checkout_language",2);
 const previews:[string,File][]=[];
 for(const side of ["front","back"]){
  const file=form.get(side+"Mockup");
  if(!(file instanceof File)||!file.size)continue;
  const original=attachments.find(([name])=>name===side+"Artwork")?.[1];
  const placement=field(form,side,80);
  const active=Object.hasOwn(DESIGN_AREAS[side],placement)||(side==="front"&&placement==="Both chest sides");
  if((!designs[side]&&!(pendingMethod&&active&&original&&["image/png","image/jpeg"].includes(original.type)))||
    file.type!=="image/jpeg"||file.size>1024*1024)return response(400,{error:"Invalid customer preview"},origin);
  const signature=new Uint8Array(await file.slice(0,3).arrayBuffer());
  if(signature[0]!==255||signature[1]!==216||signature[2]!==255)return response(400,{error:"Invalid customer preview"},origin);
  previews.push([side,file]);
 }
 const requestKey=field(form,"requestKey",120);
 if(requestKey&&!/^[0-9a-f-]{36}$/i.test(requestKey))return response(400,{error:"Invalid request key"},origin);
 if(requestKey){
  try{
   const prior=await savedQuote(requestKey);
   if(prior)return await receipt(prior,false,true);
  }catch{return response(503,{error:"Unable to check the existing request"},origin);}
 }
 const hash=await ipHash(req,service);
 const {data:allowed,error:rateError}=await db.rpc("oct_allow_quote_request",{p_ip_hash:hash});
 if(rateError){console.error("Quote rate limiter unavailable",rateError);return response(503,{error:"Our quote form is temporarily unavailable. Please try again or contact info@orlandocustomtees.com."},origin)}
 if(!allowed)return response(429,{error:"Too many requests. Please try again later or contact info@orlandocustomtees.com."},origin);
 if(layout){
  try{
   const model=await getQuoteStyle(url,layout.styleId);
   const color=model.colors.find(c=>c.code===layout!.colorCode&&c.name===field(form,"color",100));
   if(!color||!layout.items.every(item=>color.sizes.includes(item.size))||!layout.prints.every(p=>printableSide(model.kind,p.side))){
    return response(409,{error:"Review the garment, color, sizes and artwork views before submitting."},origin);
   }
  }catch{return response(503,{error:"Please try again when the garment catalog is available."},origin);}
  if(pendingMethod)return response(400,{error:"Custom artwork estimates require approval before payment."},origin);
 }
 const input=checkoutInputs(name=>form.get(name));
 let method:"paypal"|"zelle"|null=null;
 let pricing=await websitePricing(url,form,product,sizes,qty,shipping,production?.fee??0,layout);
 if(pendingMethod){
  try{
   if(!isCheckoutKey(requestKey)||!production||!(phone.replace(/\D/g,"").length>=7)){
    return response(400,{error:"Enter a valid phone number and confirm your production option."},origin);
   }
   const settings=await checkoutSettings(db);
   method=checkoutMethod(pendingMethod,settings);
   checkStandardCheckout(product,qty,field(form,"artwork_option",16),field(form,"notes",3000),field(form,"preview_confirmed",8));
   const sides=["front","back"].filter(side=>field(form,side,80)&&field(form,side,80)!=="None");
   await checkCheckoutArtwork(sides.map(side=>({
    file:attachments.find(([name])=>name===side+"Artwork")?.[1],
    area:Object.hasOwn(DESIGN_AREAS[side],field(form,side,80))?DESIGN_AREAS[side][field(form,side,80)]:undefined,
    design:designs[side]
   })));
   const final=finalizedPricing(pricing,await checkoutTax(settings,input));
   verifyDisplayedAmount(final,Object.fromEntries(["apparel","rush","tax","shipping","total"].map(name=>[name,field(form,"checkout_"+name,20)])));
   pricing=final;
  }catch(error){
   if(error instanceof CheckoutInputError)return response(409,{code:error.code,error:error.message},origin);
   return response(503,{error:"Online checkout is temporarily unavailable."},origin);
  }
 }
 if(layout&&pricing.apparel_subtotal===null)return response(409,{error:"Refresh the on-screen estimate before submitting."},origin);
 const layoutSummary = layout?.prints.map((p,index)=>(index+1)+". "+p.side+": "+p.width+" × "+p.height+" in").join("\n");
 const id=crypto.randomUUID(),num="OCT-Q-"+new Date().toISOString().slice(2,10).replaceAll("-","")+"-"+id.slice(0,6).toUpperCase();
 const uploaded:Record<string,string>={};const paths:string[]=[];
 try{
  for(const [index,[fieldName,file]] of attachments.entries()){
   const label=layout?"artwork-"+(index+1)+"-"+layout.prints[index].side+"-":"";
   const path="incoming/"+id+"/"+crypto.randomUUID()+"-"+label+safeFilename(file.name);
   const {error}=await db.storage.from("order-artworks").upload(path,file,{upsert:false,contentType:file.type});
   if(error)throw new Error("Artwork upload failed");
   uploaded[fieldName]=path;paths.push(path);
  }
  const previewPaths:Record<string,string>={};
  for(const [side,file] of previews){
   const path="incoming/"+id+"/"+crypto.randomUUID()+"-customer-preview-"+side+".jpg";
   const {error}=await db.storage.from("order-artworks").upload(path,file,{upsert:false,contentType:"image/jpeg"});
   if(!error){
    paths.push(path);previewPaths[side]=path;
    if(designs[side])designs[side].customer_preview_path=path;
   }
  }
  const data={
   id,request_number:num,request_key:requestKey||null,customer_name:name,
   company:field(form,"company",130)||null,email,phone,product,color:field(form,"color",100),
   sizes,quantity:qty,front_print:layout?"Custom artwork":field(form,"front",80),
   back_print:layout?.prints.some(p=>p.side==="back")?"Custom artwork":field(form,"back",80),
   front_dimensions:{width:field(form,"frontW",8),height:field(form,"frontH",8),...(designs.front?{design:designs.front}:{}),
    ...(layout?{custom_layout:layout.prints.map((p,index)=>({...p,artwork_path:uploaded["customArtwork"+index]})),supplier_style_id:layout.styleId,supplier_color_code:layout.colorCode}:{}),
    ...(previewPaths.front?{customer_preview_path:previewPaths.front}:{})},
   back_dimensions:{width:field(form,"backW",8),height:field(form,"backH",8),...(designs.back?{design:designs.back}:{}),
    ...(previewPaths.back?{customer_preview_path:previewPaths.back}:{})},
   delivery:field(form,"delivery",30),shipping_address:method?formattedCheckoutAddress(input):field(form,"address",500),
   need_by:production?production.date:(field(form,"need_by",12)||null),
   production_mode:production?.mode??null,production_days:production?.days??null,rush_fee:production?.fee??null,
   notes:(layoutSummary?"[OCT ARTWORK]\n"+layoutSummary+"\n":"")+(production?("[OCT PRODUCTION] "+(production.mode==="manual"?"Orders over 100 pieces: team to confirm production lead time.":(production.mode==="rush"?"Rush · "+production.days+" working day(s) · $"+production.fee.toFixed(2)+" per order":"Standard · 10 working days · no rush fee")+" · Estimated production completion: "+production.date+".")+" Shipping transit not included.\n"+field(form,"notes",3000)):field(form,"notes",3000)),needs_artwork:field(form,"artwork_option",16)==="create",file_paths:uploaded,
   shipping_street:field(form,"shipping_street",180)||null,shipping_unit:field(form,"shipping_unit",100)||null,
   shipping_city:field(form,"shipping_city",90)||null,shipping_state:field(form,"shipping_state",2)||null,
   shipping_zip:field(form,"shipping_zip",10)||null,
   website_pricing:method?{...pricing,checkout_language:["en","pt","es"].includes(language)?language:"en"}:pricing,status:"new",
   ...(method?{checkout_method:method,checkout_confirmed_at:new Date().toISOString()}:{})
  };
  if(method){
   const checkout=await db.rpc("oct_submit_website_checkout",{p_request:data});
   if(checkout.error||!checkout.data?.id)throw Error("Unable to create order");
   if(!checkout.data.inserted&&paths.length)await db.storage.from("order-artworks").remove(paths);
   paths.length=0;
   return await receipt(checkout.data,!language,!checkout.data.inserted);
  }
  const {error}=await db.from("quote_requests").insert(data);
  if(error?.code==="23505"&&isCheckoutKey(requestKey)){
   const existing=await savedQuote(requestKey);
   if(existing){
    if(paths.length)await db.storage.from("order-artworks").remove(paths);
    return await receipt(existing,true,true);
   }
  }
  if(error)throw new Error("Unable to save quote request");
  paths.length=0;
  const mail=await octSendNewQuoteMail({id,num,name,email,phone,company:data.company||"",product,color:data.color,qty,sizes,front:data.front_print,back:data.back_print,delivery:data.delivery,address:data.shipping_address||"",notes:data.notes,files:Object.keys(uploaded),layoutSummary,production,pricing});
  const updates:Record<string,string>={};
  if(mail.customer.sent)updates.customer_receipt_sent_at=new Date().toISOString();
  if(mail.admin.sent)updates.admin_notice_sent_at=new Date().toISOString();
  if(Object.keys(updates).length){const {error:emailUpdateError}=await db.from("quote_requests").update(updates).eq("id",id);if(emailUpdateError)console.warn("Email status update error",emailUpdateError)}
  return response(200,{request_id:num,email:{customer_sent:mail.customer.sent,admin_sent:mail.admin.sent}},origin);
 }catch(err){
  if(paths.length)await db.storage.from("order-artworks").remove(paths);
  console.error("Quote request submission failed",err);
  return response(500,{error:"Unable to save request. Please contact info@orlandocustomtees.com"},origin);
 }
});
