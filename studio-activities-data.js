export const studioLevels=['A1','A2','B1','B2','C1','C2'];
const scenarios=[
 ['At the café','Order a drink and check one detail.','A1','A2',4,'Customer','Barista','Leave with the right drink and size.',[
  ['Hi! What would you like to drink?','I’d like a small coffee, please.',/coffee|tea|water|juice|espresso|latte|cappuccino|chocolate/i],
  ['What size would you like?','A small, please.',/small|medium|large|regular|single|double/i],
  ['Anything else before I put your order through?','Could I have it with oat milk, please?',/milk|sugar|water|cake|please|nothing|no|all/i]]],
 ['At the airport','Find the gate and confirm your boarding time.','A2','B2',6,'Passenger','Airport agent','Identify your flight, then confirm what to do next.',[
  ['Which flight are you looking for?','I’m looking for flight SB 214 to Lisbon.',/flight|lisbon|\d/i],
  ['Gate 12. Boarding closes at 10:20. What do you need to check?','Is Gate 12 far from here?',/gate|far|how|time|board|close/i],
  ['It’s a five-minute walk. What’s your plan now?','I’ll go to Gate 12 straight away.',/walk|go|head|gate|now|leave/i]]],
 ['At the hotel','Check in and ask about a hotel service.','A1','B1',5,'Guest','Receptionist','Confirm the booking and get one practical detail.',[
  ['Welcome. What name is the booking under?','The booking is under Sam Chen.',/booking|reservation|name|under|i.m/i],
  ['I have a double room for two nights. Does that match your booking?','Yes, two nights is right.',/yes|no|two|nights|double|single|room/i],
  ['You’re in room 204. Is there anything you’d like to ask?','What time is breakfast?',/wifi|wi-fi|breakfast|parking|pool|check.out|time/i]]],
 ['Job interview','Show how one experience fits the role.','B1','C2',8,'Candidate','Interviewer','Give an example with a clear action and outcome.',[
  ['Why are you interested in this role?','I’m interested because the role combines project planning and customer support.',/because|interested|role|opportunity|skills|experience/i],
  ['Tell me about a problem you solved and what you did.','When a deadline moved, I reorganised our priorities and asked the team for help.',/when|problem|decided|organised|organized|worked|led|asked|created/i],
  ['What was the result?','We delivered the project on time and the customer approved it.',/result|so|delivered|improved|saved|learned|learnt|finished|approved/i]]],
 ['Business meeting','Agree priorities and a next step with a colleague.','B1','C2',7,'Team member','Colleague','Propose a priority, negotiate the deadline and confirm ownership.',[
  ['What should we prioritise before Friday?','We should finish the draft before we start the slides.',/first|priorit|should|need|draft|finish|start/i],
  ['I can check it Friday. Does that timing work?','Friday works if we can send it by Thursday afternoon.',/friday|thursday|works|time|deadline|by/i],
  ['Who will take the next step?','I’ll share the draft with you by Thursday afternoon.',/i.ll|i will|we.ll|you|send|share/i]]],
 ['Negotiation','Make a counteroffer that recognises both sides.','B2','C2',9,'Buyer','Supplier','Name a constraint, offer a trade-off and recap the deal.',[
  ['Our quote is £1,200. What would you like to discuss?','£1,200 is above our budget. Could we discuss a smaller package?',/budget|price|cost|package|quote|expensive/i],
  ['I can offer £1,050 with a later delivery. What can you offer in return?','If delivery is next month, we can pay part of the price upfront.',/if|return|provided|pay|accept|delivery/i],
  ['Let’s write down the agreement. How would you summarise it?','We agreed £1,050 for delivery next month, with a deposit this week.',/agreed|agreement|deliver|1,?050|deposit|summary/i]]],
 ['Shopping','Find the right item and ask about returns.','A1','B1',5,'Shopper','Shop assistant','Describe what you need and check the return policy.',[
  ['Can I help you find something?','I’m looking for a blue jacket.',/look|need|want|shirt|coat|jacket|shoes|dress|trousers/i],
  ['We have that in two sizes. Which size should I bring?','Could I try a medium?',/small|medium|large|size|try|\d/i],
  ['How does it fit?','It fits well. Can I return it if I change my mind?',/fit|return|exchange|refund|receipt/i]]],
 ['At the doctor’s','Practise describing a fictional symptom and asking for clarification.','A2','B2',6,'Patient','Clinician','Explain what started when and clarify the next step.',[
  ['What brings you in today?','I’ve had a sore throat for two days.',/hurt|pain|head|throat|cough|tired|fever|sore/i],
  ['When did that start?','It began on Monday morning.',/since|ago|yesterday|today|monday|week|days|start|began/i],
  ['I’ve made a note of that. What would you like to ask?','Could you explain what happens next?',/could|what|when|how|next|explain/i]]],
 ['Making a complaint','Explain a problem and ask for a fair solution.','B1','C2',7,'Customer','Service adviser','Provide evidence, ask for a remedy and check the next action.',[
  ['What seems to be the problem?','The package arrived damaged yesterday.',/damaged|wrong|late|missing|broken|problem|arrived/i],
  ['I see. What would put this right?','I’d like a replacement, please.',/replacement|replace|refund|repair|exchange|credit/i],
  ['We can do that. What should happen next?','Could you confirm when you’ll send the replacement?',/confirm|when|send|next|how|today|tomorrow/i]]],
 ['A difficult conversation','Raise a concern respectfully and set a boundary.','B2','C2',8,'Colleague','Teammate','Describe the impact, listen and propose a workable agreement.',[
  ['You wanted a word. What’s bothering you?','When plans change after work, I find it hard to rearrange my evening.',/when|feel|find|difficult|hard|concern/i],
  ['I didn’t realise. What would be more workable for you?','Could we agree to flag changes by four?',/could|would|agree|prefer|need|by/i],
  ['I can try that. What should we do if it happens again?','If a change is urgent, send me one message and we’ll talk tomorrow.',/if|urgent|agree|message|talk|let/i]]],
 ['Giving a presentation','Open with a purpose, give evidence and handle a question.','B1','C2',8,'Presenter','Audience member','Show listeners why the key point matters and end with an action.',[
  ['What will you cover today?','Today I’ll explain how the new timetable can reduce delays.',/today|explain|cover|show|purpose/i],
  ['What evidence backs that up?','In the pilot, delays fell by 20 percent in two weeks.',/pilot|example|data|result|because|\d|found/i],
  ['What do you want us to do next?','I’d like you to try it next week and send feedback.',/try|next|recommend|send|ask|start|feedback/i]]],
 ['Everyday conversation','Keep friendly small talk moving with a follow-up.','A1','C2',5,'Neighbour','Neighbour','Share one detail and ask a related question.',[
  ['Hi! How has your day been?','Good, thanks. I went for a long walk.',/good|fine|busy|well|walk|work|tired|day/i],
  ['That sounds nice. What are you doing this weekend?','I’m visiting a friend on Sunday.',/visit|going|plan|weekend|saturday|sunday|rest|nothing|friend/i],
  ['I’m still making plans. Anything you’d like to ask me?','What do you usually do at the weekend?',/\?|what|when|where|how|would|do you/i]]]
];
export const roleplayScenarios=scenarios.map(([title,description,min,max,minutes,learner,role,objective,turns],index)=>
 ({title,description,min,max,minutes,learner,role,objective,turns,image:'/images/studio/scenarios/scene-'+String(index).padStart(2,'0')+'.webp'}));
export function scenariosAt(level){
 const index=studioLevels.indexOf(level);
 return roleplayScenarios.filter(item=>studioLevels.indexOf(item.min)<=index&&studioLevels.indexOf(item.max)>=index);
}
const scenarioClarifications={
 'At the café':[[/\boat milk\b/i,'Yes, we have oat milk.'],[/\b(?:size|sizes)\b/i,'We have small, medium and large.']],
 'At the airport':[[/\b(?:which|what) gate\b/i,'Your flight is at Gate 12.'],[/\b(?:when|what time).+board/i,'Boarding closes at 10:20.']],
 'At the hotel':[[/\b(?:wi-fi|wifi|internet)\b/i,'The Wi-Fi details are on your key card.'],[/\b(?:when|what time).+breakfast/i,'Breakfast starts at seven.']],
 'Job interview':[[/\b(?:how long|when).+(?:decide|hear back)\b/i,'We’ll contact candidates after the interviews next week.']],
 'Business meeting':[[/\b(?:who|can you).+(?:review|check)\b/i,'I can review the draft on Friday.']],
 'Negotiation':[[/\b(?:split|pay).+(?:payment|installments|instalments)\b/i,'A deposit now and the balance on delivery could work.'],[/\b(?:how soon|when).+deliver\b/i,'The lower price is available for delivery next month.']],
 'Shopping':[[/\b(?:how long|when|what).+return\b/i,'You can return it within 30 days with the receipt.'],[/\b(?:where).+(?:change|try)\b/i,'The fitting rooms are at the back.']],
 'Making a complaint':[[/\b(?:how long|when).+(?:refund|replacement)\b/i,'I can confirm the timing once we agree on the solution.']],
 'A difficult conversation':[[/\b(?:can|could|would).+talk.+(?:later|tomorrow)\b/i,'Yes, we can come back to it tomorrow.']],
 'Giving a presentation':[[/\b(?:how long|how much time).+(?:have|speak)\b/i,'You have five minutes for the main points.']],
 'Everyday conversation':[[/\b(?:how).+(?:your day|you been)\b/i,'Pretty good, thanks. I went to the market this morning.']]
};

const naturalPhrasing=[
 [/\bI am agree\b/i,'I agree','Use “agree” as the main verb.'],
 [/\bI['’]m agree\b/i,'I agree','Use “agree” as the main verb.'],
 [/\bCould you to\b/i,'Could you','Use the base verb after “could”.'],
 [/\bI look forward to hear\b(?!ing)/i,'I look forward to hearing','Use the -ing form after “look forward to”.'],
 [/\bI would like (go|see|visit|buy|ask|try|book)\b/i,(_,verb)=>'I would like to '+verb,'Use “would like to” before an action.']
];

export function studioPhrasingTip(text){
 for(const [pattern,replacement,reason] of naturalPhrasing){
  const match=text.match(pattern);
  if(match)return {original:match[0],suggestion:match[0].replace(pattern,replacement),reason};
 }
 return null;
}

export function createScenarioConversation(scene,{advanced=false}={}){
 let index=0,clarifications=0,tip=null,practiceLine='';
 const closing='Thanks for talking that through.';
 const question=()=>scene.turns[index]?.[0]||closing;
 return {
  role:scene.role,question,
  get suggestions(){return scene.turns[index]?[scene.turns[index][1]]:[];},
  get complete(){return index===scene.turns.length;},
  get feedback(){
   const summary='You completed all '+scene.turns.length+' conversation steps.';
   if(tip)return summary+' Try “'+tip.suggestion+'” in place of “'+tip.original+'”. '+tip.reason;
   return summary+' Try another round with “'+(practiceLine||scene.turns.at(-1)[1])+'”';
  },
  reply(text){
   if(index>=scene.turns.length)return closing;
   const asked=/^(?:could|can|would|may|what|when|where|how|is|do|does|are)\b/i.test(text)||/\?/.test(text);
   const answer=asked?scenarioClarifications[scene.title]?.find(([pattern])=>pattern.test(text))?.[1]:'';
   if(answer)return answer+' '+question();
   if(!scene.turns[index][2].test(text)){
    clarifications++;
    return clarifications===1?'Could you clarify that for me? '+question():'Try starting with “'+scene.turns[index][1]+'” and change it to fit what you mean.';
   }
   if(clarifications)practiceLine=scene.turns[index][1];
   clarifications=0;
   tip??=studioPhrasingTip(text);
   index++;
   const café=scene.title==='At the café';
   const drink=café&&index===1?text.match(/\b(?:coffee|tea|juice|espresso|latte|cappuccino|hot chocolate|water)\b/i)?.[0]:'';
   const size=café&&index===2?text.match(/\b(?:small|medium|large|regular|single|double)\b/i)?.[0]:'';
   return (drink?drink[0].toUpperCase()+drink.slice(1)+', of course. ':size?'A '+size.toLowerCase()+', got it. ':advanced&&index<scene.turns.length?'Thanks for explaining. ':'')+question();
  }
 };
}

export const storyActivities=[
 ['picture','Picture Storytelling','Mystery','A commuter notices a sealed envelope on an almost empty tram.','Who left the envelope? Tell the events from the commuter’s point of view.'],
 ['continue','Continue the Story','Fantasy','When the hotel clock struck midnight, a new door appeared in the lobby.','Continue the story with a choice and a consequence.'],
 ['adventure','Choose Your Adventure','Adventure','On the last day of your hike, the trail splits between a village and a mountain pass.','Choose a route, then explain how your decisions led to the ending.'],
 ['sequence','Story Sequencing','Comedy','Something goes wrong with a delivery in the middle of a busy plaza.','Put the illustrated events in order. Then narrate what happened using linking words.'],
 ['retell','Listen and Retell','Everyday life','Listen to a scene about a couple who want to surprise each other.','Retell the scene independently and keep the important events.'],
 ['writing','Creative Writing','Science fiction','A drone stops outside your balcony and waits quietly instead of delivering a parcel.','Write a complete story about who sent it, what changes and how it ends.']
].map(([id,title,theme,scene,prompt],index)=>({id,title,theme,scene,prompt,image:'/images/studio/activities/story-'+String(index).padStart(2,'0')+'.webp'}));

export const voiceActivities=[
 ['phonetics','Phonetics Lab','IPA','Hear and compare English sounds.'],
 ['shadowing','Shadowing Studio','≈','Follow a model one line at a time.'],
 ['connected','Connected Speech','↝','Practise stress, linking and rhythm.'],
 ['sixty','Speak for 60 Seconds','60','Plan briefly, then answer a random prompt.'],
 ['retry','Record, Improve and Retry','↺','Make two recordings and compare them.']
];
export const speakingTopics=[
 ['A routine that helps you','Describe a habit, when you do it and one reason it helps.','usually · before · after · because'],
 ['A last-minute change','Explain what changed, how you reacted and how you solved it.','originally · instead · rearrange · in the end'],
 ['A tricky decision','Compare two options and say which one you chose.','on the one hand · trade-off · drawback · ultimately'],
 ['A place worth visiting','Recommend a place, describe it and tell the listener what to do there.','near · worth visiting · lively · I’d recommend'],
 ['An idea you changed your mind about','Explain your first position and what persuaded you to change it.','initially · evidence · reconsider · nevertheless']
];
export const shadowScripts={
 A1:['Dialogue · A first meeting',['Hi, I’m Maya. What’s your name?','I’m Daniel. Nice to meet you.','Nice to meet you, too. Are you new here?','Yes. Today is my first day.']],
 A2:['Monologue · A change of plans',['I was going to catch the bus at eight.','It arrived late, so I called a friend.','She gave me a lift and we got there on time.']],
 B1:['Dialogue · A different approach',['We’ve tried the same plan twice.','What if we split the work into smaller tasks?','That might work. Which task should we start with?','Let’s deal with the unusual orders first.']],
 B2:['Monologue · A useful mistake',['I assumed a quicker reply would save everyone time.','In practice, the short message created more questions than it answered.','Now I include one sentence explaining what I need and why.']],
 C1:['Dialogue · An uneasy compromise',['I understand the case for moving quickly, but the figures are preliminary.','Would you be open to testing the idea with a smaller group?','Yes, provided we agree what evidence would justify extending the trial.']],
 C2:['Monologue · When certainty misleads',['A confident forecast is useful only when the assumptions behind it are visible.','If those assumptions no longer hold, repeating the forecast more forcefully achieves very little.','The difficult part is admitting uncertainty without implying that every interpretation is equally credible.']]
};
export const shadowAlternates={
 A1:['Monologue · My day',['I start work at nine.','I have lunch at twelve.','After work, I walk home and make dinner.']],
 A2:['Dialogue · Buying a ticket',['A return to Brighton, please.','Would you like a ticket for a particular train?','Yes, the one at ten fifteen.','Here you are. It leaves from platform four.']],
 B1:['Monologue · Finding a club',['I wanted to meet people in my new neighbourhood.','A friend suggested the local book club, but I was nervous about going alone.','I gave it a try, and by the end of the evening I had already picked my next book.']],
 B2:['Dialogue · A clearer deadline',['I thought the deadline was Friday, but the note says Thursday.','Thursday is for the draft. The final version is due Friday.','Thanks for clarifying. Could you tell me who needs to see the draft?']],
 C1:['Monologue · What we measure',['One advantage of a simple target is that everyone knows what success looks like.','The downside is that improvement outside the target can become invisible.','That is why I prefer to use a target alongside a short account of what actually changed.']],
 C2:['Dialogue · An uncertain finding',['The pattern looks persuasive, but it rests on only three observations.','I’d say it is worth investigating, provided we make that uncertainty explicit.','Agreed. Let’s distinguish what the data suggests from what it actually establishes.']]
};
