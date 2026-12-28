export const grammarRoles={
 subject:'Subject',verb:'Verb',object:'Object',complement:'Complement',auxiliary:'Auxiliary',negation:'Negative',adjunct:'Detail'
};

export const studentPages=[
 {title:'First introductions',art:{photo:'greeting',alt:'Two adults shake hands across a table.',position:'center 49%',large:true},parts:[[0,'Greet someone at a workshop'],[1,'Find out who someone is']]},
 {title:'Names and badges',art:{label:'Photography workshop · Name badge',rows:[['First name','Hana'],['Surname','Sato'],['Group','Morning session']]},parts:[[2,'Talk about names and badges']]},
 {title:'Useful expressions',art:{photo:'conversation',alt:'Three adults talk around a workshop table.',position:'center 33%',large:true},parts:[[8,'Check what you heard politely']]},
 {title:'Statements and questions with be',art:{label:'Word order',rows:[['Statement','Hana is from Osaka.'],['Question','Is Hana from Osaka?']]},parts:[[3,'Say who someone is'],[4,'Ask and answer with am, is and are']]},
 {title:'Read for details',art:{photo:'camera',alt:'A camera with a zoom lens rests on a pale surface.',position:'center 62%'},parts:[[6,'Follow written workshop details']]},
 {title:'Names and spelling',art:{label:'Confirm the last letter',rows:[['On the first badge','Diego Dias'],['Correct spelling','Diego Díaz']]},parts:[[7,'Spell a name clearly'],[5,'Correct a detail together']]},
 {title:'Speaking mission',art:{photo:'trainer',alt:'An instructor stands in front of seated adults.',position:'center 41%',large:true},parts:[[9,'Introduce someone to a third person']]}
];

export const revisionSections=[
 'Word recall','Cumulative grammar','Build a sentence','Listen for the situation','Listen for the change',
 'Conversation across chapters','Revision game','Extended role-play','Communication challenge','Speaking assessment'
];

export const activityPages=[
 {title:'Check the words and forms',art:{label:'Workshop sign-in sheet',rows:[['Participant','Hana Sato'],['City','Osaka'],['Attendance','Morning group']]},parts:[[0,'Choose words for a first meeting'],[1,'Choose the correct form of be']]},
 {title:'Build and edit sentences',art:{label:'Sentence check',rows:[['Statement','Maya is from Lima.'],['Question','Is Maya from Lima?']]},parts:[[2,'Build a statement and a question'],[4,'Correct a question and a reply']]},
 {title:'Read and confirm details',art:{label:'Workshop directory',rows:[['Upstairs','Rooms 1–4'],['Ground floor','Rooms 5–8']]},parts:[[3,'Find the right room']]},
 {title:'Send an introduction',art:{label:'New message',rows:[['To','Amina'],['Subject','Photography workshop']]},parts:[[5,'Write to a new trainer']]},
 {title:'Practise introductions aloud',art:{photo:'partners',alt:'Adults sit together around a long workshop table.',position:'center 38%'},parts:[[6,'Give a short introduction'],[7,'Ask about someone’s city']]},
 {title:'Role-play the sign-in desk',art:{label:'Afternoon group · Guest list',rows:[['12','Mateo Cruz'],['13','Samira Rani'],['14','Leila Amari']]},parts:[[8,'Check a missing name']]},
 {title:'Record a welcome',art:{photo:'recording',alt:'An adult faces a laptop in a quiet room.',position:'center 42%',large:true},parts:[[9,'Welcome a late arrival']]}
];

// First destination for bookmarks made in the six-page edition.
export const sixPageDestinations={student:[1,2,4,5,6,7],activity:[1,2,3,4,5,6]};


// Pexels photographs are licensed for use in the illustrated unit.
export const unitPhotoCredits=[
 ['Greeting',3184465],['Conversation',3184338],['Camera',90946],
 ['Trainer',3184317],['Partners',3184325],['Recording',3769021]
];

// Additional performance tasks for communication outcomes shared with the reference courses.
export const transferTasks={
 2:{
  1:['Leave a message to change a meeting','Say who is calling, give the original time, offer a new time and ask for a reply.','Your partner left you a voicemail but you are unavailable at the new time. Write a short reply that suggests another time, then say it aloud.']
 },
 3:{
  8:['Respond to a housing listing','Call about a room in a shared apartment. Ask what the rent includes and arrange a viewing. Your partner offers a time you cannot make.','Write two questions left unanswered by a listing that says “utilities included, available next month.” Call a partner acting as the landlord and confirm what you learned.']
 },
 5:{
  2:['Resolve a problem at a restaurant','You ordered the lunch special, but the dish contains something you asked to leave out. Explain calmly, ask for an alternative and check when it will arrive.','Draft two polite ways to describe the mix-up. Role-play a second round in which the kitchen cannot replace the dish and agree on a reasonable solution.'],
  4:['Compare two career paths','Explain what drew you to your current field. Your partner is considering retraining and wants to hear one benefit, one drawback and one practical first step.','Make notes about two possible paths. Give your partner a recommendation based on their schedule and budget, then respond to a follow-up question.']
 },
 6:{
  1:['Adapt an invitation to the relationship','Invite a new colleague to a public event. Try again with a close friend. Your partner declines and proposes a different date. Accept it or offer a third option.','Write a warm invitation to a friend and a more formal one to a colleague. Practise a polite refusal that gives a brief reason and keeps the invitation open.'],
  3:['Make a travel complaint','Your accommodation listed an accessible entrance, but it is currently closed. Explain what you were promised, ask what can be arranged and confirm the solution.','Write the facts in the order they happened. Role-play a conversation in which the first alternative is unsuitable. Finish by confirming the revised arrangement.']
 },
 7:{
  1:['Brief a colleague under pressure','A deadline moved forward and two tasks now clash. Explain the pressure, report what has already been done and negotiate which task can wait.','Outline a brief handover with the situation, action taken and outstanding decision. Present it to a partner who can move one deadline but cannot add staff.'],
  3:['Negotiate a service recovery','A delivery arrived incomplete before a public event. Explain the impact and compare a partial refund with a replacement arriving tomorrow. Agree on a next step.','Write a short message confirming the agreed action, deadline and person responsible. Read it back while your partner checks your agreement.']
 },
  8:{
  2:['Explain etiquette to a visitor','A first-time visitor is unsure how to act at a shared meal. Explain two expectations, give a gentle warning and clarify where customs differ from household to household.','Rewrite a blunt instruction as considerate advice. Role-play a visitor asking why the custom matters and respond without making sweeping claims.'],
  4:['Design a realistic fitness routine','Your partner wants to get more active but works irregular hours. Compare two possible routines and agree on one that can survive a busy week.','Draft a routine with a fallback for late shifts. Use a conditional to explain the fallback, then revise your plan after your partner raises an objection.']
 }
};
