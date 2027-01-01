import {motivationPreviews} from './motivation-preview-images.js?v=illustrated-2027-1';
import {additionalMotivations} from './motivation-library-additions.js?v=2';
import {motivationDay,motivationIsFrozen,refreshMotivationSettings,motivationSettings,setMotivationSettings,MOTIVATION_PIN} from './motivation-settings.js';
// Update this list to change the daily pictures and quotes.
export const dailyQuotes = [
 { image: './images/daily-motivation-1.png', alt: 'A notebook and phone, ready for a fresh start', quote: 'Make time for what matters.' },
 { image: './images/daily-motivation-2.png', alt: 'A welcoming study space with notes and books', quote: 'Drop the shame and get in the game.' },
 { image: './images/daily-motivation-3.png', alt: 'A runner preparing to move forward', quote: 'It’s not how you start that matters. It’s how you finish.' },
 { image: './images/daily-motivation-4.png', alt: 'A woman celebrating on a mountain at sunrise', quote: 'It is never too late to be what you might have been.' },
 { image: './images/daily-motivation-5.png', alt: 'An open window overlooking a mountain lake', quote: 'A wider world.' } ,{ image: './images/daily-motivation-translation-clean.png', alt: 'A quiet cafe scene with a thoughtful speech bubble', quote: 'Lost in Translation? Don’t translate every thought—think in English.', embedded: false },
 { image: './images/daily-motivation-fluency-clean.png', alt: 'A work in progress sign in a sunny street', quote: 'You can be a work in progress and still have something worth saying.', embedded: false },
 { image: './images/daily-motivation-doors-clean.png', alt: 'An open green door leading to a flower-lined street', quote: 'English opens doors. Don’t let hesitation keep you from entering them.', embedded: false },
 { image: './images/daily-motivation-unmute-clean.png', alt: 'A microphone on a sunlit desk', quote: 'Unmute yourself. You have something to say. Say it in English.', embedded: false },
 { image: './images/daily-motivation-talk-clean.png', alt: 'A hand holding a microphone beside a notebook', quote: 'Your turn to talk.', embedded: false }
];
dailyQuotes.push(
 {image:'./images/daily-motivation-start-clean.png',alt:'A hand opening curtains to a bright morning',quote:'Start when you’re not ready.',embedded:false},
 {image:'./images/daily-motivation-listen-clean.png',alt:'Headphones and an open book on a sunlit desk',quote:'Listen. Learn. Try again.',embedded:false},
 {image:'./images/daily-motivation-keep-going-clean.png',alt:'A winding countryside path leading towards sunrise',quote:'Keep going. You’re getting there.',embedded:false}
);
dailyQuotes.push({image:'./images/daily-motivation-accents-story.png',alt:'A foreign tourist in a sun hat speaking with an Egyptian tour guide at the Pyramids of Giza',quote:'عقدة الخواجة',embedded:false});
dailyQuotes.push({image:'./images/daily-motivation-french-clean.png',alt:'An original green cartoon bird reminding a learner to practise French',quote:'I learn French myself!',embedded:false});
dailyQuotes.push({image:'./images/daily-motivation-language-skill.png',alt:'A shy young woman with a bun, glasses and Arabic books standing among stylish women chatting together',quote:'Language is just a skill!',embedded:false});
dailyQuotes.push({image:'./images/daily-motivation-ballet.png',alt:'A slightly chubby adult ballerina practising at the barre while two other women exchange smirks in a dance studio',quote:"It's never too late!",embedded:false});
export function cairoDayNumber(now = new Date()) {
 const parts = new Intl.DateTimeFormat('en-GB', {timeZone:'Africa/Cairo', year:'numeric', month:'2-digit', day:'2-digit'}).formatToParts(now);
 const part = type => Number(parts.find(p => p.type === type).value);
 return Math.floor(Date.UTC(part('year'), part('month') - 1, part('day')) / 86400000);
}
// One-time exception: keep 15 October's message through Sunday in Cairo.
export const motivationEntryId=entry=>entry.image.split('/').pop().replace(/\.(?:png|webp)$/,'');
export function motivationIndexForDate(now = new Date()) {
 const selected=motivationIsFrozen(now,cairoDayNumber)&&motivationSettings().selection;
 const selectedIndex=selected?dailyQuotes.findIndex(entry=>motivationEntryId(entry)===selected):-1;
 if(selectedIndex>=0)return selectedIndex;
 const day=motivationDay(now,cairoDayNumber),start=Math.floor(Date.UTC(2026,9,15)/86400000),end=Math.floor(Date.UTC(2026,9,19)/86400000);
 if(day>=Math.floor(Date.UTC(2026,10,2)/86400000)&&day<Math.floor(Date.UTC(2026,10,9)/86400000))return dailyQuotes.findIndex(entry=>entry.image==='./images/daily-motivation-math-teacher-board.webp');
 if(day>=start&&day<end)return dailyQuotes.findIndex(entry=>entry.image==='./images/daily-motivation-2.png');
 if(day>=end){
  // One shared weekly shuffle; new messages join at the next scheduled boundary.
  // Bring the next scheduled message forward on 22 November, keeping the weekly schedule.
  const earlyRelease=!motivationIsFrozen(now,cairoDayNumber)&&cairoDayNumber(now)>=Math.floor(Date.UTC(2026,10,22)/86400000);
  const expanded=day>=ADDITIONAL_MOTIVATIONS_START||earlyRelease;
  const originalLibraryLength=LEGACY_MOTIVATION_COUNT+41;
  const order=Array.from({length:expanded?originalLibraryLength:LEGACY_MOTIVATION_COUNT},(_,index)=>index).filter(index=>!['./images/daily-motivation-small-steps-teacher.webp','./images/daily-motivation-math-teacher-board.webp'].includes(dailyQuotes[index].image));let seed=expanded?20261123:20261019;
  for(let i=order.length-1;i>0;i--){seed=(Math.imul(1664525,seed)+1013904223)>>>0;const j=seed%(i+1);[order[i],order[j]]=[order[j],order[i]];}
  const held=dailyQuotes.findIndex(entry=>entry.image==='./images/daily-motivation-2.png');
  if(order[0]===held)[order[0],order[1]]=[order[1],order[0]];
  if(expanded&&order[0]<LEGACY_MOTIVATION_COUNT){const firstNew=order.findIndex(index=>index>=LEGACY_MOTIVATION_COUNT);[order[0],order[firstNew]]=[order[firstNew],order[0]];}
  // Add the new stories starting Monday 4 January without reordering earlier weeks.
  if(expanded){
   const releaseWeek=Math.floor((Math.floor(Date.UTC(2027,0,4)/86400000)-ADDITIONAL_MOTIVATIONS_START)/7);
   const newStories=dailyQuotes.slice(originalLibraryLength).map((_,index)=>originalLibraryLength+index);
   order.splice(releaseWeek,0,...newStories);
  }
  const week=expanded?Math.max(0,Math.floor((day-ADDITIONAL_MOTIVATIONS_START)/7)):Math.floor((day-end)/7)+(day>=Math.floor(Date.UTC(2026,10,16)/86400000)?3:0);
  return order[((week%order.length)+order.length)%order.length];
 }
 return day%LEGACY_MOTIVATION_COUNT;
}
export function quoteForDate(now = new Date()) {
 return dailyQuotes[motivationIndexForDate(now)];
}
// Follow the existing weekly selection, rather than the next item in the array.
export function nextMotivationForDate(now=new Date()){
 const current=motivationIndexForDate(now);
 for(let offset=1;offset<=14;offset++){const next=new Date(now.getTime()+offset*86400000),index=motivationIndexForDate(next);if(index!==current)return dailyQuotes[index];}
 return null;
}
export const quoteDetails = [
 {support:['Better opportunities','Real conversations','More confidence','A brighter you','Freedom to be you','English for real life'],reflection:'Make a little room for English today. One real conversation, one question, or one voice note can be a step towards the things that matter to you. You don’t need a perfect study routine to begin. Try describing your day, asking someone a question, or listening closely to a short conversation. Choose something that fits your life and give it a few minutes of your attention. Small moments of practice can make English feel more useful and more familiar.'},
 {support:['I’m not fluent (yet).','I get nervous when I speak.','I make mistakes.','I feel awkward sometimes.','Real conversations. Real progress. A more confident you.'],reflection:'You don’t need to feel completely ready before you speak. Give yourself permission to try, make mistakes, and keep going. Feeling nervous or searching for a word doesn’t mean you have nothing to contribute. Pause, use a simpler phrase, or ask for help when you need it. The goal is to share your meaning and connect with someone. Every time you try, you give yourself another chance to become more comfortable.'},
 {support:[],reflection:'A difficult start doesn’t decide the rest of your journey. Keep taking small steps, and notice how far you have come. Some days you will find the words quickly; other days you might need more time. Both are part of learning. When something feels difficult, return to one manageable task instead of judging your whole journey by that moment. Keep showing up for yourself, and let the next conversation be another opportunity to move forward.'},
 {support:['Conversation','Confidence','Real progress'],reflection:'You can begin again at any point. Choose one small thing you want to say in English today and give it a try. Your past experience doesn’t have to decide what you try next. Maybe you want to ask a question at work, speak while travelling, or join a conversation you usually avoid. Start with one useful sentence and build from there. You’re allowed to learn at your own pace and discover new possibilities along the way.'},
 {"support": ["Real conversations", "Real confidence", "Real progress"], "reflection": "A new language gives you a chance to see familiar things through somebody else’s eyes. A word can carry a family habit, a joke, a way of showing care, or a memory you would never have met in your own language. As you understand more, the world becomes a little less distant.", "paragraphs": ["A new language gives you a chance to see familiar things through somebody else’s eyes. A word can carry a family habit, a joke, a way of showing care, or a memory you would never have met in your own language. As you understand more, the world becomes a little less distant.", "You can begin that exploration with the English you have today. Listen to someone whose life looks different from yours. Ask what an expression means to them. Stay with a story long enough to hear the person behind the unfamiliar words. You are practising attention as well as language.", "There is a quiet kind of confidence in realising you can enter an unfamiliar conversation, ask for help, and find your way. You do not have to borrow somebody else’s accent or personality to belong there. Bring your own history, questions, and voice. They give the conversation something it would otherwise be missing.", "Let learning make your world wider this week. Read something you would not usually choose, listen without rushing to reply, and keep one expression that helps you understand a different point of view. The aim is to leave you with the skills and curiosity to keep opening those windows for yourself."]},
 {support:['Don’t translate every thought.','Think in English.'],reflection:'Start with a simple thought in English. It doesn’t have to be a perfect sentence—let the words you already know help you express it. Try naming what you see or describing what you are doing without first building a full sentence in your first language. If a word is missing, explain it with simpler words you already know. Give yourself time to practise this in ordinary moments. Little by little, expressing a thought directly in English can feel more natural.'},
 {support:['Work in progress','Better conversations','Bigger confidence','Fluent you'],reflection:"Some days, progress is so quiet that you almost overlook it. You stay in a conversation you would once have avoided. You ask a question without rehearsing it five times. You forget a word, find another way to explain yourself, and realise that the conversation can continue. These are changes worth noticing, even when you still feel far from fluent.",paragraphs:["Some days, progress is so quiet that you almost overlook it. You stay in a conversation you would once have avoided. You ask a question without rehearsing it five times. You forget a word, find another way to explain yourself, and realise that the conversation can continue. These are changes worth noticing, even when you still feel far from fluent.", "Learning a language asks you to tolerate the distance between what you can think and what you can currently say. That can feel frustrating, especially when you are used to being capable in other parts of your life. A simpler sentence does not make your thoughts less valuable. A pause does not take away your intelligence. You are learning how to express yourself through a new set of words.", "Give yourself patience, and give the practice your attention. Notice a correction. Return to a useful expression. Try the conversation again. You do not have to pretend the process is easy to recognise that your effort is building something. Your voice deserves room now, while you are still learning."]},
 {support:['New conversations','New places','A bigger you','More people','More opportunities','A brighter you'],reflection:'Don’t let hesitation keep you from entering. One small hello can be the beginning of a conversation you would otherwise miss. Think of a situation where you usually hold back, then prepare one sentence that could help you take part. It might be a greeting, a question, or a request for clarification. You don’t have to know how the whole conversation will go. Taking that first step gives you the chance to see what comes next.'},
 {support:['You have something to say.','Say it in English.'],reflection:'Your voice deserves to be heard. Pick something you care about and say a little about it today, using the English you have. Start with a sentence you can say comfortably, then add a little more when you feel ready. It’s okay to pause, rephrase, or tell someone you need a moment. Your thoughts don’t become less valuable because you are still learning how to express them. Give yourself a chance to be heard, one conversation at a time.'},
 {support:['Let’s speak English!'],reflection:'You don’t have to wait for someone else to start. Ask a question, share a thought, or tell a short story. Today can be your turn. Think about something you enjoyed, something you learned, or a question you would like to ask. Practise saying it aloud, then use it in a conversation when you have the opportunity. Listen to the reply and stay curious about the other person. Speaking is a shared experience, and you have something to bring to it.'}
];
export const dailyPractice = [
 'Try this today: record a short voice note about something that matters to you. Listen once, choose one phrase you want to improve, and try it again. A few focused minutes are enough to make a start.',
 'Try this today: share one opinion in English without apologising for your level first. If you need to pause or correct yourself, give yourself that time. Finishing your thought matters more than getting every word right.',
 'Try this today: think of one thing you can do now that used to feel difficult. Write it down, then choose one small next step. Let your own progress guide you rather than comparing yourself with someone else.',
 'Try this today: choose a situation you would like to handle more confidently and practise two sentences for it. You can start small, repeat them aloud, and use them when the opportunity comes.',
 'Try this today: listen to a short story or conversation from somewhere unfamiliar. Pick one phrase you like and think about when you could use it. Follow your curiosity and see where it takes you.',
 'Try this today: describe three things around you directly in English. Keep the sentences simple and use a different explanation if a word is missing. You can practise expressing meaning before searching for the perfect phrase.',
 'Try this today: think of a conversation you usually avoid. Write two sentences you could use to begin it, then say them aloud. Keep one useful correction and try again. Notice what becomes easier on the second attempt.',
 'Try this today: prepare a simple greeting and a follow-up question for someone you would like to speak with. A conversation can begin with a very small step. You can decide what to say next once it has started.',
 'Try this today: say one thought aloud in English that you would usually keep to yourself. Repeat it slowly if that helps, then add a reason or an example. Give your voice a little more space.',
 'Try this today: start a conversation with a question you actually want to ask. Listen to the answer and share a little about yourself in return. You have a part to play in making the conversation happen.'
];
quoteDetails.push(
 {support:[],reflection:'Readiness often grows through practice. You might be waiting to know more words, feel less nervous, or find the perfect moment to speak. Give yourself a smaller beginning instead: one greeting, one question, or a short voice note. You can pause, ask for help, and correct yourself as you go. Starting with the English you have gives you something real to build on. You don’t need complete confidence to take your first step.'},
 {support:[],reflection:'Listening gives you a chance to notice how English sounds in everyday life. Pay attention to a useful phrase, the rhythm of a sentence, or the way someone asks a question. Then try it aloud and make it your own. If the first attempt feels awkward, listen again and give yourself another try. Repetition can help you become more familiar with the language. Choose something short enough to enjoy and return to, rather than trying to understand everything at once.'},
 {support:[],reflection:'It can be difficult to recognise progress when you are the person living through every uncertain sentence. You remember the word that disappeared in the middle of a conversation, the question you misunderstood, the moment you wished you had stayed quiet. Meanwhile, the things that have become easier start to feel ordinary. You forget that, once, they were difficult too.',paragraphs:[
 'It can be difficult to recognise progress when you are the person living through every uncertain sentence. You remember the word that disappeared in the middle of a conversation, the question you misunderstood, the moment you wished you had stayed quiet. Meanwhile, the things that have become easier start to feel ordinary. You forget that, once, they were difficult too.',
 'Perhaps you can now follow a conversation without translating every line. Perhaps you asked someone to explain themselves instead of smiling and pretending to understand. Perhaps you found a simpler way to say something when the perfect word would not come. These moments rarely feel impressive while they are happening. They are how a language gradually becomes something you can use for yourself.',
 'There will still be days when English feels further away. Tiredness, worry, and a difficult conversation can make familiar words harder to reach. Give those days their proper size: one experience within a much longer story. Rest when you need to. Then return to something small enough to do with care, whether that is a paragraph you enjoy, a voice note, or a question you have been wanting to ask.',
 'You are building the ability to enter a conversation, make a choice, and find your own way through unfamiliar situations. Notice where you can already do that with a little less help. Keep a few examples of those moments for the days when you doubt yourself. You do not have to feel confident every time you practise. Give yourself another chance to speak, and let the evidence of your own progress grow.'
 ]}
);
dailyPractice.push(
 'Try this today: record a thirty-second introduction without writing a script first. Say what you can, pause when you need to, and finish your thought. Let this be a beginning you can build on.',
 'Try this today: listen to a short English clip and choose one useful sentence. Repeat it aloud, then change a few words to make it about your own life. Listen once more and try again.',
 'Try this today: write down three things that feel easier in English than they used to. Choose one small task for tomorrow, and keep this list to remind yourself of the progress you are making.'
);
quoteDetails.push({support:[],reflection:'In Egypt, we sometimes make it difficult for each other to be ourselves. Why do some people mock an Egyptian mixing up “B” and “P” or pronouncing “th” differently, yet encourage an American learning Arabic or respect an Indian speaking English? We deserve that same encouragement. Learning another language is challenging, especially when the job market makes it feel compulsory. It also opens your mind and gives you new ways to express yourself. There is nothing shameful about your Arabic showing up in your English accent. You can work on pronunciation so people understand you clearly while still sounding like yourself. Before laughing at someone’s pronunciation, remember the effort they are making to communicate in another language. Your accent tells your story. It shouldn’t silence your voice.'});
dailyPractice.push('Try this today: say one thought aloud in English without apologising for your accent. Practise a sound if it helps you communicate more clearly, and encourage someone else who is learning. A little kindness can help both of you keep speaking.');
quoteDetails.push({support:[],reflection:'I became much more empathetic towards my students when I started learning French myself. I opened mobile apps, revisited old French courses and schoolbooks, and started having conversations with my phone! Suddenly, I understood what it feels like to understand someone but not be able to reply. I struggled with the French “R” because my English pronunciation habits kept getting in the way. And I felt the frustration of recognising a word but not remembering what it means. I took a placement test at a language centre, waited my turn, felt disappointed, then found my motivation again. It even brought back a school memory: in second grade, I had to learn how to ask to go to the bathroom in French before I could actually go! Being a teacher doesn’t make me immune to feeling awkward as a learner. It reminds me why patience, encouragement, and space to make mistakes matter so much.'});
dailyPractice.push('Here’s what I want you to remember: understanding can come before speaking. Needing time to reply doesn’t mean you aren’t learning. Try using one small sentence today, even if you hesitate. Forget a word? Look it up and use it in your own sentence. You don’t have to feel confident every day to keep making progress. I’m learning that alongside you.');
quoteDetails.push({support:[],reflection:"Your value is not by any means tied to the number of skills you've gained over the years! The cultural pressure might give you the impression that you are obliged to own skills and learn languages to be able to fit in in the market, or at work, or with certain groups of friends.",paragraphs:["Your value is not by any means tied to the number of skills you've gained over the years! The cultural pressure might give you the impression that you are obliged to own skills and learn languages to be able to fit in in the market, or at work, or with certain groups of friends.", "Here's your new vocabulary for today: Bullshit!", "Cambridge Dictionary meaning, paraphrased: nonsense or something untrue.", "It's just a skill, like any other skill that is sometimes required and sometimes not.\nIt's not by any means related to your identity. Remember that!"]});
dailyPractice.push("It's just a skill, like any other skill that is sometimes required and sometimes not.\nIt's not by any means related to your identity. Remember that!");
quoteDetails.push({"support": [], "reflection": "Here's a joke. I started learning Ballet as a 27-year-adult.", "paragraphs": ["Here's a joke. I started learning Ballet as a 27-year-adult.", "Not only was I too old to begin, but also I was a bit overweight, with torn cruciate knee ligament and hurt ankles. I was the chubbiest in class.. ", "But guess what? I was the best in class with the moves and the dances!", "My body memorized the music and moves so well that I felt like I wanted to do this since I was a kid! Why didn't I start younger? I don't know and I don't care.", "All I know is today. And today I choose to do what I love, free as a bird as if the word \"Obstacles\" never existed in my dictionary.", "Choose to do the same. The word \"late\" doesn’t apply to all people.\nDon’t let people frustrate you on when you’ve started..what matters is that you’re brave enough to have started.", "There’s grace in those journeys where we begin from where we are, and exert all the effort we could."]});
dailyPractice.push("All I know is today. And today I choose to do what I love, free as a bird as if the word \"Obstacles\" never existed in my dictionary.");

dailyQuotes.push({"image": "./images/daily-motivation-consistency-conversation.png", "alt": "An English instructor and two adult learners enjoying conversation around a table", "quote": "Even I need consistency!", "embedded": false});
quoteDetails.push({"support": [], "reflection": "I’m at my most fluent when I’m teaching the most classes. Why? Because practice is a rule none of us is exempt from—not even your instructor.", "paragraphs": ["I’m at my most fluent when I’m teaching the most classes. Why? Because practice is a rule none of us is exempt from—not even your instructor.", "Being fluent doesn’t mean finding every word instantly or knowing the vocabulary for every topic. We all pause, forget, and learn something new.", "So don’t worry when the words take a moment. Keep giving yourself reasons to use them."]});
dailyPractice.push("So don’t worry when the words take a moment. Keep giving yourself reasons to use them.");
dailyQuotes.push({"image": "./images/daily-motivation-safe-learning-original.png", "alt": "An adult learner gaining confidence with a kind, patient tutor", "quote": "I hated my second-grade teacher, too!", "embedded": false});
quoteDetails.push({"support": [], "reflection": "I struggled with maths. It wasn’t just the numbers—it was how I felt in her classroom. She would shout at me in front of everyone. Once, my hand shook as I tried to answer a question on the board.", "paragraphs": ["I struggled with maths. It wasn’t just the numbers—it was how I felt in her classroom. She would shout at me in front of everyone. Once, my hand shook as I tried to answer a question on the board.", "Those experiences stayed with me. I grew up avoiding maths because trying brought back feelings I didn’t want to revisit.", "Maybe you have similar memories of learning English. If you do, start small: choose something you enjoy, practise with someone patient, and give yourself room to make mistakes without embarrassment.", "Learning is for you. You deserve to experience it with support, patience, and respect."]});
dailyPractice.push("Learning is for you. You deserve to experience it with support, patience, and respect.");
dailyQuotes.push({"image": "./images/daily-motivation-live-to-learn-original.png", "alt": "An illustrated journey through learning to drive, conversation, parenthood, and reading later in life", "quote": "We live to learn!", "embedded": false});
quoteDetails.push({"support": [], "reflection": "We learn languages and how to drive. We learn how to work, build relationships, become partners, and raise children.", "paragraphs": ["We learn languages and how to drive. We learn how to work, build relationships, become partners, and raise children.", "We learn how to treat people with care, understand different cultures, and see things from another perspective.", "Learning keeps us curious and gives us room to grow. What a gift—to keep discovering, for as long as we can."]});
dailyPractice.push("Learning keeps us curious and gives us room to grow. What a gift—to keep discovering, for as long as we can.");
dailyQuotes.push({"image": "./images/daily-motivation-learned-through-love.png", "alt": "A young woman writing stories in her bedroom with novels, music and an English TV show nearby", "quote": "I learned through what I loved!", "embedded": false});
quoteDetails.push({"support": [], "reflection": "I didn’t learn English from a teacher. I loved the language—and Hannah Montana had a lot to do with it. Yes, really!", "paragraphs": ["I didn’t learn English from a teacher. I loved the language—and Hannah Montana had a lot to do with it. Yes, really!", "I spent hours alone in my room watching English series and films, listening to songs, and reading the full English novels from my own and my older sister’s school curriculum. I even wrote my own short stories!", "In preparatory school, I started volunteering as a translator. In my first year of university, I started teaching.", "You, too, can go further than you ever imagined by enjoying what you do—and becoming disciplined about making time for it. Find something you love, keep showing up, and give it room to take you somewhere new."]});
dailyPractice.push("You, too, can go further than you ever imagined by enjoying what you do—and becoming disciplined about making time for it. Find something you love, keep showing up, and give it room to take you somewhere new.");
dailyQuotes.push({image:'./images/daily-motivation-small-steps-teacher.webp',alt:'An adult English teacher and learner smiling together as they practise a phrase from an open book',quote:'Small steps still count.',embedded:false});
quoteDetails.push({support:[],reflection:'You do not need a perfect sentence to make progress. One useful phrase, spoken aloud and used again, is a small step worth keeping.',paragraphs:['You do not need a perfect sentence to make progress. One useful phrase, spoken aloud and used again, is a small step worth keeping.','A good learning space gives you room to pause, ask a question and try again. Your teacher can guide you, but the little moments when you choose to use your English are yours.','Today, borrow one phrase from something you read or watch. Say it once, change one detail, then use it in a message or conversation. Keep it simple enough to repeat tomorrow.']});
dailyPractice.push('Your small step: write one new phrase in your notebook, make it about your own life and say it aloud. One phrase. One brave try.');
// A new reflection requested by the owner; the earlier archived story remains unchanged.
const mathTeacherOriginalIndex=dailyQuotes.findIndex(entry=>entry.image==='./images/daily-motivation-safe-learning-original.png');
dailyQuotes.push({...dailyQuotes[mathTeacherOriginalIndex],image:'./images/daily-motivation-math-teacher-board.webp',alt:'A stern Math teacher scolding a worried schoolgirl beside an incorrect answer on the blackboard',quote:'I hated my Math teacher, too!'});
quoteDetails.push({"support":[],"reflection":"Sometimes, what stays with us from a classroom has very little to do with the subject. We remember how it felt to hesitate, to ask a question, or to get an answer wrong while everyone was listening.","paragraphs":["Sometimes, what stays with us from a classroom has very little to do with the subject. We remember how it felt to hesitate, to ask a question, or to get an answer wrong while everyone was listening.","Over time, that feeling can become a belief about ourselves: ‘I’m bad at Math.’ ‘Languages just aren’t for me.’ We carry those conclusions into adulthood, often without questioning where they came from.","If English brings back that same fear, you deserve the chance to experience learning differently.","Give yourself permission to try in a space where questions are welcome. Start with one conversation, one useful sentence, or one question you would usually keep to yourself. Let that experience give you new evidence about what you can do.","And if you teach, remember the responsibility in your next response. The learner in front of you may carry your words long after they forget the lesson. Choose words that help them return with curiosity and the courage to try again."]});
dailyPractice.push("Ask one question you would usually keep to yourself. Give yourself the chance to be supported.");
const LEGACY_MOTIVATION_COUNT=dailyQuotes.length;
export const ADDITIONAL_MOTIVATIONS_START=Math.floor(Date.UTC(2026,10,23)/86400000);
for(const entry of additionalMotivations){
 dailyQuotes.push({image:entry.image,alt:entry.alt,quote:entry.title,embedded:false});
 quoteDetails.push({support:[],reflection:entry.paragraphs[0],paragraphs:entry.paragraphs});
 dailyPractice.push('');
}
export function motivationShareUrl(entry,base='https://speakboldly.space/'){
 if(entry.customDate)return new URL('./motivation/?motivation='+entry.customDate,base).href;
 const name=entry.image.split('/').pop().replace(/\.(?:png|webp)$/,'.html');return new URL('./motivation/'+name,base).href;
}
export function motivationCopyUrl(entry){if(entry.customDate)return motivationShareUrl(entry);const name=entry.image.split('/').pop().replace(/^daily-motivation-/,'').replace(/\.(?:png|webp)$/,'.html');const url=new URL('/motivation/share/'+name,'https://speakboldly.space/');const preview=motivationPreviews[entry.image];if(preview)url.searchParams.set('picture',preview.version);url.searchParams.set('share','picture-title-3');return url.href;}
export async function copyMotivationLink(win,entry){
 const url=motivationCopyUrl(entry);
 await win.navigator.clipboard.writeText(url);
 return url;
}
export function clientDailyMotivation(now=new Date()){
 const custom=motivationSettings().message;if(custom)return {day:motivationDay(now,cairoDayNumber),quote:custom.quote,image:custom.image,paragraphs:custom.reflection?custom.reflection.split(/\n\s*\n/):[],url:motivationShareUrl({customDate:custom.date})};
 const day=motivationDay(now,cairoDayNumber),index=motivationIndexForDate(now),entry=dailyQuotes[index],details=quoteDetails[index];
 return {day,quote:entry.quote,image:new URL(motivationPreviews[entry.image]?.emailImage||entry.image,'https://speakboldly.space/').href,paragraphs:details.paragraphs||[details.reflection,dailyPractice[index]],url:motivationShareUrl(entry)};
}
export function initializeGallery(doc, win) {
 const page = doc.querySelector('#daily-quote');
 if (!page||page.dataset.galleryInitialized) return;
 page.dataset.galleryInitialized='true';
 const cacheKey='sb-public-motivation-v1:'+MOTIVATION_PIN.revision+':'+(new URL(win.location.href).searchParams.get('motivation')||'current');let restored=false;try{const cached=JSON.parse(win.localStorage.getItem(cacheKey)||'null');if(cached&&Date.now()-cached.savedAt<86400000&&cached.settings&&typeof cached.settings.frozen==='boolean'){setMotivationSettings(cached.settings);restored=true;}}catch{}
 let ready=true,day = null,currentEntry,shareFile=null;const share=doc.createElement('button');share.type='button';share.className='button light small';share.textContent='Share motivation';const shareStatus=doc.createElement('p');shareStatus.setAttribute('role','status');const copy=doc.createElement('button');copy.type='button';copy.className='button light small';copy.textContent='Copy motivation link';copy.disabled=true;const copyField=doc.createElement('input');copyField.type='text';copyField.readOnly=true;copyField.hidden=true;copyField.setAttribute('aria-label','Motivation link');const sharing=doc.createElement('div');sharing.className='motivation-sharing';sharing.append(share,copyField,shareStatus);copy.onclick=async()=>{if(!currentEntry)return;try{await copyMotivationLink(win,currentEntry);copyField.hidden=true;shareStatus.textContent='Link copied. Paste it into WhatsApp or another app to load the picture preview.';}catch{copyField.value=motivationCopyUrl(currentEntry);copyField.hidden=false;copyField.focus();copyField.select();shareStatus.textContent='Copy the selected link to share this motivation.';}};page.querySelector('#daily-quote-reflection').after(sharing);share.onclick=async()=>{if(!currentEntry)return;const url=motivationCopyUrl(currentEntry);try{if(win.navigator.share){const data=shareFile&&win.navigator.canShare?.({files:[shareFile]})?{title:'Motivation — '+currentEntry.quote,text:'Motivation — '+currentEntry.quote+'\n'+url,files:[shareFile]}:{title:'Motivation — '+currentEntry.quote,text:'Motivation — '+currentEntry.quote,url};await win.navigator.share(data);}else{await win.navigator.clipboard.writeText(url);shareStatus.textContent='Link copied. Share it with today’s picture and motivation.';}doc.dispatchEvent(new win.CustomEvent('sb-reward-share',{detail:{source:url,host:sharing}}));}catch(error){if(error.name!=='AbortError')shareStatus.textContent='Share this link: '+url;}};
 function refresh() {
  if(!ready||page.hidden)return;
  const now = new win.Date(), nextDay = motivationDay(now,cairoDayNumber);
  if (day === nextDay) return;
  day = nextDay;
  const sharedName=new URL(win.location.href).searchParams.get('motivation-entry'),sharedIndex=dailyQuotes.findIndex(q=>q.image.split('/').pop().replace(/\.(?:png|webp)$/,'')===sharedName);
  const index = sharedIndex>=0?sharedIndex:motivationIndexForDate(now),custom=sharedIndex>=0?null:motivationSettings().message,entry=custom?{quote:custom.quote,image:custom.image,alt:custom.quote,customDate:custom.date}:dailyQuotes[index],details=custom?{paragraphs:custom.reflection?custom.reflection.split(/\n\s*\n/):[]}:quoteDetails[index];currentEntry=entry;page.dataset.publicShareUrl=motivationCopyUrl(entry);doc.dispatchEvent(new win.Event('sb-public-share-url'));copy.disabled=false;copyField.hidden=true;shareFile=null;shareStatus.textContent='';
  const displayImage=motivationPreviews[entry.image]?.image||entry.image;
  if(win.navigator.canShare&&win.File&&win.fetch)win.fetch(new URL(displayImage,doc.baseURI)).then(response=>{if(!response.ok)throw Error('Image unavailable');return response.blob();}).then(blob=>{if(currentEntry===entry)shareFile=new win.File([blob],displayImage.split('/').pop().replace(/^daily-motivation-/,'motivation-'),{type:blob.type||'image/png'});}).catch(()=>{});
  const teaser=page.querySelector('.motivation-next-teaser'),upcoming=nextMotivationForDate(now);
  if(teaser){teaser.hidden=!upcoming;if(upcoming){const picture=teaser.querySelector('img');picture.src=motivationPreviews[upcoming.image]?.image||upcoming.image;picture.alt='Next motivation preview: '+upcoming.alt;}}
  page.querySelector('#daily-quote-image').src = displayImage;
  page.querySelector('#daily-quote-image').alt = entry.alt + (entry.embedded ? '. ' + entry.quote : '');
  const headline = doc.createElement('strong');
  const heading = page.querySelector('#daily-quote-text');
  const title = entry.quote;
  headline.textContent = title;
  heading.replaceChildren(headline);
  heading.hidden = !title;
  const reflection=page.querySelector('#daily-quote-reflection');
  reflection.replaceChildren(...(details.paragraphs||[details.reflection,dailyPractice[index]]).map(text=>{const paragraph=doc.createElement('p');if(text.startsWith('Cambridge Dictionary meaning')){const definition=doc.createElement('em');definition.textContent=text;paragraph.append(definition);}else paragraph.textContent=text;return paragraph;}));
 }
 const staticShared=dailyQuotes.some(q=>q.image.split('/').pop().replace(/\.(?:png|webp)$/,'')===new URL(win.location.href).searchParams.get('motivation-entry'));
 const check=()=>staticShared?Promise.resolve():refreshMotivationSettings(doc,{force:restored}).then(()=>{restored=false;ready=true;day=null;refresh();try{win.localStorage.setItem(cacheKey,JSON.stringify({savedAt:Date.now(),settings:motivationSettings()}));}catch{}});const initialCheck=check().catch(()=>{});doc.addEventListener('daily-motivation-settings-changed',()=>{day=null;refresh();});
 let interval;
 function start() { win.clearInterval(interval); interval = win.setInterval(()=>{refresh();if(!doc.hidden&&!page.hidden)check();}, 60000); refresh(); }
 start();
 const visibility=new win.MutationObserver(refresh);
 visibility.observe(page,{attributes:true,attributeFilter:['hidden']});
 win.addEventListener('hashchange', refresh);
 doc.addEventListener('visibilitychange', () => { if (!doc.hidden&&!page.hidden) {refresh();check();} });
 win.addEventListener('pagehide', () => win.clearInterval(interval));
 win.addEventListener('pageshow', start);
 return initialCheck;
}
export const pageReady=typeof document==='undefined'?null:initializeGallery(document,window);


