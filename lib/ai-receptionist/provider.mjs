function validEndpoint(raw){
 if(typeof raw!=="string"||!raw.trim())throw new Error("ai_provider_url_missing");
 let url;try{url=new URL(raw);}catch{throw new Error("ai_provider_url_invalid");}
 const host=url.hostname.replace(/^\[|\]$/g,""),loopback=["localhost","127.0.0.1","::1"].includes(host);
 if(url.protocol!=="https:"&&!(url.protocol==="http:"&&loopback))throw new Error("ai_provider_https_required");
 if(url.username||url.password)throw new Error("ai_provider_url_credentials_forbidden");
 return url.toString();
}
export function resolveAiProviderConfig(env=process.env){
 const endpoint=env.NEMATISPORT_AI_CHAT_COMPLETIONS_URL,key=env.NEMATISPORT_AI_API_KEY,model=env.NEMATISPORT_AI_MODEL;
 if(!endpoint||!key||!model)return null;
 if(typeof key!=="string"||key.length<8||key.length>4096)throw new Error("ai_provider_key_invalid");
 if(typeof model!=="string"||!model.trim()||model.length>120||/[\r\n]/.test(model))throw new Error("ai_provider_model_invalid");
 return {endpoint:validEndpoint(endpoint),apiKey:key,model};
}
export async function generateAiReply({messages,env=process.env,fetchImpl=fetch}){
 const config=resolveAiProviderConfig(env);if(!config)throw new Error("ai_provider_not_configured");
 const response=await fetchImpl(config.endpoint,{method:"POST",headers:{"content-type":"application/json",authorization:"Bearer "+config.apiKey},body:JSON.stringify({model:config.model,messages,temperature:.2,max_tokens:700,stream:false}),signal:AbortSignal.timeout(20000)});
 if(!response.ok)throw new Error("ai_provider_http_"+response.status);
 const payload=await response.json(),content=payload?.choices?.[0]?.message?.content;
 if(typeof content!=="string"||!content.trim())throw new Error("ai_provider_empty_response");
 return {text:content.trim().slice(0,12000),model:config.model};
}
