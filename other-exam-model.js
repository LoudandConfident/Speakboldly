export const OTHER_EXAM_VERSION='other-exams-129';
export const OTHER_EXAM_LEVELS=[1,2,3,4,5,6];
export const SPEAKING_CRITERIA=['Fluency and continuity','Grammar accuracy and range','Vocabulary and appropriateness','Pronunciation and intelligibility','Interaction, listening, and follow-up responses'];
export function examRemainingSeconds(deadline,serverOffset=0,now=Date.now()){return Math.max(0,Math.ceil((deadline-now-serverOffset)/1000));}
export function examTimeLabel(seconds){return Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0');}
export function collectOtherExamAnswers(doc,form){const answers={};for(const [key,value]of new doc.defaultView.FormData(form)){const input=form.elements.namedItem(key);answers[key]=input instanceof doc.defaultView.RadioNodeList?Number(value):value;}return answers;}
export function finalWrittenTotal(questions,marks){if(!questions.every(q=>typeof marks[q.id]==='number'&&Number.isFinite(marks[q.id])&&marks[q.id]>=0&&marks[q.id]<=q.marks))return null;return questions.reduce((total,q)=>total+marks[q.id],0);}
export function speakingTotal(marks){return Array.isArray(marks)&&marks.length===5&&marks.every(n=>typeof n==='number'&&Number.isFinite(n)&&n>=0&&n<=20)?marks.reduce((a,b)=>a+b,0):null;}
export function finalMarksCopy(attempt){return attempt.name+' · Other curriculums · Level '+attempt.level+'\nWritten final marks: '+(attempt.writtenFinal===null||attempt.writtenFinal===undefined?'Pending review':attempt.writtenFinal+' / '+(attempt.written60?60:100))+'\nSpeaking final marks: '+(attempt.speakingFinal===null||attempt.speakingFinal===undefined?'Not yet recorded':attempt.speakingFinal+' / '+(attempt.written60?40:100));}
