import test from "node:test";
import assert from "node:assert/strict";
import {issueVisitorToken,verifyVisitorToken} from "./visitor-session.mjs";
import {resolveAiProviderConfig,generateAiReply} from "./provider.mjs";
test("visitor tokens are signed, time limited and secret-bound",()=>{
 const secret="test-secret-with-more-than-thirty-two-characters",token=issueVisitorToken(secret);
 assert.ok(verifyVisitorToken(token,secret));assert.equal(verifyVisitorToken(token,"different-secret-with-more-than-32-characters"),null);
 assert.equal(verifyVisitorToken("forged.token",secret),null);
 const expired=issueVisitorToken(secret,1000);assert.equal(verifyVisitorToken(expired,secret,100000000000),null);
});
test("AI provider requires HTTPS except loopback and rejects missing config",()=>{
 assert.equal(resolveAiProviderConfig({}),null);
 assert.throws(()=>resolveAiProviderConfig({NEMATISPORT_AI_CHAT_COMPLETIONS_URL:"http://api.example.com/v1/chat/completions",NEMATISPORT_AI_API_KEY:"12345678",NEMATISPORT_AI_MODEL:"small"}),/ai_provider_https_required/);
 assert.equal(resolveAiProviderConfig({NEMATISPORT_AI_CHAT_COMPLETIONS_URL:"http://127.0.0.1:11434/v1/chat/completions",NEMATISPORT_AI_API_KEY:"12345678",NEMATISPORT_AI_MODEL:"local"}).model,"local");
});
test("provider parses OpenAI-compatible response without exposing credentials",async()=>{
 const result=await generateAiReply({env:{NEMATISPORT_AI_CHAT_COMPLETIONS_URL:"https://llm.example.com/v1/chat/completions",NEMATISPORT_AI_API_KEY:"12345678",NEMATISPORT_AI_MODEL:"nemati-specialist"},messages:[{role:"user",content:"سلام"}],fetchImpl:async(_url,options)=>{
  assert.equal(options.method,"POST");assert.equal(JSON.parse(options.body).model,"nemati-specialist");
  return {ok:true,json:async()=>({choices:[{message:{content:"سلام، چطور می‌توانم راهنمایی کنم؟"}}]})};
 }});
 assert.equal(result.text,"سلام، چطور می‌توانم راهنمایی کنم؟");
});
