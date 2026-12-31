import {sheetLibraryRequest} from './client-sheet.js?v=shared-sheet-connection-1';
import {hubAccountSession} from './hub-account-session.js';
import {openPortalSessionNotebook,loadNotebookStyle} from './session-notebook-portal.js?v=analysis-2';

const fields={
 strength:'What went well',priority:'What to work on',practice:'Next practice',example:'Example from the session',
 improvement:'Progress observed',privateNotes:'Private instructor notes',level:'Starting English level',objectives:'Learning objectives',
 experience:'Previous English learning',speakingSample:'Initial speaking sample or reference',
 pronunciationSample:'Initial pronunciation sample or reference',material:'Book, chapter or exercise',tags:'Private intervention tags'
};
const groups={
 errors:{title:'Error bank',fields:{category:'Category',incorrect:'What the learner said',correct:'Natural correction',explanation:'Why it changes',recommendation:'Recommendation',practice:'Practice',status:'Status'}},
 pronunciation:{title:'Pronunciation',fields:{target:'IPA sound or feature',produced:'Sound produced',words:'Example words',sentences:'Example sentences',difficulty:'What was observed',articulation:'How to say it',pairs:'Minimal pairs',audio:'Reference audio URL',feedback:'Feedback',status:'Status'}},
 targets:{title:'My Current Focus',fields:{skill:'Target skill',current:'Current performance',outcome:'Desired outcome',start:'Start date',review:'Review date',exercises:'Recommended practice',criteria:'Success criteria',status:'Status',feedback:'Feedback'}}
};
const scale=['Unable to demonstrate','Needs substantial support','Developing with frequent support','Functional with occasional support','Independent and generally accurate','Consistent and confident'];
const blank={focus:'',strength:'',priority:'',practice:'',example:'',improvement:'',privateNotes:'',level:'',objectives:'',experience:'',speakingSample:'',pronunciationSample:'',material:'',tags:'',scores:{},errors:[],pronunciation:[],targets:[]};

function controls(doc){
 const el=(tag,copy='',cls='')=>Object.assign(doc.createElement(tag),{textContent:copy,className:cls});
 function button(copy,action){
  const node=el('button',copy,'sn-button');node.type='button';node.onclick=action;return node;
 }
 function input(label,control){
  const wrapper=el('label',label,'sn-analysis-field');control.setAttribute('aria-label',label);wrapper.append(control);return wrapper;
 }
 function select(items){
  const node=el('select');for(const [value,label] of items)node.add(new doc.defaultView.Option(label,value));return node;
 }
 return {el,button,input,select};
}

function workspace(doc,title){
 loadNotebookStyle(doc);
 const {el,button}=controls(doc), dialog=el('dialog','','sn-dialog sn-analysis');
 const heading=el('h2',title);heading.id='sb-analysis-heading';
 dialog.setAttribute('aria-labelledby',heading.id);
 const header=el('header','','sn-header'),body=el('div','','sn-notebook');
 const status=el('p','','sn-status');status.setAttribute('role','status');
 const close=button('Close',()=>dialog.close());
 header.append(heading,close);dialog.append(header,body,status);
 doc.body.append(dialog);
 const signout=()=>dialog.close();
 for(const event of ['portal-sign-out','student-portal-locking','instructor-portal-locking'])doc.addEventListener(event,signout);
 dialog.addEventListener('close',()=>{
  for(const event of ['portal-sign-out','student-portal-locking','instructor-portal-locking'])doc.removeEventListener(event,signout);
  dialog.remove();
 },{once:true});
 dialog.showModal();
 return {dialog,body,status,close,...controls(doc)};
}

export async function learnerSessionRequest(doc,action,values={}){
 const account=hubAccountSession(doc);
 if(!account||doc.querySelector('#portal-content')?.dataset.accountRole!=='enrolled')throw Error('Sign in as an enrolled learner.');
 const win=doc.defaultView;
 const response=await win.fetch(account.endpoint,{method:'POST',credentials:'omit',
  headers:{'Content-Type':'text/plain;charset=UTF-8'},signal:win.AbortSignal?.timeout(12000),
  body:JSON.stringify({action:'sessionNotebookLearner'+action,idToken:await account.user.getIdToken(),...values})
 });
 const data=await response.json();
 if(hubAccountSession(doc)!==account)throw Error('Sign in again to continue.');
 if(!response.ok||data.ok!==true)throw Error(data.error||'This section is unavailable.');
 return data;
}

export async function openInstructorSession(doc,{client,appointment,appointments=[],openDocument}){
 const ui=workspace(doc,'Session · '+client.name);
 const {el,button,input,select,body,status,dialog}=ui;
 const now=Date.now(),local=appointments.filter(item=>item.id&&item.clientId===client.id&&item.reminderStatus!=='cancelled')
  .sort((a,b)=>String(b.date).localeCompare(a.date))
  .map(item=>({...item,label:'Session '+item.number+' · '+item.date}));
 let alive=true,tab='notes',draftDirty=false,epoch=0;
 dialog.addEventListener('close',()=>{alive=false;});
 function canLeave(){return !draftDirty||doc.defaultView.confirm('Leave this unsaved diagnosis?');}
 dialog.addEventListener('cancel',event=>{if(!canLeave())event.preventDefault();});
 ui.close.onclick=()=>{if(canLeave())dialog.close();};
 let ready={},sessions=local;
 const call=(action,data={})=>sheetLibraryRequest('sessionNotebookCoach'+action,{clientId:client.id,...data});
 status.textContent='Loading sessions…';
 try{
  ready=await sheetLibraryRequest('sessionNotebookStatus',{});
  if(ready.analysisVersion===1)sessions=(await call('Agenda')).sessions;
 }catch{}
 if(!alive)return;
 const dateOptions=[[ 'baseline','Initial baseline'],...sessions.map(item=>[item.id,item.label])];
 const chooser=select(dateOptions);
 const latest=sessions.find(item=>(item.startsAt||Date.parse(item.date))<=now)||sessions[0];
 let selected=appointment?.id||latest?.id||'baseline';
 if(!dateOptions.some(([id])=>id===selected))selected='baseline';
 chooser.value=selected;
 const tabs=el('div','','sn-tabs'),panel=el('div','','sn-analysis-panel');
 for(const [id,title] of [['notes','Notes'],['diagnosis','Diagnosis']]){
  const choice=button(title,()=>{
   if(tab===id||!canLeave())return;
   tab=id;void draw();
  });
  choice.dataset.section=id;tabs.append(choice);
 }
 body.append(input('Session',chooser),tabs,panel);
 chooser.onchange=()=>{
  if(!canLeave()){chooser.value=selected;return;}
  selected=chooser.value;void draw();
 };
 async function draw(){
  const ticket=++epoch;draftDirty=false;panel.replaceChildren();status.textContent='';
  for(const button of tabs.children)button.setAttribute('aria-pressed',String(button.dataset.section===tab));
  if(tab==='notes'){
   if(selected==='baseline'){panel.append(el('p','Choose an appointment to open its notes. Use Diagnosis to add the initial baseline.'));return;}
   const saved=local.find(item=>item.id===selected)||sessions.find(item=>item.id===selected);
   if(ready.version===2)panel.append(button('Open live notes',()=>{
    dialog.close();openPortalSessionNotebook(doc,{role:'coach',clientId:client.id,sessionId:selected});
   }));
   if(openDocument&&saved)panel.append(button('Open notes document',()=>{try{openDocument(saved);}catch(error){status.textContent=error.message;}}));
   if(ready.version!==2)panel.append(el('p','Live notes will appear when the Clients Apps Script update is active.'));
   return;
  }
  if(ready.analysisVersion!==1){panel.append(el('p','Diagnosis will be available after the Clients Apps Script update is deployed.'));return;}
  status.textContent='Loading diagnosis…';
  try {
   const result=await call('DiagnosisGet',{sessionId:selected});
   if(!alive||ticket!==epoch)return;
   status.textContent='';
   buildDiagnosis(ui,panel,result.diagnosis,selected,async (data)=>{
    const saved=await call('DiagnosisSave',{sessionId:selected,...data});
    draftDirty=false;
    return saved.diagnosis;
   },()=>{draftDirty=true;});
  } catch(error){if(alive&&ticket===epoch)status.textContent=error.message;}
 }
 await draw();
}

function buildDiagnosis(ui,root,payload,sessionId,onSave,onEdit){
 const {el,input,select,button,status}=ui;
 const entry={...blank,...payload.entry};
 const baseline=sessionId==='baseline';
 const form=el('form','','sn-diagnosis-form');
 const scoreRows=el('div','','sn-score-rows'), inputs={};
 let revision=entry.revision||0;
 const keys=Object.entries(payload.skills).flatMap(([category,skills])=>skills.split('|').map(skill=>[category+'|'+skill,category+' · '+skill]));
 form.append(el('p','Score only the skills you observed. The 0–5 scale measures development toward this learner’s goals.'));
 if(baseline&&payload.hasBaseline)form.append(el('p','Your original published baseline remains in the assessment history.'));
 function scoreRow(key='',value=''){
  const skill=select([['','Choose a skill'],...keys]);skill.value=key;skill.dataset.scoreSkill='';
  const score=select([['','N/A · Not assessed'],...scale.map((copy,index)=>[String(index),index+' · '+copy])]);score.value=String(value);score.dataset.scoreValue='';
  const row=el('div','','sn-score-row');
  const prior=el('small');
  const showPrior=()=>{const value=payload.previousScores?.[skill.value];prior.textContent=value===undefined?'Previous score unavailable':'Previously scored '+value+'/5';};
  skill.addEventListener('change',showPrior);showPrior();
  const rating=input('Score',score);rating.append(prior);
  row.append(input('Skill',skill),rating,button('Remove',()=>{row.remove();onEdit();}));
  scoreRows.append(row);
 }
 for(const [key,value] of Object.entries(entry.scores))scoreRow(key,value);
 form.append(scoreRows,button('Add an observed skill',()=>scoreRow()));
 const suggestions=el('details','','sn-analysis-block');
 suggestions.append(el('summary','Practice suggestions'));
 const repeat=el('input');repeat.type='number';repeat.min='2';repeat.max='12';repeat.value='3';
 const recommendations=el('ul');
 function recommend(){
  recommendations.replaceChildren();
  const threshold=Number(repeat.value)||3;
  const patterns=[...payload.banks.errors,...payload.banks.pronunciation]
   .filter(item=>item.status==='Reappeared'||(item.status!=='Mastered'&&item.occurrences>=threshold));
  for(const item of patterns)recommendations.append(el('li',(item.target?'Plan a pronunciation practice for ':'Plan a correction exercise for ')+(item.target||item.incorrect)+'.'));
  const today=new Date().toISOString().slice(0,10);
  for(const item of payload.banks.targets.filter(item=>item.review<=today&&['Active','Improving'].includes(item.status))){
   recommendations.append(el('li','Review the target: '+item.outcome));
  }
  if(!recommendations.childElementCount)recommendations.append(el('li','No suggestions match the threshold yet.'));
 }
 repeat.oninput=recommend;recommend();
 suggestions.append(input('Recorded sessions before suggesting practice',repeat),recommendations);form.append(suggestions);
 const fieldKeys=baseline?Object.keys(fields):['strength','priority','practice','example','improvement','material','privateNotes','tags'];
 for(const key of fieldKeys){
  const text=el('textarea');text.rows=2;text.maxLength=key==='privateNotes'?2500:1400;text.value=entry[key]||'';
  inputs[key]=text;form.append(input(fields[key],text));
 }
 const containers={};
 for(const [key,group] of Object.entries(groups)){
  const details=el('details','','sn-analysis-block');details.append(el('summary',group.title));
  const list=el('div');containers[key]=list;
  function add(item={}){
   const row=el('fieldset','','sn-analysis-entry');
   for(const [name,label] of Object.entries(group.fields)){
    const control=name==='status'?select((key==='targets'?['Active','Improving','Mastered','Paused']:payload.statuses).map(value=>[value,value])):el('input');
    if(name==='start'||name==='review')control.type='date';
    control.name=name;control.maxLength=name==='audio'?600:850;
    if(item[name])control.value=item[name];
    row.append(input(label,control));
   }
   row.append(button('Remove entry',()=>{row.remove();onEdit();}));
   list.append(row);
  }
  for(const item of entry[key])add(item);
  const previous=(payload.banks[key]||[]).slice(0,12);
  if(previous.length){
   const reuse=select([['','Choose a previous entry'],...previous.map((item,index)=>[String(index),item.incorrect||item.target||item.outcome])]);
   details.append(input('Record another observation',reuse),button('Use previous entry',()=>{
    if(reuse.value==='')return;
    const item=previous[Number(reuse.value)];
    add({...item,status:key!=='targets'&&item.status==='Mastered'?'Reappeared':item.status});onEdit();
   }));
  }
  details.append(list,button('Add entry',()=>add()));form.append(details);
 }
 if(payload.history?.length){
  const history=el('details','','sn-analysis-block');history.append(el('summary','Assessment save history'));
  for(const item of payload.history.slice().reverse())history.append(el('p','Version '+item.revision+' · '+item.state+' · '+item.updatedAt.slice(0,10)));
  form.append(history);
 }
 const actions=el('div','','sn-tabs');
 for(const [state,title] of [['draft','Save draft'],['published','Publish to Analysis']]){
  const save=button(title,async()=>{
   const scores={};
   for(const row of scoreRows.children){
    const key=row.querySelector('[data-score-skill]').value, value=row.querySelector('[data-score-value]').value;
    if(!key||value==='')continue;
    if(Object.hasOwn(scores,key)){status.textContent='Use one score per skill per assessment.';return;}
    scores[key]=Number(value);
   }
   const data={revision,state,scores};
   for(const [key,control] of Object.entries(inputs))data[key]=control.value;
   for(const [key,list] of Object.entries(containers)){
    data[key]=[...list.children].map(row=>Object.fromEntries([...row.querySelectorAll('[name]')].map(control=>[control.name,control.value])));
   }
   form.inert=true;
   try{revision=(await onSave(data)).revision;status.textContent=state==='draft'?'Draft saved.':'Published in the learner’s Analysis.';}
   catch(error){status.textContent=error.message;}
   finally{form.inert=false;}
  });
  actions.append(save);
 }
 form.oninput=onEdit;form.onsubmit=event=>event.preventDefault();form.append(actions);root.append(form);
}

export async function openLearnerAnalysis(doc){
 const ui=workspace(doc,'Analysis');
 const {el,input,select,body,status,dialog}=ui;
 status.textContent='Loading your language profile…';
 try{
  const {entries,banks,baseline}=await learnerSessionRequest(doc,'Analysis');
  if(!dialog.open)return;
  status.textContent='';
  body.append(el('p','My Language Profile','sn-analysis-kicker'));
  if(!entries.length){body.append(el('p','Your instructor’s published observations and practice targets will appear here.'));return;}
  const range=select([['all','Entire learning history'],['4','Last four sessions'],['30','Last month'],['90','Last three months'],['custom','Custom dates']]);
  const from=el('input'),to=el('input');from.type=to.type='date';
  const dates=el('div','','sn-tabs');dates.hidden=true;dates.append(input('From',from),input('To',to));
  const list=el('div'),skill=select([['','All skills'],...[...new Set(entries.flatMap(entry=>Object.keys(entry.scores)))].sort().map(key=>[key,key.replace('|',' · ')])]);
  body.append(input('Show',range),dates,input('Skill',skill),list);
  const render=()=>{
   dates.hidden=range.value!=='custom';
   const since=date=>new Date(Date.now()-date*86400000).toISOString().slice(0,10);
   const subset=entries.filter(entry=>{
    if(range.value==='all'||range.value==='4')return true;
    if(range.value==='custom')return (!from.value||entry.date>=from.value)&&(!to.value||entry.date<=to.value);
    return entry.date>=since(Number(range.value));
   });
   const visible=(range.value==='4'?subset.filter(entry=>entry.sessionId!=='baseline').slice(0,4):subset)
    .filter(entry=>!skill.value||Object.hasOwn(entry.scores,skill.value));
   list.replaceChildren();
   const latest=new Map();
   for(const entry of visible)for(const [key,value] of Object.entries(entry.scores)){
    if(!skill.value||skill.value===key){
     if(!latest.has(key))latest.set(key,[]);
     latest.get(key).push({value,date:entry.date});
    }
   }
   if(latest.size){
    const section=el('section','','sn-analysis-block');section.append(el('h3','Skill development'));
    for(const [key,points] of latest){
     const line=el('div','','sn-skill-row'), current=points[0],initial=baseline?.scores?.[key];
     line.append(el('strong',key.replace('|',' · ')),el('p',current.value+'/5 · '+current.date+(initial!==undefined?' · Baseline '+initial+'/5':'')));
     if(points.length>1){
      const chart=doc.createElementNS('http://www.w3.org/2000/svg','svg');chart.setAttribute('viewBox','0 0 180 45');
      chart.setAttribute('role','img');chart.setAttribute('aria-label',points.slice().reverse().map(point=>point.date+': '+point.value+' out of 5').join(', '));
      const path=doc.createElementNS(chart.namespaceURI,'polyline');
      path.setAttribute('points',points.slice().reverse().map((point,index)=>[4+172*index/(points.length-1),41-7*point.value].join(',')).join(' '));
      chart.append(path);line.append(chart);
     }
     section.append(line);
    }
    list.append(section);
   }
   for(const key of ['targets','errors','pronunciation']){
    const items=key==='targets'?banks[key].filter(item=>item.status==='Active'||item.status==='Improving').slice(0,3):banks[key];
    if(!items?.length)continue;
    const block=el('details','','sn-analysis-block');block.open=key==='targets';block.append(el('summary',groups[key].title));
    for(const item of items){
     const card=el('article','','sn-analysis-entry');
     card.append(el('h4',item.outcome||item.correct||item.target),el('p',item.status));
     if(key!=='targets')card.append(el('p',item.occurrences+' recorded session'+(item.occurrences===1?'':'s')+' · Last seen '+item.lastObserved));
     for(const [field,label] of Object.entries(groups[key].fields)){
      if(['status','outcome','correct','target','audio'].includes(field)||!item[field])continue;
      card.append(el('p',label+' · '+item[field]));
     }
     if(item.audio){const audio=el('a','Open reference audio');audio.href=item.audio;audio.rel='noopener noreferrer';audio.target='_blank';card.append(audio);}
     block.append(card);
    }
    if(key==='pronunciation')block.append(ui.button('Practise in SB Studio',()=>{
     dialog.close();doc.querySelector('#portal-tab-studio')?.click();
    }));
    list.append(block);
   }
   list.append(el('h3','Session history'));
   if(!visible.length)list.append(el('p','No assessments match these filters.'));
   for(const entry of visible){
    const section=el('details','','sn-analysis-block');section.append(el('summary',entry.label));
    for(const key of Object.keys(fields))if(!['privateNotes','tags'].includes(key)&&entry[key])section.append(el('h4',fields[key]),el('p',entry[key]));
    for(const [key,value] of Object.entries(entry.scores))section.append(el('p',key.replace('|',' · ')+' · '+value+'/5'));
    list.append(section);
   }
  };
  for(const control of [range,skill,from,to])control.onchange=render;
  render();
 }catch(error){if(dialog.open)status.textContent=error.message;}
}
