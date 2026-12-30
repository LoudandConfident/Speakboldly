import {CLIENT_PACKAGE_SIZES,clientSessionMinutes} from './session-programs.js?v=60-minute-sessions-1';

export function hoursFromSessions(sessions,minutes){const count=Number(sessions),duration=Number(minutes);if(!Number.isFinite(count)||count<0||!Number.isFinite(duration)||duration<=0)throw new Error('Enter valid sessions and minutes per session.');return Math.round(count*duration/60*100)/100;}
export function initializeHoursAdjustment(doc,form,program){
 const hours=form.elements.hours,label=doc.createElement('label'),count=doc.createElement('input'),durationLabel=doc.createElement('label'),duration=doc.createElement('select'),note=doc.createElement('p');
 const packageLabel=doc.createElement('label'),packageSelect=doc.createElement('select');
 packageLabel.textContent='Session package';packageSelect.name='packageSessions';
 packageSelect.append(new doc.defaultView.Option('Choose package',''),...CLIENT_PACKAGE_SIZES.map(size=>new doc.defaultView.Option(size+' sessions',String(size))));
 packageLabel.append(packageSelect);program.closest('label').after(packageLabel,durationLabel);
 label.textContent='Sessions taught';count.type='number';count.name='manualSessions';count.min='0';count.max='100000';count.step='any';label.append(count);
 durationLabel.textContent='Minutes per session';duration.name='sessionMinutes';durationLabel.append(duration);
 note.className='demo-note';note.textContent='Adjust sessions × minutes, or edit hours taught directly. Saving updates the total hours taught.';
 hours.closest('label').before(label);hours.closest('label').after(note);
 function fromHours(){const value=Number(hours.value);count.value=Number.isFinite(value)?String(Math.round(value*60/Number(duration.value)*10000)/10000):'';}
 function updateOptions(preferredMinutes){
  const choices=clientSessionMinutes(program.value);
  duration.replaceChildren(...choices.map(minutes=>new doc.defaultView.Option(String(minutes),String(minutes))));
  duration.value=String(choices.includes(Number(preferredMinutes))?preferredMinutes:choices.at(-1));
  packageSelect.disabled=!program.value;
  if(!program.value)packageSelect.value='';
  fromHours();
 }
 function reset(client){
  packageSelect.value=String(client?.packageSessions||'');
  updateOptions(client?.sessionMinutes);
 }
 count.oninput=()=>{if(count.value===''||!count.validity.valid)return;hours.value=String(hoursFromSessions(count.value,duration.value));hours.dispatchEvent(new doc.defaultView.Event('input',{bubbles:true}));};
 duration.onchange=()=>{if(count.value!=='')count.oninput();};
 hours.addEventListener('input',event=>{if(doc.activeElement!==count)fromHours();});
 program.addEventListener('change',()=>updateOptions(duration.value));
 reset();return {reset};
}
