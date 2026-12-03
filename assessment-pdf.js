import {getLevelExamText} from './exam-questions.js';
import {buildClientNotesPdf} from './notes-pdf.js?v=report-design-131';
export async function buildAssessmentPdf(attempt,fontBytes,logoBytes,{backgroundBytes=null,boldFontBytes=null}={}){
 const exam=getLevelExamText(attempt.level),runs=[],line=(text='',bold=false)=>runs.push({text:String(text)+'\n',bold,underline:bold});
 line('Status: '+attempt.status+' · Final marks: '+(attempt.score===null?'Awaiting correction':attempt.score+' / 100'));if(attempt.age)line('Age: '+attempt.age);line();
 line('Choose the Correct Answer'+(attempt.marks?' · '+attempt.marks.A+' / 20':''),true);
 for(const q of exam.questions){const answer=attempt.answers.A[q.number];line(q.number+'. '+q.question);line('Answer: '+(Number.isInteger(answer)?String.fromCharCode(97+answer)+') '+q.options[answer]:'(No answer)'));line();}
 const headings={B:'Correct the Mistakes',C:'Reading Comprehension',D:'Listening & Summary',E:'Writing Task'};
 for(const section of ['B','C','D','E']){const data=exam.sections[section];line(headings[section]+(attempt.marks?' · '+attempt.marks[section]+' / 20':''),true);for(const intro of data.intro)line(intro);if(data.questions.length)data.questions.forEach((question,i)=>{line(question);line('Answer: '+(attempt.answers[section]?.[i+1]||'(No answer)'));line();});else line('Answer: '+(attempt.answers[section]||'(No answer)'));line();}
 line('Speaking',true);line('Assessed separately by your coach.');if(attempt.feedback){line();line('Coach feedback',true);line(attempt.feedback);}
 return buildClientNotesPdf({name:attempt.name,level:attempt.level,program:attempt.program},runs.map(run=>run.text).join(''),{title:'Assessment report',fontBytes,boldFontBytes,logoBytes,backgroundBytes,richRuns:runs});
}
