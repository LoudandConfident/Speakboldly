import {createStudioRoleplay} from './studio-roleplay-view.js?v=studio-coach-controls-1';
export {STUDIO_SCENES,STUDIO_LEVELS,STUDIO_TOPICS,studioPrompt,studioHistory,studioGuidedReply,createStudioSession} from './studio-roleplay-data.js?v=studio-practice-136';
export async function generateStudioReply(engine,messages,onToken=()=>{},{editing=false}={}){
 const stream=await engine.chat.completions.create({messages,stream:true,max_tokens:editing?512:160,temperature:editing?0.1:0.35});let text='',finish='';
 for await(const chunk of stream){text+=chunk.choices[0]?.delta?.content||'';finish=chunk.choices[0]?.finish_reason||finish;onToken(text);}
 if(editing&&finish==='length')throw Error('The suggestion stopped early. Try a shorter passage.');return text.trim();
}
export async function createLocalStudioEngine(win,onProgress,{signal,purpose='conversation'}={}){
 if(!win.navigator.gpu)throw Error('This browser cannot run on-device AI. Try an up-to-date Chrome or Edge browser, or use Guided practice below.');
 signal?.throwIfAborted();const adapter=await win.navigator.gpu.requestAdapter();if(!adapter)throw Error('On-device AI is unavailable on this device. Guided practice is ready to use.');
 const family=purpose==='editing'?'Qwen2.5-0.5B-Instruct':'Qwen2.5-1.5B-Instruct';
 const model=family+(adapter.features.has('shader-f16')?'-q4f16_1-MLC':'-q4f32_1-MLC');
 const {CreateWebWorkerMLCEngine}=await import('https://cdn.jsdelivr.net/npm/@mlc-ai/web-llm@0.2.89/lib/index.js');
 signal?.throwIfAborted();const worker=new win.Worker(new URL('./studio-ai-worker.js?v=guide-132',import.meta.url),{type:'module'});let engine;let abort;const cancelled=new Promise((_,reject)=>{abort=()=>{worker.terminate();reject(new win.DOMException('Stopped','AbortError'));};signal?.addEventListener('abort',abort,{once:true});});
 try{engine=await Promise.race([cancelled,CreateWebWorkerMLCEngine(worker,model,{initProgressCallback:value=>onProgress(value.text,value.progress)},{context_window_size:2048})]);}catch(error){worker.terminate();throw error;}finally{signal?.removeEventListener('abort',abort);}
 return {reply:(messages,onToken)=>generateStudioReply(engine,messages,onToken),edit:(messages,onToken)=>generateStudioReply(engine,messages,onToken,{editing:true}),interrupt(){engine.interruptGenerate();},async dispose(){engine.interruptGenerate();try{await engine.unload();}finally{worker.terminate();}}};
}
export function createStudioConversation(doc,options){return createStudioRoleplay(doc,{...options,createEngine:(progress,signal)=>createLocalStudioEngine(doc.defaultView,progress,{signal})});}
