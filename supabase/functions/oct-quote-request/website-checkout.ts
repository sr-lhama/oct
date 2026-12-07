import { countySurtaxByYear, floridaStateRate } from "./florida-tax-rates.ts";

const settingsTable = "oct_website_checkout_settings";
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const zipPattern = /^\d{5}(?:-\d{4})?$/;
const styles = new Set(["Gildan 64000 Softstyle","Next Level 6210 CVC","Team 365 TT11 Performance","Team 365 TT11L Long Sleeve"]);
const names = ["shipping_street","shipping_unit","shipping_city","shipping_state","shipping_zip"] as const;
const round = (value: number) => Math.round((value + Number.EPSILON) * 100) / 100;
const limits = { shipping_street:180,shipping_unit:100,shipping_city:90,shipping_state:2,shipping_zip:10 };

type Settings = { paypal_enabled: boolean; pickup_county: string; zelle_name: string | null; zelle_recipient: string | null };
type ShippingDetails = Record<(typeof names)[number],string>;
type QuoteInput = { delivery: "local"|"shipping"; shipping: ShippingDetails };
type Tax = { rate:number; county:string; year:number };
type Pricing = ReturnType<typeof finalizedPricing>;

const read = (value: unknown, max: number) => typeof value === "string" ? value.trim().slice(0,max) : "";
const compactCounty = (name: string) => name.toLowerCase().replace(/ county$/,"").replaceAll(".","").trim();
const year = () => Number(new Intl.DateTimeFormat("en-US",{timeZone:"America/New_York",year:"numeric"}).format());
export const isCheckoutKey = (key: unknown): key is string => typeof key==="string" && uuid.test(key);

export class CheckoutInputError extends Error {
  constructor(public code: string, message: string) { super(message); }
}

export async function checkoutSettings(db:any): Promise<Settings|null> {
  const {data,error}=await db.from(settingsTable)
    .select("paypal_enabled,pickup_county,zelle_name,zelle_recipient").eq("singleton",true).maybeSingle();
  if(error)throw Error("Checkout configuration unavailable");
  return data;
}

export function checkoutInputs(readField:(name:string)=>unknown): QuoteInput {
  return {
    delivery:readField("delivery")==="shipping"?"shipping":"local",
    shipping:Object.fromEntries(names.map(name=>[name,read(readField(name),limits[name])])) as ShippingDetails,
  };
}

export function formattedCheckoutAddress(input:QuoteInput) {
  if(input.delivery!=="shipping")return "";
  const a=input.shipping;
  return [a.shipping_street,a.shipping_unit,a.shipping_city+", "+a.shipping_state+" "+a.shipping_zip,"United States"]
    .filter(Boolean).join("\n");
}

// An address must resolve to one Florida county. The ZIP is also checked against
// the match, since multiple counties can share ZIP boundaries.
async function destinationCounty(address:ShippingDetails): Promise<string|null> {
  const {shipping_street:street,shipping_city:city,shipping_state:state,shipping_zip:zip}=address;
  if(state!=="FL"||!street||!city||!zipPattern.test(zip))return null;
  const endpoint=new URL("https://geocoding.geo.census.gov/geocoder/geographies/address");
  endpoint.search=new URLSearchParams({street,city,state,zip:zip.slice(0,5),benchmark:"Public_AR_Current",
    vintage:"Current_Current",layers:"Counties",format:"json"}).toString();
  try {
    const res=await fetch(endpoint,{signal:AbortSignal.timeout(6500)});
    if(!res.ok)return null;
    const data=await res.json();
    const matches=data.result?.addressMatches;
    if(!Array.isArray(matches)||matches.length!==1)return null;
    const match=matches[0],parts=match.addressComponents,counties=match.geographies?.Counties;
    if(parts?.state!=="FL"||parts.zip!==zip.slice(0,5)||!Array.isArray(counties)||counties.length!==1||
      counties[0]?.STATE!=="12"||typeof counties[0].NAME!=="string")return null;
    return compactCounty(counties[0].NAME);
  } catch { return null; }
}

export async function checkoutTax(settings:Settings|null,input:QuoteInput): Promise<Tax|null> {
  const taxYear=year(), countySurtax=countySurtaxByYear[taxYear];
  if(!settings||!countySurtax)return null;
  const county=input.delivery==="local"?compactCounty(settings.pickup_county):await destinationCounty(input.shipping);
  if(!county||!Object.hasOwn(countySurtax,county))return null;
  return {rate:round(floridaStateRate+countySurtax[county]),county,year:taxYear};
}

export async function checkoutContext(db:any,fields:Record<string,unknown>) {
  const settings=await checkoutSettings(db);
  const tax=await checkoutTax(settings,checkoutInputs(name=>fields[name]));
  return { enabled:!!(settings?.paypal_enabled&&tax),taxRate:tax?.rate??null,
    zelle:!!(settings?.zelle_name&&settings.zelle_recipient) };
}

function rasterDimensions(bytes:Uint8Array,type:string): [number,number]|null {
  const read16=(i:number)=>bytes[i]*256+bytes[i+1];
  if(type==="image/png") {
    if(bytes.length<24||[137,80,78,71,13,10,26,10,0,0,0,13,73,72,68,82].some((v,i)=>bytes[i]!==v))return null;
    const view=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
    return [view.getUint32(16),view.getUint32(20)];
  }
  if(type!=="image/jpeg"||bytes[0]!==255||bytes[1]!==216)return null;
  const dimensions=new Set([0xc0,0xc1,0xc2,0xc3,0xc5,0xc6,0xc7,0xc9,0xca,0xcb,0xcd,0xce,0xcf]);
  for(let i=2;i+8<bytes.length;){
    if(bytes[i++]!==255)return null;
    while(bytes[i]===255)i++;
    const marker=bytes[i++];
    if(marker===0xda||marker===0xd9)return null;
    const length=read16(i);
    if(length<2||i+length>bytes.length)return null;
    if(dimensions.has(marker))return length>=8?[read16(i+5),read16(i+3)]:null;
    i+=length;
  }
  return null;
}

export async function checkCheckoutArtwork(sides:{file?:File; area?:number[]; design?:{width:number;height:number}}[]) {
  if(!sides.length)throw new CheckoutInputError("ARTWORK_REVIEW","Please add artwork for each print side.");
  for(const {file,area,design} of sides) {
    const size=file?rasterDimensions(new Uint8Array(await file.slice(0,524288).arrayBuffer()),file.type):null;
    const dpi=size&&area?(design?Math.min(size[0]/design.width,size[1]/design.height):
      Math.max(size[0]/area[0],size[1]/area[1])):0;
    if(!size||size.some(n=>!n||n>24000)||dpi<150) {
      throw new CheckoutInputError("ARTWORK_REVIEW","Your artwork needs review before online payment.");
    }
  }
}

export function checkoutMethod(value:string,settings:Settings|null) {
  if(value==="paypal"&&settings?.paypal_enabled)return value;
  if(value==="zelle"&&settings?.paypal_enabled&&settings.zelle_recipient&&settings.zelle_name)return value;
  throw new CheckoutInputError("CHECKOUT_UNAVAILABLE","Online payment is not available for this request. Please request a quote.");
}

export function checkStandardCheckout(product:string,qty:number,artwork:string,notes:string,confirmed:string) {
  if(!styles.has(product)||qty<12||qty>100||artwork!=="ready"||notes||
    !["on","true","1"].includes(confirmed)){
    throw new CheckoutInputError("CHECKOUT_UNAVAILABLE","This project needs a quote from our team before payment.");
  }
}

export function finalizedPricing<T extends {apparel_subtotal:number|null;subtotal:number|null;shipping:number|null;rush_fee:number}>(base:T,tax:Tax|null){
  if(!tax||base.apparel_subtotal===null||base.subtotal===null||base.shipping===null||
    base.subtotal<=0||base.shipping<0) {
    throw new CheckoutInputError("CHECKOUT_UNAVAILABLE","The final price could not be confirmed. Please request a quote.");
  }
  const amount=round(base.subtotal*tax.rate/100);
  return {...base,tax:amount,tax_rate:tax.rate,tax_county:tax.county,tax_year:tax.year,
    total:round(base.subtotal+amount+base.shipping),estimated:false,source:"website_checkout"};
}

export function verifyDisplayedAmount(pricing:Pricing,values:Record<string,string>){
  const amounts={apparel:pricing.apparel_subtotal,rush:pricing.rush_fee,tax:pricing.tax,
    shipping:pricing.shipping,total:pricing.total};
  for(const [field,amount] of Object.entries(amounts)){
    if(!/^\d{1,9}\.\d{2}$/.test(values[field])||Number(values[field])!==amount){
      throw new CheckoutInputError("PRICE_CHANGED","The final price changed. Please review the new total.");
    }
  }
}

function paymentLink(value:unknown): string|null {
  if(typeof value!=="string")return null;
  try {
    const url=new URL(value);
    return url.protocol==="https:"&&["www.paypal.com","paypal.com"].includes(url.host)&&
      !url.username&&!url.password?url.href:null;
  } catch { return null; }
}

type CheckoutRequest = { id:string; request_number:string; converted_estimate_id:string|null; checkout_method:"paypal"|"zelle"|null };

async function purchaseDetails(db:any, orderId:string, financials:Pricing) {
  try {
    if (financials?.source !== "website_checkout") return null;
    const {subtotal, tax, shipping, rush_fee} = financials;
    if (subtotal === null || tax === null || shipping === null ||
      [subtotal, tax, shipping, rush_fee].some(amount => !Number.isFinite(amount) || amount < 0)) return null;
    const {data, error} = await db.from("order_items").select("product_name,quantity,unit_price").eq("order_id", orderId);
    if (error || !data?.length) return null;
    const items: {item_name:string; quantity:number; price:number}[] = [];
    for (const item of data) {
      const price = Number(item.unit_price);
      if (!styles.has(item.product_name) || !Number.isInteger(item.quantity) || item.quantity < 1 ||
        !Number.isFinite(price) || price <= 0) return null;
      items.push({item_name:item.product_name, quantity:item.quantity, price});
    }
    if (rush_fee > 0) items.push({item_name:"Rush production", quantity:1, price:rush_fee});
    if (round(items.reduce((value, item) => value + item.price * item.quantity, 0)) !== subtotal) return null;
    return {value:subtotal, tax, shipping, items};
  } catch {
    return null;
  }
}

export async function checkoutStatus(db:any,url:string,service:string,req:CheckoutRequest,finish:boolean){
  if(!req.checkout_method)return null;
  let orderId:string|null=null;
  if(req.converted_estimate_id){
    const query=await db.from("orders").select("id").eq("estimate_id",req.converted_estimate_id).maybeSingle();
    if(query.error)throw query.error;
    orderId=query.data?.id??null;
  }else if(finish){
    const converted=await db.rpc("oct_create_website_checkout",{p_request:req.id});
    if(converted.error)throw converted.error;
    orderId=converted.data;
  }
  if(!orderId)return {pending:true,payment_method:req.checkout_method};
  const {data:order,error}=await db.from("orders").select("status,total,order_number,quote_review").eq("id",orderId).single();
  if(error||order?.quote_review?.checkout_method!==req.checkout_method)throw Error("Order could not be verified");
  const {data:payment,error:paymentError}=await db.from("payments").select("id").eq("order_id",orderId).eq("status","paid").eq("provider",req.checkout_method).eq("amount",order.total).limit(1).maybeSingle();
  if(paymentError)throw paymentError;
  const record={order_number:order.order_number,total:Number(order.total),status:order.status,
    payment_method:req.checkout_method,paid:!!payment};
  if(payment)return {...record,pending:false,purchase:await purchaseDetails(db,orderId,order.quote_review.financials)};
  if(order.status!=="awaiting_payment")return {...record,pending:false};
  if(req.checkout_method==="zelle"){
    const settings=await checkoutSettings(db);
    return settings?.zelle_name&&settings.zelle_recipient?{...record,pending:false,zelle:{name:settings.zelle_name,recipient:settings.zelle_recipient}}:
      {...record,pending:true};
  }
  const {data:invoice,error:invoiceError}=await db.from("oct_paypal_live_invoices")
    .select("payment_url,paypal_status").eq("order_id",orderId).maybeSingle();
  if(invoiceError)throw invoiceError;
  const storedLink=["SENT","UNPAID","PAYMENT_PENDING","PARTIALLY_PAID"].includes(invoice?.paypal_status)?paymentLink(invoice.payment_url):null;
  if(storedLink&&!finish)return {...record,pending:false,payment_url:storedLink};
  if(finish){
    try {
      const res=await fetch(url+"/functions/v1/oct-paypal-live",{method:"POST",
        headers:{"Content-Type":"application/json",Authorization:"Bearer "+service,apikey:service},
        body:JSON.stringify({action:"issue_checkout",order_id:orderId}),signal:AbortSignal.timeout(36000)});
      if(res.ok){
        const data=await res.json(),link=paymentLink(data.payment_url);
        if(data.paid===true)return {...record,paid:true,pending:false,payment_url:link,
          purchase:await purchaseDetails(db,orderId,order.quote_review.financials)};
        if(link)return {...record,pending:false,payment_url:link};
      }
    }catch{} // The existing invoice lease can be retried using the same order.
  }
  return storedLink?{...record,pending:false,payment_url:storedLink}:{...record,pending:true};
}
