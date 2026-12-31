import {mountSessionNotebook} from '../session-notebook.js';

const storageKey='sb-session-notebook-demo-v1';
const views=document.querySelector('.workspaces');
const sessions=[
 {id:'demo-9',label:'Session 9 · 31 December'},
 {id:'demo-8',label:'Session 8 · 29 December'},
];
const blank=()=>({revision:0,notes:'',privateNotes:'',reminder:'',share:false});
const seed={
 'demo-9':{
  coach:{...blank(),revision:1,share:true,notes:'Grammar · I’ve worked here since May. Use since for the starting point and for for the duration.\nSpeaking · Explain a change at work in three sentences.',reminder:'Practise the 30-second work update before class.'},
  learner:{...blank(),revision:1,share:true,notes:'My example · I’ve worked here for eight months.\nQuestion · Can I use since with “I moved here”?',reminder:'Ask about since + a full sentence.'}
 },
 'demo-8':{coach:{...blank(),revision:1,share:true,notes:'Practise asking for clarification. Try “Do you mean the meeting is on Tuesday?”'},learner:blank()}
};
let fallback=structuredClone(seed);
function read() {
 try{return JSON.parse(localStorage.getItem(storageKey))||structuredClone(seed);}
 catch{return structuredClone(fallback);}
}
function write(next){fallback=next;try{localStorage.setItem(storageKey,JSON.stringify(next));}catch{}}
const channel=new EventTarget();
window.addEventListener('storage',event=>{if(event.key===storageKey)channel.dispatchEvent(new Event('change'));});
function service(role) {
 return {
  async list(selected) {
   const item=sessions.find(entry=>entry.id===selected)||sessions[0];
   const states=read()[item.id];
   const section=key=>{
    const value=states[key];
    if(key===role)return value;
    return value.share ? {...value,privateNotes:''} : blank();
   };
   return {sessions,session:{...item,coach:section('coach'),learner:section('learner')}};
  },
  async save(id, next) {
   const update=()=>{
    const records=read();
    if(records[id][role].revision!==next.revision)throw Error('These notes changed in another tab. Reopen this session before saving.');
    records[id][role]={...next,revision:next.revision+1};
    write(records);
   };
   if(navigator.locks)await navigator.locks.request(storageKey,update);
   else update();
  },
  subscribe(listener){channel.addEventListener('change',listener);return ()=>channel.removeEventListener('change',listener);}
 };
}
for(const role of ['coach','learner']){
 mountSessionNotebook(document.querySelector('#'+role),{
  role,service:service(role),onSaved:()=>channel.dispatchEvent(new Event('change'))
 });
}
const buttons=[...document.querySelectorAll('.role-picker button')];
function show(view){views.dataset.view=view;for(const button of buttons)button.setAttribute('aria-pressed',String(button.dataset.view===view));}
for(const button of buttons)button.onclick=()=>show(button.dataset.view);
if(matchMedia('(max-width: 650px)').matches)show('learner');
