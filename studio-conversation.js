import {createStudioRoleplay} from './studio-roleplay-view.js?v=studio-practice-136';
export {STUDIO_SCENES,STUDIO_LEVELS,STUDIO_TOPICS,studioPrompt,studioHistory,studioGuidedReply,createStudioSession} from './studio-roleplay-data.js?v=studio-practice-136';
export async function createLocalStudioEngine(win,onProgress,{signal}={}){
 if(!win.navigator.gpu)throw Error('This browser cannot run on-device AI. Try an up-to-date Chrome or Edge browser, or use Guided practice below.');
 signal?.throwIfAborted();const adapter=await win.navigator.gpu.requestAdapter();if(!adapter)throw Error('On-device AI is unavailable on this device. Guided practice is ready to use.');
 const model=adapter.features.has('shader-f16')?'SmolLM2-360M-Instruct-q4f16_1-MLC':'SmolLM2-360M-Instruct-q4f32_1-MLC';
 const {CreateWebWorkerMLCEngine}=await import('https://cdn.jsdelivr.net/npm/@mlc-ai/web-llm@0.2.89/lib/index.js');
 signal?.throwIfAborted();const worker=new win.Worker(new URL('./studio-ai-worker.js?v=guide-132',import.meta.url),{type:'module'});let engine;let abort;const cancelled=new Promise((_,reject)=>{abort=()=>{worker.terminate();reject(new win.DOMException('Stopped','AbortError'));};signal?.addEventListener('abort',abort,{once:true});});
 try{engine=await Promise.race([cancelled,CreateWebWorkerMLCEngine(worker,model,{initProgressCallback:value=>onProgress(value.text,value.progress)},{context_window_size:2048})]);}catch(error){worker.terminate();throw error;}finally{signal?.removeEventListener('abort',abort);}
 return {async reply(messages,onToken){const stream=await engine.chat.completions.create({messages,stream:true,max_tokens:90,temperature:.65});let text='';for await(const chunk of stream){text+=chunk.choices[0]?.delta?.content||'';onToken(text);}return text.trim();},interrupt(){engine.interruptGenerate();},async dispose(){engine.interruptGenerate();try{await engine.unload();}finally{worker.terminate();}}};
}
export function createStudioConversation(doc,{engineFactory=createLocalStudioEngine}={}){return createStudioRoleplay(doc,{engineFactory});}
