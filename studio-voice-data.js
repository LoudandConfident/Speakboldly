export const VOICE_STORAGE_KEY='sb-studio-voice-daily-v1';
export const VOICE_MINUTE=60000;
const prompts=[
 [
  ['A better morning','Describe your usual morning. What would make it a little better?'],
  ['A place to unwind','Describe a place where you feel comfortable and what you do there.'],
  ['Your kind of weekend','Talk about your ideal weekend, from the first morning to the last evening.'],
  ['A useful habit','Describe a habit that helps you and how you made it part of your day.'],
  ['Something worth keeping','Describe an object you value and explain why it matters to you.'],
  ['A meal with a story','Describe a meal you enjoy and a memory connected to it.'],
  ['Your daily soundtrack','Talk about the music, sounds or quiet moments that shape your day.'],
  ['A little local guide','Describe your neighbourhood and recommend one place to a visitor.']
 ],
 [
  ['A small surprise','Tell the story of a time something turned out differently from what you expected.'],
  ['A lesson from a mistake','Describe a small mistake, what happened next and what you learned.'],
  ['A memorable journey','Tell the story of a journey. Include one detail that stayed with you.'],
  ['Someone who helped','Describe a time someone helped you and how you felt afterwards.'],
  ['Trying something new','Tell us about the first time you tried an unfamiliar activity.'],
  ['A moment of courage','Describe a time you spoke up or did something that made you nervous.'],
  ['An ordinary good day','Tell the story of a simple day that you remember fondly.'],
  ['A plan that changed','Describe a plan that changed at the last minute and how you adapted.']
 ],
 [
  ['Explain it simply','Explain how to make a drink or snack to someone trying it for the first time.'],
  ['Teach a tiny skill','Explain a useful skill you know, one clear step at a time.'],
  ['Recommend a story','Recommend a book, film or series without giving away the ending.'],
  ['A helpful tool','Explain how an app or everyday tool makes something easier for you.'],
  ['Make a visitor feel at home','Explain one local custom to someone visiting your country.'],
  ['Plan a day out','Suggest a day out. Explain where to go, what to do and how to get there.'],
  ['A good recommendation','Recommend a place to eat and explain who would enjoy it.'],
  ['How I learn','Explain what helps you learn something new. Give a practical example.']
 ],
 [
  ['Your view, your reasons','Is it better to plan a trip carefully or leave room for surprises? Explain your view.'],
  ['A quieter life?','Would you rather live in a busy city or a quieter place? Give your reasons.'],
  ['Learning beyond a classroom','Talk about something useful people can learn outside school.'],
  ['One thing to change','What small change would make your community better, and why?'],
  ['Time or convenience?','When is it worth taking the slower option? Give an example.'],
  ['A skill for the future','Which skill would you like to develop over the next year, and why?'],
  ['What makes a good friend?','Describe two qualities you value in a friend, with an example.'],
  ['A different perspective','Describe an opinion you changed after learning something new.']
 ],
 [
  ['Make yourself understood','Imagine your order is wrong. Explain the problem politely and ask for a solution.'],
  ['Welcome a new colleague','Introduce yourself to a new colleague and explain how you could help them settle in.'],
  ['A change of plans','Leave a friendly message explaining why you need to rearrange a meeting.'],
  ['Check in with confidence','Imagine arriving at a hotel. Explain your booking and ask two useful questions.'],
  ['Your next opportunity','Introduce yourself for an opportunity and explain one strength with an example.'],
  ['An invitation','Invite a friend to an event. Explain what it is, why they might enjoy it and the plan.'],
  ['Ask for clarification','Explain a task you need help with and ask clear questions about what to do next.'],
  ['A thoughtful thank-you','Thank someone for something specific and explain the difference it made.']
 ]
];
export function voiceDateKey(date=new Date()){return date.getFullYear()+'-'+String(date.getMonth()+1).padStart(2,'0')+'-'+String(date.getDate()).padStart(2,'0');}
export function dailyVoiceTasks(date=new Date()){
 const day=Math.floor(Date.UTC(date.getFullYear(),date.getMonth(),date.getDate())/86400000),key=voiceDateKey(date);
 return prompts.map((pool,index)=>{const slot=((day+index*3)%pool.length+pool.length)%pool.length,[title,prompt]=pool[slot];return {id:key+'-'+index+'-'+slot,title,prompt};});
}
export function voiceTaskReady(task){return task.spokenMs>=VOICE_MINUTE&&Boolean(task.text.trim())&&task.reviewed&&(task.us&&task.uk||task.audioSkipped)&&task.repeated;}
export function loadVoiceDay(raw,date=new Date()){
 const tasks=dailyVoiceTasks(date),fresh={version:1,date:voiceDateKey(date),index:0,items:tasks.map(task=>({...task,text:'',spokenMs:0,reviewed:false,us:false,uk:false,audioSkipped:false,repeated:false,repeatText:'',complete:false}))};let data;
 try{data=typeof raw==='string'?JSON.parse(raw):raw;}catch{return fresh;}
 if(!data||data.version!==1||data.date!==fresh.date||!Array.isArray(data.items))return fresh;
 for(let i=0;i<tasks.length;i++){const saved=data.items[i],item=fresh.items[i];if(saved?.id!==item.id)continue;item.text=String(saved.text||'').slice(0,6000);item.repeatText=String(saved.repeatText||'').slice(0,6000);item.spokenMs=Math.max(0,Math.min(VOICE_MINUTE,Number(saved.spokenMs)||0));item.reviewed=saved.reviewed===true&&Boolean(item.text.trim())&&item.spokenMs>=VOICE_MINUTE;for(const name of ['us','uk','audioSkipped','repeated'])item[name]=item.reviewed&&saved[name]===true;item.complete=saved.complete===true&&voiceTaskReady(item);}
 const first=fresh.items.findIndex(item=>!item.complete),limit=first===-1?4:first;fresh.index=Math.min(Math.max(0,Number.isInteger(data.index)?data.index:0),limit);return fresh;
}
export function setVoiceText(task,value){const text=String(value).slice(0,6000);if(text!==task.text){task.text=text;task.reviewed=task.us=task.uk=task.audioSkipped=task.repeated=task.complete=false;task.repeatText='';}return text;}
export function voiceForAccent(voices,accent){const language=accent==='us'?'en-us':'en-gb',matches=voices.filter(voice=>String(voice.lang).replace('_','-').toLowerCase()===language);return matches.find(voice=>/natural|google|microsoft/i.test(voice.name))||matches[0]||null;}
export function voiceSpeechChunks(value,max=180){const words=String(value).trim().split(/\s+/).filter(Boolean),chunks=[];let part='';for(const word of words){if(part&&part.length+word.length+1>max){chunks.push(part);part='';}if(word.length>max){if(part){chunks.push(part);part='';}for(let i=0;i<word.length;i+=max)chunks.push(word.slice(i,i+max));}else part+=(part?' ':'')+word;}if(part)chunks.push(part);return chunks;}
