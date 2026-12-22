export const EXAM_REPORT_SECTIONS=['Choose the Correct Answer','Correct the Mistakes','Reading Comprehension','Listening & Summary','Writing Task','Speaking'];

const studentFields={
 progress:{
  'p1_Student information_Student name':'name',
  'p1_Student information_Age / Level':'level',
  'p1_Student information_Course / Program':'program'
 },
 final:{'Student name':'name','Current level':'level'}
};

export function prefillStudentReport(type,values,client,{replaceIdentity=false}={}){
 const report={...values};
 for(const [field,key] of Object.entries(studentFields[type]||{})){
  const value=String(client?.[key]??'').trim();
  if(replaceIdentity||(value&&!String(report[field]??'').trim())){
   report[field]=value;
  }
 }
 return report;
}
export function migrateReportValues(type,input,template){
 const values={...input};if(type!=='final'||!template?.legacyFields?.length||!template.legacyFeedbackField)return values;
 const previous=template.legacyFields.filter(field=>typeof values[field.name]==='string'&&values[field.name].trim()).map(field=>field.label+': '+values[field.name].trim());
 if(!previous.length)return values;const block='Previous report feedback\n'+previous.join('\n\n'),key=template.legacyFeedbackField,current=String(values[key]||'');
 if(!current.includes(block))values[key]=(current?current+'\n\n':'')+block;return values;
}
