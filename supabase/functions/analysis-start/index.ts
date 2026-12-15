import { createClient } from "npm:@supabase/supabase-js@2";

const origin="https://thisbang.com";
const headers={"Access-Control-Allow-Origin":origin,"Access-Control-Allow-Methods":"POST, OPTIONS",
  "Access-Control-Allow-Headers":"apikey, content-type","Vary":"Origin","Cache-Control":"no-store"};
const empty=(status:number)=>new Response(null,{status,headers});
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

Deno.serve(async req=>{
 if(req.headers.get("origin")!==origin)return empty(403);
 if(req.method==="OPTIONS")return empty(204);
 if(req.method!=="POST")return empty(405);
 if(Deno.env.get("ECONOMICS_METRICS_ENABLED")!=="true")return empty(503);
 if(!req.body||Number(req.headers.get("content-length"))>80)return empty(400);
 const reader=req.body.getReader(),bytes=new Uint8Array(80);
 let size=0,id;
 try{
  for(;;){
   const {value,done}=await reader.read();
   if(done)break;
   if(value.length>bytes.length-size){await reader.cancel();return empty(400);}
   bytes.set(value,size);size+=value.length;
  }
  const input=JSON.parse(new TextDecoder().decode(bytes.subarray(0,size)));
  if(!input||typeof input.id!=="string"||Object.keys(input).length!==1||!uuid.test(input.id))return empty(400);
  id=input.id;
 }catch{return empty(400);}finally{reader.releaseLock();}
 try{
  const url=Deno.env.get("SUPABASE_URL"),key=Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if(!url||!key)return empty(503);
  const db=createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false}});
  const {data,error}=await db.rpc("ibang_count_analysis_start",{p_id:id});
  if(error?.code==="P0031")return empty(429);
  return empty(!error&&data===true?204:503);
 }catch{return empty(503);}
});
