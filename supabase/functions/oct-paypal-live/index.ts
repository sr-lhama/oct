import { createClient } from "npm:@supabase/supabase-js@2.95.0";

const paypalBase = "https://api-m.paypal.com";
const invoices = "/v2/invoicing/invoices";
const allowedOrigins = new Set(["https://sr-lhama.github.io", "https://orlandocustomtees.com", "https://www.orlandocustomtees.com", "https://admin.orlandocustomtees.com"]);

class PayPalError extends Error {
  constructor(public status: number, public requestPath: string) {
    super("PayPal request failed");
  }
}

async function paypalToken() {
  const id = Deno.env.get("PAYPAL_LIVE_CLIENT_ID")?.trim();
  const secret = Deno.env.get("PAYPAL_LIVE_CLIENT_SECRET")?.trim();
  if (!id || !secret) throw new Error("Missing PayPal Live credentials");
  const result = await fetch(paypalBase + "/v1/oauth2/token", {
    method: "POST",
    headers: { Authorization: "Basic " + btoa(id + ":" + secret), "Content-Type": "application/x-www-form-urlencoded" },
    body: "grant_type=client_credentials",
    signal: AbortSignal.timeout(10000)
  });
  if (!result.ok) throw new PayPalError(result.status, "oauth");
  const data = await result.json();
  if (!data.access_token) throw new Error("Missing PayPal token");
  return data.access_token as string;
}

async function paypal(token: string, path: string, body?: string, requestId?: string) {
  const headers = new Headers({ Authorization: "Bearer " + token, "Content-Type": "application/json" });
  if (requestId) headers.set("PayPal-Request-Id", requestId);
  const result = await fetch(paypalBase + path, {
    method: body === undefined ? "GET" : "POST", headers, body, signal: AbortSignal.timeout(12000)
  });
  if (!result.ok) throw new PayPalError(result.status, path.split("/").slice(0,5).join("/"));
  if (result.status === 204) return {};
  const content = await result.text();
  return content ? JSON.parse(content) : {};
}

const invoiceIdPattern = /^INV2-[A-Z0-9-]{12,60}$/i;
const orderIdPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
function invoiceUrl(value: unknown) {
  if (typeof value !== "string") return null;
  try {
    const url = new URL(value);
    return url.protocol === "https:" && ["www.paypal.com","paypal.com"].includes(url.hostname) && !url.username && !url.password ? url.href : null;
  } catch { return null; }
}

function cents(value: unknown) {
  const text = String(value ?? "");
  return /^\d{1,10}(\.\d{1,2})?$/.test(text) ? Math.round(Number(text) * 100) : NaN;
}

const invoiceTable = "oct_paypal_live_invoices";
const paidEvent = "INVOICING.INVOICE.PAID";
class RequestError extends Error {
  constructor(public status: number, message: string) { super(message); }
}

async function recordCaptureFees(db:any,orderId:string,token:string,transactions:any[],expectedCents:number){
  try{
    const ids=[...new Set(transactions.map(t=>t.payment_id))];
    if(!ids.length||ids.some(id=>typeof id!=="string"||!/^[A-Z0-9-]{8,64}$/i.test(id)))return;
    const captures=await Promise.all(ids.map(id=>paypal(token,"/v2/payments/captures/"+encodeURIComponent(id))));
    let gross=0,fee=0;
    for(const capture of captures){
      const breakdown=capture.seller_receivable_breakdown;
      const charged=breakdown?.gross_amount,charge=breakdown?.paypal_fee,net=breakdown?.net_amount;
      if(capture.status!=="COMPLETED"||[charged,charge,net].some(x=>x?.currency_code!=="USD"||!Number.isSafeInteger(cents(x.value))))return;
      const grossCents=cents(charged.value),feeCents=cents(charge.value);
      if(grossCents<=0||feeCents<0||grossCents-feeCents!==cents(net.value))return;
      gross+=grossCents;fee+=feeCents;
    }
    if(gross!==expectedCents||fee>=gross)return;
    const outcome=await db.rpc("oct_record_verified_paypal_fee",{p_order:orderId,p_amount:(fee/100).toFixed(2)});
    if(outcome.error||!outcome.data)console.warn("OCT PayPal fee reconciliation pending");
  }catch{console.warn("OCT PayPal capture fee not available; reconciliation pending")}
}

async function refreshInvoice(db: any, row: any, token: string, sentLink?: string) {
  const invoice = await paypal(token,invoices+"/"+row.paypal_id);
  if(invoice.id!==row.paypal_id || invoice.detail?.invoice_number!==row.invoice_number ||
    invoice.amount?.currency_code!=="USD" || cents(invoice.amount?.value)!==cents(row.amount))throw Error("Invoice reference or amount mismatch");
  const transactions = invoice.payments?.transactions ?? [];
  const paidAmount = invoice.payments?.paid_amount;
  const due = invoice.due_amount;
  const fullyPaid = invoice.status==="PAID" && paidAmount?.currency_code==="USD" &&
    cents(paidAmount.value)===cents(row.amount) && (due==null || (due.currency_code==="USD" && cents(due.value)===0)) &&
    transactions.length>0 && transactions.every((t:{type?:string;payment_id?:string})=>t.type==="PAYPAL"&&!!t.payment_id);
  const paymentUrl = invoiceUrl(invoice.detail?.metadata?.recipient_view_url) || invoiceUrl(sentLink) || invoiceUrl(row.payment_url);
  const {error}=await db.from(invoiceTable).update({paypal_status:invoice.status,payment_url:paymentUrl}).eq("order_id",row.order_id);
  if(error)throw error;
  if(fullyPaid){
    const result=await db.rpc("oct_confirm_live_invoice",{p_invoice:row.paypal_id,p_total:row.amount});
    if(result.error||result.data!==true)throw Error("Paid invoice could not be matched to the approved order");
    await recordCaptureFees(db,row.order_id,token,transactions,cents(row.amount));
  }
  return {
    status:invoice.status, paid:!["REFUNDED","PARTIALLY_REFUNDED"].includes(invoice.status)&&(fullyPaid||!!row.verified_paid_at),
    payment_url:["SENT","UNPAID","PAYMENT_PENDING","PARTIALLY_PAID"].includes(invoice.status)?paymentUrl:null,
    invoice
  };
}

async function findOrderInvoice(token:string,orderNumber:string,invoiceNumber:string){
  const checks=[{reference:orderNumber},{invoice_number:orderNumber},{invoice_number:invoiceNumber}];
  const matches=new Map<string,any>();
  await Promise.all(checks.map(async filters=>{
    const page=await paypal(token,"/v2/invoicing/search-invoices?page_size=100&total_required=true",JSON.stringify(filters));
    if(Number(page.total_pages)>1)throw new RequestError(409,"Há muitas faturas para verificar. Confira o pedido no PayPal antes de emitir.");
    for(const i of page.items||[]){
      if(i.detail?.reference===orderNumber||[orderNumber,invoiceNumber].includes(i.detail?.invoice_number)){
        if(!invoiceIdPattern.test(i.id||""))throw new RequestError(409,"O PayPal encontrou uma fatura sem identificador válido.");
        matches.set(i.id,i);
      }
    }
  }));
  if(matches.size>1)throw new RequestError(409,"Há mais de uma fatura para este pedido no PayPal. Revise antes de enviar.");
  return matches.values().next().value;
}

async function expireCheckout(db:any,order:any,email:string,lease:string){
  if(!orderIdPattern.test(lease||"")||order.quote_review?.checkout_method!=="paypal"||
    order.quote_review?.approval_source!=="website_preview")return {closed:false};
  const allowed=async()=>{
    const result=await db.rpc("oct_website_payment_followup_current",{p_order:order.id,p_lease:lease,p_stage:4});
    if(result.error)throw result.error;
    return result.data===true;
  };
  if(!await allowed())return {closed:false};
  if(!email||!(cents(order.total)>0))throw Error("Missing checkout invoice details");

  const inserted=await db.from(invoiceTable).upsert({
    order_id:order.id,invoice_number:"OCT-L-"+order.id.replaceAll("-","").slice(0,19),
    amount:order.total,recipient_email:email,
  },{onConflict:"order_id",ignoreDuplicates:true});
  if(inserted.error)throw inserted.error;
  const claim=await db.rpc("oct_claim_live_invoice_creation",{p_order:order.id});
  if(claim.error)throw claim.error;
  if(!claim.data)return {closed:false,retry:true};
  try {
    if(!await allowed())return {closed:false};
    const result=await db.from(invoiceTable).select("*").eq("order_id",order.id).single();
    if(result.error)throw result.error;
    let row=result.data;
    const token=await paypalToken();
    if(!row.paypal_id){
      const found=await findOrderInvoice(token,order.order_number,row.invoice_number);
      if(found){
        const remote=await paypal(token,invoices+"/"+found.id);
        if(remote.id!==found.id||remote.amount?.currency_code!=="USD"||cents(remote.amount.value)!==cents(row.amount)||
          remote.primary_recipients?.length!==1||remote.primary_recipients[0].billing_info?.email_address?.trim().toLowerCase()!==row.recipient_email||
          !remote.detail?.invoice_number)throw Error("Unlinked invoice could not be matched to the checkout");
        const linked=await db.from(invoiceTable).update({paypal_id:remote.id,invoice_number:remote.detail.invoice_number})
          .eq("order_id",order.id).select("*").single();
        if(linked.error)throw linked.error;
        row=linked.data;
      }
    }

    let status="DRAFT";
    if(row.paypal_id){
      const state=await refreshInvoice(db,row,token);
      status=state.status;
      if(state.paid)return {closed:false};
      if(["SENT","UNPAID"].includes(status)){
        if(!await allowed())return {closed:false};
        const paid=state.invoice.payments?.paid_amount;
        if(state.invoice.payments?.transactions?.length||(paid&&(paid.currency_code!=="USD"||cents(paid.value)!==0))){
          return {closed:false,retry:true};
        }
        await paypal(token,invoices+"/"+row.paypal_id+"/cancel",JSON.stringify({
          subject:"Order payment window ended · "+order.order_number,
          send_to_recipient:false,send_to_invoicer:false,
        }));
        status=(await refreshInvoice(db,row,token)).status;
      }
      if(!["DRAFT","CANCELLED"].includes(status))return {closed:false,retry:true};
    }
    const updated=await db.from(invoiceTable).update({paypal_status:status,payment_url:null}).eq("order_id",order.id);
    if(updated.error)throw updated.error;
    const closed=await db.rpc("oct_close_website_payment_followup",{p_order:order.id,p_lease:lease});
    if(closed.error)throw closed.error;
    return {closed:closed.data===true};
  }finally{
    await db.from(invoiceTable).update({creation_lease_until:null}).eq("order_id",order.id);
  }
}

async function checkWebhookConfiguration(token: string,url: string){
  const webhookId=Deno.env.get("PAYPAL_LIVE_WEBHOOK_ID")?.trim();
  if(!webhookId||!/^[a-z0-9-]{8,100}$/i.test(webhookId))throw new RequestError(503,"Cadastre o Webhook ID Live do painel novo antes de emitir.");
  const webhook=await paypal(token,"/v1/notifications/webhooks/"+encodeURIComponent(webhookId));
  if(webhook.url!==url+"/functions/v1/oct-paypal-live"||!webhook.event_types?.some((e:{name:string})=>e.name===paidEvent||e.name==="*")){
    throw new RequestError(503,"O webhook Live precisa apontar para o painel novo e receber o evento de pagamento da fatura.");
  }
  return webhookId;
}

async function processWebhook(req:Request,db:any,event:any,raw:string){
  if(event.event_type!==paidEvent)return 204;
  const id=event.resource?.invoice?.id||event.resource?.id;
  if(!invoiceIdPattern.test(id||""))return 400;
  const {data:row,error}=await db.from(invoiceTable).select("*").eq("paypal_id",id).maybeSingle();
  if(error)throw error;
  if(!row)return 204;
  const webhookId=Deno.env.get("PAYPAL_LIVE_WEBHOOK_ID")?.trim();
  if(!webhookId)return 503;
  const fields:Record<string,string>={};
  for(const key of ["auth-algo","cert-url","transmission-id","transmission-sig","transmission-time"]){
    const value=req.headers.get("paypal-"+key);
    if(!value)return 400;
    fields[key.replaceAll("-","_")]=value;
  }
  const token=await paypalToken();
  const verification=await paypal(token,"/v1/notifications/verify-webhook-signature",
    JSON.stringify({...fields,webhook_id:webhookId}).slice(0,-1)+',"webhook_event":'+raw+"}");
  if(verification.verification_status!=="SUCCESS")return 401;
  await refreshInvoice(db,row,token);
  return 204;
}

Deno.serve(async(req:Request)=>{
  const origin=req.headers.get("origin");
  const headers=new Headers({"Content-Type":"application/json","Vary":"Origin","Cache-Control":"no-store",
    "Access-Control-Allow-Headers":"authorization, apikey, x-client-info, content-type","Access-Control-Allow-Methods":"POST, OPTIONS"});
  if(origin&&allowedOrigins.has(origin))headers.set("Access-Control-Allow-Origin",origin);
  const reply=(status:number,body?:object)=>new Response(body?JSON.stringify(body):null,{status,headers});
  if(req.method==="OPTIONS")return reply(204);
  if(req.method!=="POST")return reply(405);
  if(origin&&!allowedOrigins.has(origin))return reply(403);
  try{
    const raw=await req.text();
    if(raw.length>262144)return reply(413);
    let input;try{input=JSON.parse(raw)}catch{return reply(400)}
    if(!input||typeof input!=="object")return reply(400);
    const url=Deno.env.get("SUPABASE_URL")!;
    const service=Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const db=createClient(url,service);
    if(req.headers.has("paypal-transmission-id"))return reply(await processWebhook(req,db,input,raw));
    const jwt=req.headers.get("authorization")?.replace(/^Bearer /i,"");
    if(!jwt)return reply(401);
    const checkoutAction=["issue_checkout","check_checkout","expire_checkout"].includes(input.action);
    const fromWebsite=checkoutAction&&!origin&&jwt===service;
    if(checkoutAction&&!fromWebsite)return reply(403);
    let userId:string|undefined,admin=false;
    if(!fromWebsite){
      const auth=createClient(url,Deno.env.get("SUPABASE_ANON_KEY")!);
      const {data:{user},error:authError}=await auth.auth.getUser(jwt);
      if(authError||!user?.email_confirmed_at)return reply(401);
      userId=user.id;
      const profile=await db.from("profiles").select("role").eq("id",userId).maybeSingle();
      if(profile.error)throw profile.error;
      admin=profile.data?.role==="admin";
      if(!["status","issue_approved"].includes(input.action)&&!admin)return reply(403);
    }
    if(!["issue","issue_approved","resend","status","check_setup","check_checkout","issue_checkout","expire_checkout"].includes(input.action))return reply(400);
    if(["check_setup","check_checkout"].includes(input.action)){
      await checkWebhookConfiguration(await paypalToken(),url);
      return reply(200,{ready:true});
    }
    if(!orderIdPattern.test(input.order_id||""))return reply(400);
    const {data:order,error:orderError}=await db.from("orders")
      .select("id,status,total,quote_review,order_number,estimate_id,customers!inner(user_id,email)").eq("id",input.order_id).maybeSingle();
    if(orderError)throw orderError;
    const customer=order?.customers as unknown as {user_id?:string;email?:string};
    if(!order||(!fromWebsite&&!admin&&customer?.user_id!==userId)||
      (fromWebsite&&(order.quote_review?.approval_source!=="website_preview"||order.quote_review?.checkout_method!=="paypal")))return reply(404);
    if(input.action==="expire_checkout"){
      const result=await expireCheckout(db,order,customer?.email?.trim().toLowerCase()||"",input.lease_token);
      return reply(result.retry?409:200,result);
    }
    const {data:existing,error:lookupError}=await db.from(invoiceTable).select("*").eq("order_id",order.id).maybeSingle();
    if(lookupError)throw lookupError;
    if(input.action==="status"){
      if(order.status!=="awaiting_payment"&&(!admin||!input.refresh)){
        const {data:manual,error:manualError}=await db.from("payments").select("id").eq("order_id",order.id)
          .in("provider",["cash","zelle"]).eq("status","paid").limit(1);
        if(manualError)throw manualError;
        if(manual?.length)return reply(200,{status:"PAID_OFFLINE",paid:true,payment_url:null});
      }
      if(!existing?.paypal_id)return reply(200,{status:"NOT_CREATED"});
      // Viewing the order uses the last stored result. Manual checks reconcile with PayPal.
      if(!input.refresh)return reply(200,{status:existing.paypal_status,paid:!!existing.verified_paid_at,
        payment_url:["SENT","UNPAID","PAYMENT_PENDING","PARTIALLY_PAID"].includes(existing.paypal_status)?invoiceUrl(existing.payment_url):null});
      const {invoice,...state}=await refreshInvoice(db,existing,await paypalToken());
      return reply(200,state);
    }
    if(order.quote_review?.checkout_method==="zelle")return reply(409,{error:"This order uses Zelle. Confirm its payment in the dashboard."});
    const automated=fromWebsite||input.action==="issue_approved";
    const email=customer?.email?.trim().toLowerCase(),total=cents(order.total);
    if(order.status!=="awaiting_payment" || order.quote_review?.decision!=="approved" || !(total>0) ||
      total!==cents(order.quote_review.total) || (!automated&&total!==cents(input.expected_total)) ||
      !email || (!automated&&email!==input.expected_email?.trim().toLowerCase())){
      return reply(409,{error:"Revise o orçamento aprovado e confirme o valor e o e-mail atual do cliente."});
    }
    const {data:estimate,error:estimateError}=await db.from("estimates").select("total,status,subtotal,tax,shipping,pricing_details").eq("id",order.estimate_id).maybeSingle();
    if(estimateError)throw estimateError;
    if(estimate?.status!=="approved"||cents(estimate.total)!==total)return reply(409,{error:"O valor do orçamento aprovado não confere."});
    const {data:quote,error:quoteError}=await db.from("quote_requests")
      .select("delivery,customer_name,shipping_street,shipping_unit,shipping_city,shipping_state,shipping_zip")
      .eq("converted_estimate_id",order.estimate_id).maybeSingle();
    if(quoteError)throw quoteError;
    let shippingInfo;
    if(fromWebsite&&quote?.delivery==="shipping"){
      if(!quote.customer_name||!quote.shipping_street||!quote.shipping_city||quote.shipping_state!=="FL"||
        !/^\d{5}(-\d{4})?$/.test(quote.shipping_zip||""))return reply(409,{error:"The shipping address could not be verified."});
      const [first,...rest]=quote.customer_name.trim().split(/\s+/);
      shippingInfo={name:{given_name:first,...(rest.length?{surname:rest.join(" ")}:{})},
        address:{address_line_1:quote.shipping_street,...(quote.shipping_unit?{address_line_2:quote.shipping_unit}:{}),
          admin_area_2:quote.shipping_city,admin_area_1:quote.shipping_state,postal_code:quote.shipping_zip,country_code:"US"}};
    }
    const sub=cents(estimate.subtotal),tax=cents(estimate.tax),ship=cents(estimate.shipping);
    const financials=order.quote_review?.financials;
    if(!Number.isInteger(sub)||sub<=0||!Number.isInteger(tax)||!Number.isInteger(ship)||sub+tax+ship!==total||
      (quote?.delivery==="shipping"&&estimate.pricing_details?.shipping_known!==true)||
      (financials&&(cents(financials.subtotal)!==sub||cents(financials.tax)!==tax||cents(financials.shipping)!==ship||cents(financials.total)!==total))||
      (automated&&(!financials||estimate.pricing_details?.reviewed!==true)))return reply(409,{error:"Shipping, tax or the approved price breakdown must be reviewed and approved again before invoicing."});
    const rate=Number(estimate.pricing_details?.tax_rate??(tax/sub*100));
    if(!Number.isFinite(rate)||rate<0||rate>25||Math.round(sub*rate/100)!==tax)return reply(409,{error:"The tax breakdown does not match the approved total. Review the estimate before invoicing."});
    const apiToken=await paypalToken();
    await checkWebhookConfiguration(apiToken,url);
    if(!existing){
      const {error}=await db.from(invoiceTable).upsert({order_id:order.id,invoice_number:"OCT-L-"+order.id.replaceAll("-","").slice(0,19),
        amount:order.total,recipient_email:email},{onConflict:"order_id",ignoreDuplicates:true});
      if(error)throw error;
    }
    const claim=await db.rpc("oct_claim_live_invoice_creation",{p_order:order.id});
    if(claim.error)throw claim.error;
    if(!claim.data)return reply(409,{error:"Uma fatura já está sendo preparada. Aguarde e consulte novamente."});
    try{
      const currentOrder=await db.from("orders").select("status").eq("id",order.id).single();
      if(currentOrder.error)throw currentOrder.error;
      if(currentOrder.data.status!=="awaiting_payment")return reply(409,{error:"O pedido não está mais aguardando pagamento."});
      let {data:row,error}=await db.from(invoiceTable).select("*").eq("order_id",order.id).single();
      if(error)throw error;
      if(cents(row.amount)!==total||row.recipient_email!==email)return reply(409,{error:"A fatura existente tem outro valor ou destinatário."});
      if(!row.paypal_id){
        const existingInvoice=await findOrderInvoice(apiToken,order.order_number,row.invoice_number);
        if(existingInvoice){
          const remote=await paypal(apiToken,invoices+"/"+existingInvoice.id);
          if(remote.amount?.currency_code!=="USD"||cents(remote.amount.value)!==total||
             remote.primary_recipients?.length!==1||remote.primary_recipients[0].billing_info?.email_address?.trim().toLowerCase()!==email||
             !remote.detail?.invoice_number) {
            return reply(409,{error:"A fatura encontrada no PayPal tem outro valor ou destinatário. Revise antes de enviar."});
          }
          const linked=await db.from(invoiceTable).update({paypal_id:remote.id,invoice_number:remote.detail.invoice_number}).eq("order_id",order.id).select("*").single();
          if(linked.error)throw linked.error;
          row=linked.data;
        }
      }
      if(!row.paypal_id){
        const payload={
          detail:{invoice_number:row.invoice_number,reference:order.order_number,currency_code:"USD",note:"Full payment for approved Orlando Custom Tees order "+order.order_number+"."},
          primary_recipients:[{billing_info:{email_address:email},...(shippingInfo?{shipping_info:shippingInfo}:{})}],
          items:[{name:"Custom apparel order · "+order.order_number,description:"Approved apparel subtotal including applicable artwork and rush fees",quantity:"1",unit_amount:{currency_code:"USD",value:(sub/100).toFixed(2)},...(tax>0?{tax:{name:"Sales Tax",percent:String(Number(rate.toFixed(6)))}}:{})}],
          configuration:{tax_inclusive:false,allow_tip:false,partial_payment:{allow_partial_payment:false}},
          ...(ship>0?{amount:{breakdown:{shipping:{amount:{currency_code:"USD",value:(ship/100).toFixed(2)}}}}}:{})
        };
        let id;
        try{
          const created=await paypal(apiToken,invoices,JSON.stringify(payload),order.id);
          id=created.id||created.href?.split("/").pop();
        }catch(error){
          if(!(error instanceof PayPalError)||![409,422].includes(error.status))throw error;
          const found=await paypal(apiToken,"/v2/invoicing/search-invoices",JSON.stringify({invoice_number:row.invoice_number}));
          id=found.items?.find((i:any)=>i.detail?.invoice_number===row.invoice_number)?.id;
          if(!id)throw error;
        }
        if(!invoiceIdPattern.test(id||""))throw Error("Missing PayPal invoice ID");
        const saved=await db.from(invoiceTable).update({paypal_id:id}).eq("order_id",order.id).select("*").single();
        if(saved.error)throw saved.error;
        row=saved.data;
      }
      let {invoice,...state}=await refreshInvoice(db,row,apiToken);
      const draft=invoice.status==="DRAFT";
      if(!draft && (input.action!=="resend"||state.paid))return reply(200,{...state,delivery:"none"});
      if(!draft&&!["SENT","UNPAID","PARTIALLY_PAID"].includes(invoice.status)){
        return reply(409,{error:"Não é possível reenviar uma fatura neste estado: "+invoice.status+"."});
      }
      const recipient=invoice.primary_recipients?.[0]?.billing_info?.email_address?.trim().toLowerCase();
      if(invoice.primary_recipients?.length!==1||recipient!==email)return reply(409,{error:"O destinatário da fatura no PayPal não confere."});
      if(shippingInfo){
        const actual=invoice.primary_recipients[0].shipping_info?.address;
        const normalize=(value:unknown)=>String(value??"").trim().replace(/\s+/g," ").toUpperCase();
        if(Object.entries(shippingInfo.address).some(([name,value])=>normalize(actual?.[name])!==normalize(value))){
          return reply(409,{error:"The shipping address on the PayPal invoice differs from the checkout address."});
        }
      }
      const latest=await db.from("orders").select("status,total,quote_review").eq("id",order.id).single();
      if(latest.error)throw latest.error;
      if(latest.data.status!=="awaiting_payment"||cents(latest.data.total)!==total||latest.data.quote_review?.decision!=="approved"||
        cents(latest.data.quote_review.total)!==total)return reply(409,{error:"O pedido mudou. Revise antes de enviar."});
      if(draft){
        if(financials){const breakdown=invoice.amount?.breakdown;
          if(!breakdown||cents(breakdown.item_total?.value??breakdown.items_total?.value)!==sub||
             (tax>0?cents(breakdown.tax_total?.value)!==tax:cents(breakdown.tax_total?.value??0)!==0)||
             (ship>0?cents(breakdown.shipping?.amount?.value)!==ship:cents(breakdown.shipping?.amount?.value??0)!==0))
             return reply(409,{error:"PayPal did not return the approved item, tax and shipping breakdown. No invoice was sent."});}
        const approvedNow=await db.from("estimates").select("status,subtotal,tax,shipping,total").eq("id",order.estimate_id).single();
        if(approvedNow.error||approvedNow.data.status!=="approved"||cents(approvedNow.data.subtotal)!==sub||cents(approvedNow.data.tax)!==tax||cents(approvedNow.data.shipping)!==ship||cents(approvedNow.data.total)!==total)return reply(409,{error:"Approved financial breakdown changed; no invoice was sent."});
        const sent=await paypal(apiToken,invoices+"/"+row.paypal_id+"/send",JSON.stringify({send_to_recipient:true,send_to_invoicer:false}));
        ({invoice,...state}=await refreshInvoice(db,row,apiToken,sent.href));
        return reply(200,{...state,delivery:"sent"});
      }
      await paypal(apiToken,invoices+"/"+row.paypal_id+"/remind",JSON.stringify({
        subject:"Your Orlando Custom Tees invoice · "+order.order_number,
        note:"Here is your invoice again, as requested. Please contact Orlando Custom Tees if you need any help.",
        send_to_recipient:true,send_to_invoicer:false
      }));
      return reply(200,{...state,delivery:"resent"});
    }finally{
      await db.from(invoiceTable).update({creation_lease_until:null}).eq("order_id",order.id);
    }
  }catch(error){
    if(error instanceof RequestError)return reply(error.status,{error:error.message});
    console.error("PayPal Live operation failed",error instanceof PayPalError?{status:error.status,path:error.requestPath}:"database or validation error");
    return reply(502,{error:"O PayPal Live não concluiu a operação. Consulte a fatura antes de tentar emitir novamente."});
  }
});

