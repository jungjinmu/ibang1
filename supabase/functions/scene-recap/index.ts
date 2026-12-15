// Consented reduced-input Set A run. Only numeric quota reservations are persisted.
import "./flow.js";

const AB = (globalThis as unknown as { IbangAB: any }).IbangAB;
const env = (key: string) => Deno.env.get(key) ?? "";
const MAX_REQUEST_BYTES = 40_000;
const DAILY_HARD_CAP = 20;
const origins = new Set(["https://thisbang.com", env("SCENE_RECAP_ORIGIN") || "https://knmseo.github.io"]);

Deno.serve(async request => {
  const origin=request.headers.get("Origin")||"";
  const headers = {"Content-Type":"application/json","Cache-Control":"no-store","Vary":"Origin",
    "Access-Control-Allow-Methods":"POST, OPTIONS","Access-Control-Allow-Headers":"content-type",
    ...(origins.has(origin)?{"Access-Control-Allow-Origin":origin}:{})};
  const json = (status: number, body: unknown) => new Response(JSON.stringify(body), {status,headers});
  if (!origins.has(origin)) return json(403,{error:"origin"});
  if (request.method === "OPTIONS") return new Response(null,{status:204,headers});
  if (request.method !== "POST") return json(405,{error:"method"});
  const service=env("SUPABASE_SERVICE_ROLE_KEY"), project=env("SUPABASE_URL"), key=env("OPENAI_API_KEY");
  const daily=Number(env("SCENE_RECAP_DAILY_CALLS"));
  if (env("SCENE_RECAP_ENABLED")!=="true"||!service||!project||!key||!Number.isInteger(daily)||daily<1||daily>DAILY_HARD_CAP)
    return json(503,{error:"unavailable"});
  try {
    const reader = request.body?.getReader();
    if (!reader) return json(400,{error:"invalid"});
    const decoder = new TextDecoder();
    let size=0, body="";
    for (;;) {
      const {value,done}=await reader.read();
      if (done) break;
      size+=value.byteLength;
      if (size>MAX_REQUEST_BYTES) { await reader.cancel();return json(413,{error:"size"}); }
      body+=decoder.decode(value,{stream:true});
    }
    const payload=JSON.parse(body+decoder.decode());
    const personal=Object.hasOwn(payload||{},"personal");
    if (payload?.consented!==true||typeof payload.run!=="string"||
        !/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/.test(payload.run)||
        !(personal?AB.validPersonal(payload.personal):AB.validPacket(payload.packet)))
      return json(400,{error:"invalid"});
    const batches=personal?[]:AB.chunks(payload.packet.messages);
    if (!personal&&batches.length!==1) return json(413,{error:"size"});
    const quota=await fetch(project+"/rest/v1/rpc/ibang_reserve_scene_recap",{
      method:"POST",headers:{"Content-Type":"application/json",Authorization:"Bearer "+service,apikey:service},
      body:JSON.stringify({p_run:payload.run,p_calls:batches.length+1,p_limit:daily}),signal:AbortSignal.timeout(5000)
    });
    if (!quota.ok) return json(503,{error:"quota"});
    if (await quota.json()!=="reserved") return json(429,{error:"quota"});

    const ask=async(kind:string,input:unknown)=>{
      const response=await fetch("https://api.openai.com/v1/responses",{
        method:"POST",headers:{"Content-Type":"application/json",Authorization:"Bearer "+key},
        signal:AbortSignal.timeout(55000),
        body:JSON.stringify(AB.requestBody(kind,env("SCENE_RECAP_MODEL")||"gpt-6-luna",input))
      });
      if (!response.ok) throw Error("provider");
      const result=await response.json();
      if (result.status!=="completed") throw Error("incomplete");
      const text=(result.output||[]).filter((item:any)=>item.type==="message").flatMap((item:any)=>item.content)
        .filter((item:any)=>item.type==="output_text").map((item:any)=>item.text).join("");
      return JSON.parse(text);
    };
    if(personal)return json(200,{drafts:AB.personalDrafts(payload.personal,await ask("personal",{cards:payload.personal}))});
    return json(200,{cards:await AB.fullArm(payload.packet,batches,ask)});
  } catch {
    return json(502,{error:"scene_recap_failed"});
  }
});
