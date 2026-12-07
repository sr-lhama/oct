import { checkoutEmail, type CheckoutPreview, type CheckoutQuote, type PreviewSide } from "./checkout-email.ts";
import { isCheckoutKey } from "./website-checkout.ts";

type Job = {order_id: string; request_id: string; stage: number; lease_token: string};

async function getPreview(db:any, quote:CheckoutQuote, side:PreviewSide):Promise<CheckoutPreview|null>{
  const dimensions=side==="front"?quote.front_dimensions:quote.back_dimensions;
  const path=dimensions?.customer_preview_path??dimensions?.design?.customer_preview_path;
  if(!path?.startsWith("incoming/"+quote.id+"/")||!path.endsWith("-customer-preview-"+side+".jpg"))return null;
  const {data,error}=await db.storage.from("order-artworks").download(path);
  if(error||!data||data.size>1024*1024)throw Error("Checkout preview unavailable");
  const bytes=new Uint8Array(await data.arrayBuffer());
  let content="";
  for(let start=0;start<bytes.length;start+=8192)content+=String.fromCharCode(...bytes.subarray(start,start+8192));
  return {side,filename:side+"-garment-preview.jpg",content:btoa(content),content_id:"oct-preview-"+side,content_type:"image/jpeg"};
}

export async function websitePaymentFollowup(db:any, token:string|null, url:string, service:string){
  if(!token||token.length>256)return Response.json({}, {status:401});
  const claim=await db.rpc("oct_claim_website_payment_followups",{p_token:token});
  if(claim.error)return Response.json({}, {status:claim.error.code==="42501"?403:500});

  const jobs:Job[]=claim.data??[];
  let failed=0;
  for(const job of jobs){
    const lease={p_order:job.order_id,p_lease:job.lease_token};
    const stage={...lease,p_stage:job.stage};
    async function isCurrent(){
      const result=await db.rpc("oct_website_payment_followup_current",stage);
      if(result.error)throw result.error;
      return result.data===true;
    }
    try{
      if(!await isCurrent())continue;
      const {data:order,error}=await db.from("orders").select("order_number,total,quote_review").eq("id",job.order_id).single();
      if(error)throw error;
      if(job.stage===4){
        if(order.quote_review?.checkout_method==="paypal"){
          const result=await fetch(url+"/functions/v1/oct-paypal-live",{
            method:"POST",headers:{Authorization:"Bearer "+service,apikey:service,"Content-Type":"application/json"},
            body:JSON.stringify({action:"expire_checkout",order_id:job.order_id,lease_token:job.lease_token}),
            signal:AbortSignal.timeout(48000),
          });
          if(!result.ok)throw Error("PayPal checkout remains open ("+result.status+")");
        }else if(order.quote_review?.checkout_method==="zelle"){
          const result=await db.rpc("oct_close_website_payment_followup",lease);
          if(result.error)throw result.error;
        }
        continue;
      }

      const apiKey=Deno.env.get("RESEND_API_KEY");
      if(!apiKey)throw Error("Checkout mail provider is not configured");
      const request=await db.from("quote_requests").select(
        "id,email,request_key,customer_name,company,phone,product,color,quantity,sizes,front_print,back_print,"+
        "front_dimensions,back_dimensions,delivery,shipping_address,production_days,production_mode,checkout_method,website_pricing",
      ).eq("id",job.request_id).single();
      const quote=request.data as CheckoutQuote|null;
      if(request.error||!quote||!isCheckoutKey(quote.request_key))throw Error("Checkout email details unavailable");
      const previews=(await Promise.all((["front","back"] as const).map(side=>getPreview(db,quote,side))))
        .filter((preview):preview is CheckoutPreview=>!!preview);
      const message=checkoutEmail(quote,order.order_number,Number(order.total),job.stage,previews);
      if(!await isCurrent())continue;
      const sent=await fetch("https://api.resend.com/emails",{
        method:"POST",
        headers:{Authorization:"Bearer "+apiKey,"Content-Type":"application/json",
          "Idempotency-Key":"oct-website-order-"+job.order_id+"-"+job.stage},
        body:JSON.stringify({from:"Orlando Custom Tees <info@orlandocustomtees.com>",to:[quote.email],
          reply_to:"order@orlandocustomtees.com",...message}),
        signal:AbortSignal.timeout(10000),
      });
      if(!sent.ok)throw Error("Checkout mail provider status "+sent.status);
      const finished=await db.rpc("oct_finish_website_payment_followup",stage);
      if(finished.error||finished.data!==true)throw Error("Unable to mark checkout email as sent");
    }catch(error){
      failed++;
      console.error("Website payment follow-up deferred",job.order_id,job.stage,error instanceof Error?error.message:"database error");
    }
  }
  return Response.json({claimed:jobs.length,failed}, {status:failed?502:200});
}
