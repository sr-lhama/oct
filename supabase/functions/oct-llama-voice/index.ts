// The previous push-to-talk voice mode has been retired. Text chat remains available.
Deno.serve(req=>{
 const origin=req.headers.get("origin")||"";
 const allowed=origin==="https://orlandocustomtees.com"||origin==="https://www.orlandocustomtees.com";
 const headers={"Access-Control-Allow-Origin":allowed?origin:"https://orlandocustomtees.com","Access-Control-Allow-Headers":"authorization, apikey, content-type, x-client-info, x-oct-session, x-oct-language","Access-Control-Allow-Methods":"POST, OPTIONS","Content-Type":"application/json","Cache-Control":"no-store","Vary":"Origin"};
 if(!allowed)return new Response(JSON.stringify({error:"Origin not allowed"}),{status:403,headers});
 if(req.method==="OPTIONS")return new Response(null,{status:204,headers});
 return new Response(JSON.stringify({error:"Previous voice mode retired. Please use text chat."}),{status:410,headers});
});
