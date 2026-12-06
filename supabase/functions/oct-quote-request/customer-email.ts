const previewSite = "https://sr-lhama.github.io/oct/";
const configuredSite = Deno.env.get("OCT_PUBLIC_SITE_URL");
const customerSite = configuredSite?.startsWith("https://") ? configuredSite.replace(/\/+$/, "") + "/" : previewSite;

export function customerPortal(orderId?: string) {
  return customerSite + "customer.html" + (orderId ? "?order=" + encodeURIComponent(orderId) : "");
}

export const escapeHtml = (value: unknown) => String(value ?? "").replace(/[&<>"']/g, (character) => (
  {"&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;"}[character]!
));

export function customerButton(label: string, url: string) {
  return '<p style="margin:23px 0"><a href="' + escapeHtml(url) + '" style="display:inline-block;padding:14px 22px;border-radius:8px;background:#153754;color:#fff;text-decoration:none;font-weight:bold">' + escapeHtml(label) + '</a></p>';
}

export function customerEmail({title, preheader, label, content}: {
  title: string; preheader: string; label: string; content: string;
}) {
  return '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>' + escapeHtml(title) + '</title></head>' +
    '<body style="margin:0;background:#f2f7fb;font:16px Arial,sans-serif;color:#172b43"><div style="display:none;max-height:0;overflow:hidden">' + escapeHtml(preheader) + '</div>' +
    '<table role="presentation" width="100%" cellspacing="0" cellpadding="0"><tr><td align="center" style="padding:24px 10px">' +
    '<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:600px;background:#fff;border:1px solid #dbe6ee;border-top:5px solid #ed1687;border-radius:12px">' +
    '<tr><td style="padding:18px 23px;background:#fff;border-bottom:1px solid #e3edf3"><table role="presentation" width="100%" cellspacing="0" cellpadding="0"><tr>' +
    '<td><img src="' + previewSite + 'assets/images/oct-email-logo.png" width="190" alt="Orlando Custom Tees" style="display:block;max-width:100%;height:auto"></td>' + '</tr></table></td></tr>' +
    '<tr><td style="padding:22px 23px;line-height:1.55"><p style="margin:0 0 7px;color:#85506d;font-size:12px;font-weight:bold;letter-spacing:1.2px">' + escapeHtml(label) + '</p>' +
    '<h1 style="font-size:26px;line-height:1.2;margin:0 0 15px;color:#172b43">' + escapeHtml(title) + '</h1>' + content + '</td></tr>' +
    '<tr><td style="padding:17px 23px;background:#eef7fc;color:#435970;font-size:13px;line-height:1.6">Orlando Custom Tees · Orlando, FL<br>Questions? Reply to this email or contact <a href="mailto:order@orlandocustomtees.com" style="color:#07597e">order@orlandocustomtees.com</a>.</td></tr>' +
    '</table></td></tr></table></body></html>';
}

export function quoteWelcome(name: string, reference: string, summary: string) {
  return customerEmail({
    title: "We received your request",
    preheader: "Thank you for choosing Orlando Custom Tees. Your reference is " + reference + ".",
    label: "QUOTE REQUEST · " + reference,
    content: '<p>Hi ' + escapeHtml(name) + ', thanks for reaching out to Orlando Custom Tees. Our team will check garment availability, review your design details and prepare your estimate and digital mockup.</p>' +
      customerButton("Open My Account", customerPortal()) +
      '<p style="font-size:14px">Use the same email address you entered on your request. We’ll send you a secure sign-in link so you can follow your request and review your estimate when it’s ready.</p>' +
      '<h2 style="font-size:18px;margin-top:22px">Your request summary</h2>' + summary +
      '<p style="font-size:14px">If you need to change a detail while we’re preparing the estimate, reply to this email and include reference <strong>' + escapeHtml(reference) + '</strong>.</p>'
  });
}
