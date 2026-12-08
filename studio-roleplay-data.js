export const STUDIO_TOPICS=[
 {id:'everyday',title:'Everyday'},
 {id:'travel',title:'Travel'},
 {id:'business',title:'Business',pro:true}
];
export const STUDIO_LEVELS=[
 {id:'simplified',title:'Simplified',minutes:5,english:'A1–A2'},
 {id:'challenging',title:'Advanced',minutes:10,english:'B2–C1'}
];
const version=(opening,choices,lines,branches=[])=>({opening,choices,lines,branches});
export const STUDIO_SCENES=[
 {id:'coffee',topic:'everyday',title:'A coffee, please',role:'a friendly barista',goal:'Order a drink, ask about options and pay.',
 simplified:version('Hi! What would you like?',['A small coffee, please.','Do you have oat milk?'],['Would you like it hot or iced?','What size would you like?','Would you like anything to eat?','Is that for here or to take away?','Would you like to pay by cash or card?','Would you order the same drink next time?'],[['milk|dairy|oat','We have oat milk. Would you like to try it?'],['price|cost|much','A small coffee is three pounds. What size would you like?']]),
 challenging:version('Hello! We’re trying a new single-origin blend today. What sort of coffee do you usually go for?',['I’d like something smooth, but not too milky.','Could you recommend a dairy-free option?'],['Would you try the seasonal blend, or stick with your usual order? Why?','How would you describe your ideal coffee to someone making it for the first time?','The blend you wanted has sold out. What would make a good alternative?','How would you check the ingredients if you had a dietary requirement?','You’ve received the wrong drink. How would you ask us to put it right?','What makes a café worth coming back to?'],[['milk|dairy|oat','Oat milk works well with that blend. Are you avoiding dairy, or choosing it for the flavour?'],['price|cost|much','It costs a little more than our house blend. Would you like me to explain what makes it different?']])},
 {id:'complaint',topic:'everyday',title:'Let’s sort this out',role:'a customer service representative',goal:'Explain a problem politely and agree on a solution.',
 simplified:version('Hello. How can I help you?',['There’s a problem with my order.','I’d like to return this, please.'],['What happened to your order?','When did you buy it?','Do you have the receipt?','Would you like a replacement or a refund?','How can we make this easier for you?','Is there anything else you need?'],[['refund|money back','We can arrange a refund. Do you have your receipt?'],['broken|damaged|doesn’t work|does not work','I’m sorry it arrived damaged. Would you like a replacement?']]),
 challenging:version('Thanks for getting in touch. Could you walk me through what went wrong and what you’d like us to do?',['The item arrived damaged, and I’d like to discuss a refund.','I’ve already contacted support, but the issue is still unresolved.'],['Which part of the experience fell short of what was promised?','What would you consider a fair resolution?','Our usual policy is a replacement. Would that address your concern?','If a refund takes five working days, what would you need from us meanwhile?','How could we prevent this happening to you again?','Before we close this, could you summarise what we’ve agreed?'],[['refund|money back','I understand why you’d prefer a refund. Could you explain why a replacement wouldn’t resolve it?'],['manager|escalate','I can ask a manager to review it. What would you like me to include in the handover?']])},
 {id:'social',topic:'everyday',title:'A new face',role:'someone meeting you at a community event',goal:'Start a conversation and find something in common.',
 simplified:version('Hi! Is this your first time here?',['Yes, it is. What about you?','I’ve been here before. Nice to meet you!'],['What do you like doing in your free time?','How did you hear about this event?','Do you live near here?','What would you like to try next?','Would you like to join the next event?','What was your favourite part today?'],[['music|film|movie|book','That sounds interesting! What would you recommend?'],['nervous|shy','That’s okay. What’s one thing you enjoy talking about?']]),
 challenging:version('Hi! I’m trying to meet people outside my usual circle. What brought you along today?',['I wanted to try something a little outside my comfort zone.','A friend recommended it, and I was curious.'],['What’s an interest you’ve picked up that surprised you?','Has a conversation ever changed your mind about something?','What do you value in a community like this?','How do you keep a conversation going when you don’t have much in common?','If you could organise the next event, what would it be?','What’s a good way for us to stay in touch without making it awkward?'],[['music|film|movie|book','What do you think makes that particular kind of story or music stay with people?'],['nervous|shy','I get that. What usually helps you feel more at ease with new people?']])},
 {id:'hotel',topic:'travel',title:'Check in, settle in',role:'a hotel receptionist',goal:'Check in, ask about facilities and resolve a booking detail.',
 simplified:version('Welcome! Do you have a reservation?',['Yes, it’s under Alex Smith.','I’d like a room for two nights.'],['Could I see your ID, please?','How many nights are you staying?','Would you like breakfast?','Do you need directions to your room?','What time would you like to check out?','Is there anything you need for your stay?'],[['wifi|wi-fi|internet','Wi-Fi is included. Would you like the password?'],['breakfast|food','Breakfast starts at seven. Would you like to add it?']]),
 challenging:version('Welcome. I’ve found your reservation, although it appears to be for a twin room. Is that what you were expecting?',['I booked a double room. Could you check the confirmation?','That may work, but could we discuss the alternatives?'],['What matters most to you when choosing between the available rooms?','We could offer a quieter room, but it isn’t ready yet. How would you like to proceed?','Would a later checkout make up for the inconvenience?','How would you clarify which charges are included in the booking?','Your plans have changed. What would you like to ask about our cancellation policy?','Could you confirm the arrangement you’d like us to make?'],[['wifi|wi-fi|internet','Wi-Fi is included, but coverage varies by room. Will you need a reliable connection for work?'],['refund|price|charge','Let’s check the rate and the booking conditions together. Which charge would you like clarified?']])},
 {id:'airport',topic:'travel',title:'At the airport',role:'an airline desk agent',goal:'Ask about your flight, luggage and a change of plan.',
 simplified:version('Hello. Where are you flying today?',['I’m flying to London.','Could you help me find my gate?'],['May I see your passport?','Do you have a bag to check in?','Would you like a window or aisle seat?','Have you checked your boarding time?','Do you need help finding security?','Is there anything else you’d like to ask?'],[['gate|boarding','Your gate is B12. Would you like directions?'],['bag|luggage|suitcase','How many bags are you travelling with?']]),
 challenging:version('I’m afraid your connection has been delayed. Let’s look at how we can get you to your destination.',['What are my options if I miss the connecting flight?','Could you check whether my luggage will be transferred?'],['Would you prefer an earlier departure with a longer connection, or a direct flight tomorrow?','What commitments do we need to take into account at your destination?','How would you ask us to confirm the new arrangements in writing?','If your luggage arrives later than you, what support would you request?','What would you need to know before accepting a different route?','Could you talk me through the option you’ve chosen and why?'],[['bag|luggage|suitcase','We’ll need to confirm whether your bag can be rerouted. What essentials do you have in your hand luggage?'],['refund|cost|charge','Let’s establish what the airline can cover. Which additional costs are you concerned about?']])},
 {id:'directions',topic:'travel',title:'Find your way',role:'a helpful local at a city information desk',goal:'Ask for directions and plan a short visit.',
 simplified:version('Hi! Where would you like to go?',['How do I get to the station?','Is there a museum near here?'],['Would you like to walk or take the bus?','How much time do you have?','Have you got a map?','Would you like to stop for lunch on the way?','Do you need a return ticket?','Where would you like to go after that?'],[['bus|train|ticket','You can take the number ten bus. Would you like to know where it stops?'],['walk|foot','It’s about a fifteen-minute walk. Would you like the easiest route?']]),
 challenging:version('You’ve only got an afternoon in the city. What kind of experience would make it worthwhile for you?',['I’d rather explore a neighbourhood than rush between landmarks.','Could you suggest a route that avoids the busiest areas?'],['How would you balance travel time with the places you’d like to visit?','One of the main attractions is closed. What would make a good alternative?','Would you prioritise convenience, cost or seeing something unusual?','How would you check whether the route is accessible for everyone in your group?','If the weather changed, how would you adapt the plan?','Could you describe your afternoon’s itinerary back to me?'],[['bus|train|ticket','Public transport would save time, although you’d miss the riverside walk. Which matters more today?'],['walk|foot','There’s a scenic route and a quicker one. What would you like to get out of the walk?']])},
 {id:'work',topic:'business',pro:true,title:'Agree on a plan',role:'a colleague planning a project',goal:'Clarify priorities, negotiate a deadline and agree on next steps.',
 simplified:version('Could we talk about this week’s project?',['Of course. What’s the main priority?','When do you need the first draft?'],['Can you finish the first draft by Thursday?','What help do you need?','Who will check the work?','When should we meet again?','Could you explain your next step?','What should we do if the plan changes?'],[['deadline|thursday|time','We need a draft by Thursday. Is that possible for you?'],['help|support|clarify','Of course. Which part would you like help with?']]),
 challenging:version('The deadline has moved forward, but the scope hasn’t changed. How should we approach the trade-offs?',['We’ll need to agree which deliverables are essential for the first release.','Could we clarify the business priority before committing to a date?'],['Which part of the scope would you protect, and what could wait?','How would you explain the impact of the new deadline to a stakeholder?','What evidence would help us choose between the two approaches?','A colleague disagrees with your recommendation. How would you respond constructively?','What risks should we flag before confirming the plan?','Could you summarise the decision, owner and next checkpoint?'],[['deadline|thursday|time','If the date is fixed, we’ll need to adjust the scope or resources. Which would you recommend, and why?'],['budget|cost|resource','There’s limited room in the budget. What would deliver the greatest value with the resources we have?']])},
 {id:'interview',topic:'business',pro:true,title:'Meet your interviewer',role:'a job interviewer',goal:'Introduce yourself and support your answers with examples.',
 simplified:version('Welcome! Tell me a little about yourself.',['I have experience working with customers.','I’m looking for a role where I can grow.'],['What kind of work do you enjoy?','What is one of your strengths?','Can you give me an example?','Why would you like this job?','When could you start?','What would you like to ask us?'],[['experience|worked|job','What did you do in your last role?'],['strength|organised|organized','Can you tell me about a time you used that strength?']]),
 challenging:version('Thanks for joining us. Which experience best demonstrates the value you could bring to this role?',['I’d like to describe a project where I improved a difficult process.','My strongest example involves managing competing priorities.'],['Could you explain your specific contribution rather than the team’s overall result?','What was the most difficult trade-off you had to make?','How did you measure whether your approach worked?','Tell me about feedback that caused you to change your approach.','What would you do differently if you faced the same situation again?','What would you need to know about this role before deciding whether it’s right for you?'],[['experience|worked|project','What was the situation, what did you personally do, and what changed as a result?'],['salary|pay|compensation','What range are you considering, and how does it reflect the responsibilities of this role?']])},
 {id:'client',topic:'business',pro:true,title:'A client conversation',role:'a client discussing a service proposal',goal:'Understand a client’s needs and negotiate a practical agreement.',
 simplified:version('Hello. Could you tell me about your service?',['Of course. What do you need help with?','What would you like to achieve?'],['How long would the work take?','What is included in the price?','Could you explain that in a simpler way?','Can we start with a small project?','What do you need from us?','Could you send a summary of the next steps?'],[['price|budget|cost','Our budget is limited. What could you offer within it?'],['deadline|week|time','We’d like to start next month. Would that work for you?']]),
 challenging:version('Your proposal looks promising, but we need to be clear about the value before we commit. What would you recommend?',['I’d start by clarifying the outcome you want and how we’d measure it.','Let’s separate the essential deliverables from the optional extras.'],['What assumptions in the proposal should we test before signing?','A competing proposal costs less. How would you explain the difference in value?','Could we phase the work to reduce the initial commitment?','What would happen if the scope changed halfway through?','How would we resolve a disagreement about whether a deliverable meets the brief?','Could you summarise a fair agreement that protects both sides?'],[['price|budget|cost','We can’t increase the budget at the moment. How could we adjust the scope without losing the main benefit?'],['deadline|week|time','The launch date is fixed. What would you need from our team to make the timeline realistic?']])}
];
export function studioLevel(value){return STUDIO_LEVELS.find(x=>x.id===value)||(value==='B1'||value==='B2'||value==='C1'?STUDIO_LEVELS[1]:STUDIO_LEVELS[0]);}
export function studioSceneVersion(scene,level){return scene[studioLevel(level).id];}
export function studioHistory(messages){return messages.filter(m=>['user','assistant'].includes(m.role)).slice(-8).map(m=>({role:m.role,content:String(m.content).slice(0,600)}));}
export function studioPrompt(scene,level='simplified'){
 const difficulty=studioLevel(level);return 'You are '+scene.role+' in an English roleplay for an adult '+difficulty.english+' learner. '+(difficulty.id==='simplified'?'Use simple words, short questions and one short sentence per reply. Give one practical prompt at a time.':'Use natural professional or everyday English appropriate to the situation. Ask for reasons, examples, clarification or trade-offs, and introduce a realistic complication when useful. Use no more than three sentences per reply. ')+ 'Stay in character. Respond to what the learner actually says, with one relevant question. Do not write their next line or give marks. Be friendly and practical. Goal: '+scene.goal;
}
export function studioGuidedReply(scene,level,text,turn=0){
 const version=studioSceneVersion(scene,level),normal=String(text).toLowerCase().replace(/[’]/g,"'");
 for(const [terms,reply]of version.branches){if(terms.split('|').some(term=>new RegExp('(?:^|[^a-z])'+term.replace(/[’]/g,"'")+'(?:$|[^a-z])','i').test(normal)))return reply;}
 return version.lines[Math.max(0,turn)%version.lines.length];
}
export function createStudioSession(level='simplified',{now=()=>Date.now()}={}){
 let remaining=studioLevel(level).minutes*60000,started=false,since=null;
 const left=()=>Math.max(0,remaining-(since===null?0:Math.max(0,now()-since)));
 return {get remaining(){return left();},get phase(){return left()===0?'complete':since!==null?'running':started?'paused':'ready';},start(){if(since===null&&left()>0){started=true;since=now();}},pause(){remaining=left();since=null;},reset(next=level){level=next;remaining=studioLevel(level).minutes*60000;started=false;since=null;}};
}

const roomConversations={
 everyday:{
  role:'Barista',
  questions:[
   ['What would you like to drink?','What can I get started for you today?',/\b(coffee|latte|tea|cappuccino|espresso|water|chocolate|juice|americano|mocha|matcha|lemonade)\b/i,['A latte, please.','Could I have a tea, please?']],
   ['Would you like it hot or iced?','Would you prefer it hot or over ice?',/\b(hot|iced|cold|warm)\b/i,['Hot, please.','I’d prefer it iced.'],[/\b(iced|cold)\b/i,'Iced it is.','Hot it is.']],
   ['Is that for here or to take away?','Will you be staying here or taking it with you?',/\b(here|away|go|staying|inside|outside|takeout)\b/i,['For here, please.','I’ll take it with me.'],[/\b(away|go|takeout|with me)\b/i,'I’ll put it in a takeaway cup.','I’ll bring it to your table.']],
   ['Would you like to pay by cash or card?','How would you prefer to pay?',/\b(cash|card|contactless|phone|apple pay|google pay)\b/i,['By card, please.','I’ll pay in cash.'],[/\bcash\b/i,'I can take cash at the till.','You can tap your card here.']]
  ],
  help:[[/milk|dairy/i,'We have regular milk and oat milk.'],[/size/i,'We offer small, medium and large.'],[/how much|price|cost/i,'Most drinks are around four pounds.']],
  closing:'Thanks for your order. I’ll get that ready for you.'
 },
 travel:{
  role:'Receptionist',
  questions:[
   ['Do you have a reservation?','Welcome. Shall I look up an existing reservation, or are you booking a room today?',/\b(yes|no|name|reservation|book|booking|booked|room)\b/i,['Yes, it’s under Alex Reed.','No, I’d like to book a room.'],[/\b(no|don.t have|haven.t)\b/i,'That’s fine. We have rooms available.','I can help you check in.']],
   ['How many nights will you stay?','How long are you planning to stay with us?',/\b(\d+|one|two|three|four|five|six|night|nights|week|weeks|until)\b/i,['Two nights, please.','I’m staying until Friday.']],
   ['Would you like breakfast?','Would you like breakfast included in your stay?',/\b(yes|no|please|breakfast|include|without|skip)\b/i,['Yes, please include breakfast.','No, thank you.'],[/\b(no|without|skip)\b/i,'Of course. I’ll leave breakfast off the booking.','Great. Breakfast starts at seven.']],
   ['Do you need anything else for your stay?','Is there anything else I can arrange while I have your booking open?',/\S/,['Could you give me the Wi-Fi password?','No, that’s everything, thank you.']]
  ],
  help:[[/wi.?fi|internet/i,'The Wi-Fi details are on your key card.'],[/check.?out/i,'Check-out is at eleven.'],[/parking/i,'You can park behind the hotel.']],
  closing:'You’re all set. Enjoy your stay!'
 },
 business:{
  role:'Colleague',
  questions:[
   ['What should we do first on this project?','Which part of the project should we prioritise, and why?',/\b(first|start|focus|priorit\w*|should|need|draft|design|plan|research|budget|scope|report)\b/i,['I think we should start with the plan.','We should prioritise the draft so people can review it.']],
   ['Can you send a first draft by Thursday?','Would Thursday be realistic for a first draft?',/\b(yes|no|can|could|thursday|friday|monday|deadline|time|draft|realistic|impossible)\b/i,['Yes, I can send it on Thursday.','Thursday is too early. Could we aim for Friday?'],[/\b(no|too early|can.t|cannot|friday|monday|need more time)\b/i,'Let’s give the draft more time.','Great. I’ll make time to review the draft.']],
   ['What help would you need from me?','What would help you deliver it on time?',/\S/,['Could you send me the latest figures?','I’ll need someone to check the numbers.']],
   ['When can we check in again?','When would be a good time to review our progress together?',/\b(monday|tuesday|wednesday|thursday|friday|week|today|tomorrow|morning|afternoon|\d+)\b/i,['Tomorrow morning would work.','Let’s meet again on Friday.']]
  ],
  help:[[/budget|cost/i,'We need to keep costs within the current budget.'],[/who.+review|who.+check/i,'I can review the first draft with you.'],[/scope|priority/i,'The first draft is the priority. We can agree on extra work after we review it.']],
  closing:'Thanks. We have a plan and a time to check in.'
 }
};

export function createGuidedConversation(topic='everyday',level='simplified'){
 const scene=roomConversations[topic]||roomConversations.everyday;
 let turn=0;
 const questionIndex=studioLevel(level).id==='simplified'?0:1;
 const question=()=>scene.questions[turn]?.[questionIndex]||scene.closing;
 return {
  role:scene.role,question,
  get suggestions(){return scene.questions[turn]?.[3]||[];},
  get complete(){return turn>=scene.questions.length;},
  reply(value){
   if(turn>=scene.questions.length)return scene.closing;
   const text=String(value).trim().replace(/[’]/g,"'");
   const [, , accepts, , acknowledgement]=scene.questions[turn];
   const asked=/\?|^(?:what|when|where|who|how|do|does|could|would|is|can|may)\b/i.test(text);
   const answer=asked?scene.help.find(([pattern])=>pattern.test(text))?.[1]:'';
   if(!accepts.test(text))return (answer||'Could you tell me a little more?')+' '+question();
   const response=acknowledgement?(acknowledgement[0].test(text)?acknowledgement[1]:acknowledgement[2]):answer;
   turn++;
   return [response,question()].filter(Boolean).join(' ');
  }
 };
}
