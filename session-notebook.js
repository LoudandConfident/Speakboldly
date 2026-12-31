// Shared editor used by the coach and learner workspaces. The service decides which records each role may read.
export function mountSessionNotebook(host, {role, service, initialSession = '', onSaved = () => {}}) {
 const doc = host.ownerDocument;
 const make = (tag, text = '', className = '') => Object.assign(doc.createElement(tag), {textContent:text, className});
 const coach = role === 'coach';
 const label = (name, input) => {
  const wrapper = make('label', '', 'sn-field');
  input.setAttribute('aria-label', name);wrapper.append(make('span', name), input);return wrapper;
 };
 const input = (name, max, rows) => Object.assign(make(rows ? 'textarea' : 'input'), {
  name, maxLength:max, ...(rows ? {rows} : {type:'text'})
 });
 const form = make('form', '', 'sn-form');
 const sticky = make('details', '', 'sn-sticky');
 sticky.append(make('summary','Before next class'));
 const stickyBody = make('div', '', 'sn-sticky-body');
 sticky.append(stickyBody);
 const chooser = make('select');
 const main = input('notes', 6000, 5);
 main.placeholder = coach ? 'Grammar, corrections, vocabulary, or homework…' : 'New phrases, examples, or a question for next time…';
 const privateNotes = input('privateNotes', 4000, 2);
 privateNotes.placeholder = 'Keep a note just for yourself…';
 const reminder = input('reminder', 180);
 reminder.placeholder = coach ? 'Pin one thing to practise…' : 'Pin a question or reminder…';
 const share = Object.assign(make('input'), {type:'checkbox', name:'share'});
 const shareLabel = make('label', '', 'sn-share');shareLabel.append(share, make('span',coach?'Share these notes and reminder with the learner':'Share these notes and reminder with my coach'));
 const save = Object.assign(make('button',coach?'Save coach notes':'Save my notes','sn-save'), {type:'submit'});
 const status = make('p', '', 'sn-status');status.setAttribute('role','status');
 const privateBlock = make('details', '', 'sn-private');
 privateBlock.append(make('summary','Private notes'),label(coach?'Only you can see this':'Only I can see this',privateNotes));
 const entry = make('div', '', 'sn-entry');
 const editor = make('div', '', 'sn-editor');
 editor.append(label('Session',chooser),label(coach?'Coach notes':'My notes',main),privateBlock,label(coach?'Coach reminder':'My reminder',reminder),shareLabel);
 const controls = make('div', '', 'sn-controls');controls.append(save,status);
 form.append(editor,controls);
 host.classList.add('sn-notebook');host.append(sticky,form,entry);
 if(doc.defaultView.matchMedia('(min-width: 700px)').matches)sticky.open = true;

 let session = initialSession, current = null, dirty = false, saving = false, request = 0;
 const ownRole = coach ? 'coach' : 'learner';
 function row(title, value, container) {
  const group = make('section', '', 'sn-entry-note');
  group.append(make('h4',title),make('p',value||'No notes saved yet.'));
  container.append(group);
 }
 function draw(data, replaceForm) {
  current = data;
  const own = data[ownRole];
  if(replaceForm){
   main.value=own.notes;privateNotes.value=own.privateNotes;reminder.value=own.reminder;share.checked=own.share;
   form.dataset.revision=String(own.revision);dirty=false;
  }
  stickyBody.replaceChildren();
  for(const [title,record] of [['Coach', data.coach], ['Learner', data.learner]]){
   if(record.reminder)stickyBody.append(make('small',title),make('p',record.reminder));
  }
  if(!stickyBody.childElementCount)stickyBody.append(make('p','No reminder pinned.'));
  entry.replaceChildren(make('h3','Saved session entry'));
  const paired = make('div', '', 'sn-entry-pair');
  row('Coach notes', data.coach.notes, paired);
  row(coach?'Learner notes':'My notes', data.learner.notes, paired);
  entry.append(paired);
 }
 async function refresh({force = false} = {}) {
  const epoch=++request, data=await service.list(session);
  if(epoch!==request)return;
  chooser.replaceChildren(...data.sessions.map(item=>new doc.defaultView.Option(item.label,item.id)));
  session=data.session?.id||'';chooser.value=session;
  form.hidden=!session;entry.hidden=!session;sticky.hidden=!session;
  if(!session){status.textContent='';host.dataset.empty='true';return;}
  delete host.dataset.empty;
  draw(data.session,force||!dirty);
 }
 function report(error){status.textContent=error.message||'Could not load your session notes.';}
 form.oninput=event=>{if(event.target===chooser)return;dirty=true;status.textContent='Unsaved changes';};
 chooser.onchange=()=>{
  if(dirty&&!doc.defaultView.confirm('Discard your unsaved changes?')){chooser.value=session;return;}
  session=chooser.value;current=null;
  void refresh({force:true}).catch(report);
 };
 form.onsubmit=async event=>{
  event.preventDefault();
  if(!current||saving)return;
  saving=true;save.disabled=true;editor.inert=true;
  status.textContent='Saving…';
  try{
   await service.save(session,{
    revision:Number(form.dataset.revision),notes:main.value,privateNotes:privateNotes.value,
    reminder:reminder.value,share:share.checked
   });
   await refresh({force:true});
   status.textContent='Saved';
   onSaved();
  }catch(error){report(error);}
  finally{saving=false;save.disabled=false;editor.inert=false;}
 };
 const update=()=>{if(!saving)void refresh().catch(report);};
 const unsubscribe=service.subscribe?.(update);
 void refresh({force:true}).catch(report);
 return {refresh:update,close(){request++;unsubscribe?.();}};
}
