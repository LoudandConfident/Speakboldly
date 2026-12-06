import {EXAM_REPORT_SECTIONS} from './report-style.js?v=report-design-131';
import {finalMarksCopy} from './other-exam-model.js?v=other-exams-129';
export function examReportContent(record,template,keys){
 const runs=[],line=(text='',bold=false,underline=false)=>runs.push({text:text+'\n',bold,underline});line(finalMarksCopy(record).split('\n').slice(1).join('\n'));
 const groups=[['A','B'],['C'],['D'],[],['E'],[]];
 EXAM_REPORT_SECTIONS.forEach((heading,index)=>{line();line(heading,true,true);line();
  if(index===3){line(record.listeningSummary||'Not assessed in this timed written exam. Separate coach assessment.');return;}
  if(index===5){line('Speaking final mark: '+(record.speakingFinal===null?'Not yet recorded':record.speakingFinal+' / 100'));line(record.speakingFeedback||'');return;}
  for(const q of template.questions.filter(q=>groups[index].includes(q.section))){const value=record.answers[q.id],answer=q.kind==='choice'?(q.options[value]||'(No answer)'):(value||'(No answer)'),key=keys[q.id]?.answer,correction=record.corrections[q.id]||(q.kind==='choice'?q.options[key]:key)||'See coach feedback below.';line(q.id+'. '+q.prompt,true);line('Answer: '+answer);line('Marks: '+record.marks[q.id]+' / '+q.marks);line('Correction / reference: '+correction);line();}
 });line('Coach feedback',true,true);line(record.feedback||'');return {runs,text:runs.map(run=>run.text).join('')};
}
export async function buildExamReportPdf(doc,record,template,keys){
 const {buildClientNotesPdf}=await import('./notes-pdf.js?v=report-design-131'),fetchBytes=async path=>{const response=await doc.defaultView.fetch(new URL(path,doc.baseURI));if(!response.ok)throw Error('The report design could not load. Please try again.');return response.arrayBuffer();};
 const [fontBytes,boldFontBytes,logoBytes,backgroundBytes]=await Promise.all(['./document-templates/DejaVuSans.ttf','./document-templates/DejaVuSans-Bold.ttf','./document-templates/sb-policy-logo.png','./document-templates/session-whiteboard.png?v=1'].map(fetchBytes));
 const {text,runs}=examReportContent(record,template,keys);return buildClientNotesPdf({name:record.name,level:record.level,program:'Other curriculums'},text,{title:'Final exam report',fontBytes,boldFontBytes,logoBytes,backgroundBytes,richRuns:runs});
}
