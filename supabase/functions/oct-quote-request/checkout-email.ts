import { customerButton, customerEmail, escapeHtml } from "./customer-email.ts";

const copy = {
  en: {
    locale: "en-US", saved: "We received your order", reminders: ["Payment reminder", "Your order is still open", "Final payment reminder"],
    hello: "Hi", received: "Your order is saved. Use the link below to check its status or complete payment.",
    waiting: "Your order is still awaiting payment. Use the link below to continue where you left off.",
    final: "Your order is still awaiting payment. Please pay within 24 hours to keep it open.",
    help: "If you had trouble paying or need help with your order, reply to this email.",
    button: "View order and payment options", order: "Order", preview: "Your garment preview",
    rows: ["Customer", "Company", "Phone", "Garment", "Color", "Quantity", "Sizes", "Front print", "Back print",
      "Delivery", "Production time after payment", "Apparel subtotal", "Rush fee", "Sales tax", "Shipping", "Total", "Payment method"],
    pickup: "Local pickup", standard: "Standard", rush: "Rush", days: "working days", front: "Front", back: "Back",
  },
  pt: {
    locale: "pt-BR", saved: "Recebemos seu pedido", reminders: ["Lembrete de pagamento", "Seu pedido continua em aberto", "Último lembrete de pagamento"],
    hello: "Olá", received: "Seu pedido foi salvo. Use o link abaixo para consultar o status ou concluir o pagamento.",
    waiting: "Seu pedido ainda aguarda pagamento. Use o link abaixo para continuar de onde parou.",
    final: "Seu pedido ainda aguarda pagamento. Pague em até 24 horas para mantê-lo em aberto.",
    help: "Se teve dificuldade para pagar ou precisa de ajuda com o pedido, responda a este e-mail.",
    button: "Ver pedido e opções de pagamento", order: "Pedido", preview: "Sua prévia da peça",
    rows: ["Cliente", "Empresa", "Telefone", "Modelo", "Cor", "Quantidade", "Tamanhos", "Estampa na frente", "Estampa nas costas",
      "Entrega", "Prazo de produção após pagamento", "Subtotal das peças", "Taxa de urgência", "Imposto", "Frete", "Total", "Forma de pagamento"],
    pickup: "Retirada local", standard: "Padrão", rush: "Urgente", days: "dias úteis", front: "Frente", back: "Costas",
  },
  es: {
    locale: "es-US", saved: "Recibimos tu pedido", reminders: ["Recordatorio de pago", "Tu pedido sigue abierto", "Último recordatorio de pago"],
    hello: "Hola", received: "Tu pedido está guardado. Usa el enlace de abajo para consultar su estado o completar el pago.",
    waiting: "Tu pedido sigue pendiente de pago. Usa el enlace de abajo para continuar.",
    final: "Tu pedido sigue pendiente de pago. Paga dentro de 24 horas para mantenerlo abierto.",
    help: "Si tuviste problemas para pagar o necesitas ayuda con tu pedido, responde a este correo.",
    button: "Ver pedido y opciones de pago", order: "Pedido", preview: "Tu vista previa de la prenda",
    rows: ["Cliente", "Empresa", "Teléfono", "Prenda", "Color", "Cantidad", "Tallas", "Estampado frontal", "Estampado trasero",
      "Entrega", "Tiempo de producción después del pago", "Subtotal de prendas", "Cargo urgente", "Impuesto", "Envío", "Total", "Forma de pago"],
    pickup: "Retiro local", standard: "Estándar", rush: "Urgente", days: "días hábiles", front: "Frente", back: "Espalda",
  },
};

export type PreviewSide = "front" | "back";
export type CheckoutQuote = {
  id: string; email: string; request_key: string; customer_name: string; company: string | null;
  phone: string; product: string; color: string; quantity: number; sizes: Record<string, number>;
  front_print: string; back_print: string; front_dimensions: PrintDetails; back_dimensions: PrintDetails;
  delivery: string; shipping_address: string | null; production_days: number; production_mode: string;
  checkout_method: "paypal" | "zelle"; website_pricing: {
    checkout_language?: string; apparel_subtotal?: number; subtotal: number; rush_fee: number; tax: number; shipping: number;
  };
};
type PrintDetails = {width?: string; height?: string; customer_preview_path?: string; design?: {
  width?: number; height?: number; customer_preview_path?: string;
}};
export type CheckoutPreview = {side: PreviewSide; filename: string; content: string; content_id: string; content_type: "image/jpeg"};

const escape = (value: unknown) => escapeHtml(value).replaceAll("\n", "<br>");

export function checkoutEmail(quote: CheckoutQuote, orderNumber: string, total: number, stage: number,
  previews: CheckoutPreview[]) {
  const language = quote.website_pricing?.checkout_language;
  const lang = language === "es" || language === "pt" ? language : "en";
  const t = copy[lang];
  const dollars = new Intl.NumberFormat(t.locale, {style:"currency", currency:"USD"});
  const money = (value: number) => Number.isFinite(Number(value))&&value!=null ? dollars.format(Number(value)) : "";
  const status = stage === 0 ? t.received : stage === 3 ? t.final : t.waiting;
  const subject = (stage === 0 ? t.saved : t.reminders[stage-1]) + " · " + orderNumber;
  const link = "https://orlandocustomtees.com/" + (lang === "en" ? "" : lang + "/") + "quote.html#checkout=" + encodeURIComponent(quote.request_key);
  const sizes = Object.entries(quote.sizes).filter(([,quantity])=>quantity>0).map(([size,quantity])=>size+" × "+quantity).join(" · ");
  const print = (placement: string, dimensions: PrintDetails) => {
    if(!placement||placement==="None")return "";
    const width=dimensions?.design?.width??dimensions?.width;
    const height=dimensions?.design?.height??dimensions?.height;
    return width&&height?placement+" · "+width+" × "+height+" in":placement;
  };
  const pricing = quote.website_pricing;
  const values = [
    quote.customer_name,quote.company,quote.phone,quote.product,quote.color,quote.quantity,sizes,
    print(quote.front_print,quote.front_dimensions),print(quote.back_print,quote.back_dimensions),
    quote.delivery==="shipping"?quote.shipping_address:t.pickup,
    (quote.production_mode==="rush"?t.rush:t.standard)+" · "+quote.production_days+" "+t.days,
    money(pricing.apparel_subtotal??pricing.subtotal-pricing.rush_fee),money(pricing.rush_fee),
    money(pricing.tax),money(pricing.shipping),money(total),quote.checkout_method==="zelle"?"Zelle":"PayPal",
  ];
  const rows=t.rows.map((label,index)=>[label,values[index]] as const).filter(([,value])=>value!=null&&value!=="");
  const table='<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="border-collapse:collapse">'+
    rows.map(([label,value])=>'<tr><th scope="row" align="left" style="padding:8px 9px;border-bottom:1px solid #dbe6ee;color:#435970">'+
      escape(label)+'</th><td style="padding:8px 9px;border-bottom:1px solid #dbe6ee">'+escape(value)+'</td></tr>').join("")+'</table>';
  const images=previews.length?'<h2 style="font-size:18px;margin:22px 0 10px">'+escape(t.preview)+'</h2>'+
    previews.map(preview=>'<p style="margin:10px 0"><strong>'+escape(t[preview.side])+'</strong><br><img width="340" src="cid:'+
      escape(preview.content_id)+'" alt="'+escape(t[preview.side])+'" style="display:block;width:100%;max-width:340px;height:auto;border:1px solid #dbe6ee;border-radius:8px"></p>').join(""):"";

  return {
    subject,
    html:customerEmail({title:stage===0?t.saved:t.reminders[stage-1],preheader:status,label:t.order+" · "+orderNumber,
      content:"<p>"+escape(t.hello+" "+quote.customer_name)+",</p><p>"+escape(status)+"</p>"+
        customerButton(t.button,link)+table+images+"<p>"+escape(t.help)+"</p>",
    }).replace('<html lang="en">','<html lang="'+lang+'">'),
    text:[t.hello+" "+quote.customer_name+",",status,t.order+" "+orderNumber,
      ...rows.map(([label,value])=>label+" — "+value),link,t.help].join("\n\n"),
    attachments:previews.map(({side:_side,...attachment})=>attachment),
  };
}
