import {courses,programPriceLabels} from './courses.js?v=hub-welcome-1';
// Free website guidance: public information, clarification and user-chosen contact links.
const link=(label,href)=>({label,href});
export const GUIDE_CONTACT={phone:'+20 128 378 6904',whatsapp:'https://wa.me/201283786904',instagram:'https://ig.me/m/speakboldly.space',email:'Contactus@speakboldly.space'};
export const GUIDE_TOPICS=['Which program is right for me?','How much is General English?','How do I book a session?','How long is a level?','Where is my Learning Hub?','Where are my books and practice sheets?','How can I contact the team?'];
export function guideContactLinks(question=''){
 const body='Hi, my inquiry is: '+String(question).trim().slice(0,500);
 return [link('WhatsApp · '+GUIDE_CONTACT.phone,GUIDE_CONTACT.whatsapp+'?text='+encodeURIComponent(body)),link('Message on Instagram',GUIDE_CONTACT.instagram),link('Email Speak Boldly','mailto:'+GUIDE_CONTACT.email+'?subject='+encodeURIComponent('Speak Boldly inquiry')+'&body='+encodeURIComponent(body))];
}
export function safeGuideHref(href,origin){
 try{const url=new URL(href,origin);if(url.protocol==='mailto:')return url.pathname.toLowerCase()===GUIDE_CONTACT.email.toLowerCase()?url.href:null;if(url.protocol!=='https:'&&url.origin!==origin)return null;if([origin,'https://speakboldly.space'].includes(url.origin))return url.href;if(url.origin==='https://wa.me'&&url.pathname==='/201283786904')return url.href;if(url.origin==='https://ig.me'&&url.pathname==='/m/speakboldly.space')return url.href;if(url.origin==='https://www.instagram.com'&&url.pathname==='/speakboldly.space/')return url.href;}catch{}return null;
}
const replies={
 programs:{text:'Start with what you want to do in English. General English develops everyday communication across 12 levels. Focused workshops support interviews, business writing, presentations and pronunciation.',links:[link('Explore the programs','/programs/')],choices:['How much is General English?','How do I start?','Are sessions online or in person?']},
 start:{text:'Reserve a 60-minute spoken and written placement with needs analysis. Complete both free online tests before your appointment; you may reserve a time first. We’ll review your results, goals and the program that interests you to agree a suitable starting point.',links:[link('Find your starting point','/assessments/')],choices:['How do I book a session?','How much is General English?']},
 price:{text:'General English is 4,000 EGP instead of 4,650 EGP for one complete level: 12 chapter sessions and one exam. Choose two or three private sessions a week, lasting 60 minutes. Business English is 4,500 EGP and is coming soon. Interview preparation is 850 EGP, business email and writing is 2,000 EGP, and meetings, presentation and public speaking is 3,500 EGP. Corporate training and face-to-face sessions are priced by quote.',links:[link('See programs and prices','/programs/')],choices:['How long is a level?','How do I start?','How do I book a session?']},
 duration:{text:'A General English level includes 13 sessions: 12 chapters and one exam. At two sessions a week, allow about seven weeks; at three a week, about five weeks. Private General English sessions last 60 minutes. Your instructor confirms the dates with you.',links:[link('View General English','/programs/general-english/')],choices:['How much is General English?','How do I book a session?']},
 booking:{text:'New to General English? Reserve your 60-minute placement and needs analysis. Complete both online assessments before your appointment. Already enrolled? Open the calendar to request a session with your instructor. Bookings are subject to confirmation.',links:[link('Take the assessments','/assessments/'),link('Book your placement','/learn/session-calendar/?booking=placement#students-portal/student/calendar'),link('Enrolled? Book a session','/learn/session-calendar/?booking=session#students-portal/student/calendar')],choices:['How do I start?','Can I reschedule a session?']},
 enrolled:{text:'Your Learning Hub brings together your calendar, course practice, exams, learning materials and Ask Your Coach. Use the passwords your instructor shares with you. Daily Challenge and Culture Corner also offer independent practice.',links:[link('Open the Learning Hub','/learn/'),link('Ask Your Coach','/learn/ask-your-coach/')],choices:['How do I book a session?','I forgot my folder password','Will I receive homework?']},
 password:{text:'Use the current folder password shared by your instructor. I can explain where to enter it, but I can’t retrieve or reset private passwords here. Ask your coach for the correct level or folder password.',links:[link('Ask Your Coach','/learn/ask-your-coach/'),...guideContactLinks('I need help with my learning-folder password.')],choices:['Where is my Learning Hub?']},
 faq:{text:'The full FAQs cover getting started, sessions and practical learning questions. They open in another tab so you can keep your place here.',links:[link('Read all FAQs','/faqs/')],choices:['How do I start?','How much is General English?']},
 studio:{text:'SB Studio offers guided conversation scenes and an optional free AI trial that runs on a supported device. The AI reads typed replies and requires a model download the first time. Guided practice works without that download.',links:[link('Try SB Studio','/learn/sb-studio/')],choices:['Where is my Learning Hub?','How can I contact the team?']},
 quote:{text:'In-person, group and corporate arrangements need a personalised quote. Tell the team your goals, preferred format and group size so they can advise you accurately.',links:[link('Explore Pro Services','/programs/'),...guideContactLinks('I would like a personalised quote.')],choices:['Are sessions online or in person?','How can I contact the team?']}
};
const programRoutes=[
 ['general-8','general-english',/general english|الانجليزي العام|جنرال/],
 ['business-english','business-english',/business english|بيزنس.*انجليش|انجليزي للاعمال/],
 ['interview','english-interview-preparation',/interview|انترفيو|مقابله.*عمل/],
 ['writing','business-email-writing',/business writing|email writing|writing workshop|كتابه.*ايميل/],
 ['speaking','meetings-presentations-public-speaking',/presentation|public speaking|speaking workshop|عرض تقديمي/]
];
const learningRoutes=[
 {id:'books',pattern:/student zone|student books?|activity books?|\btextbooks?\b|where.*\bbooks?\b|الكتب|كتاب/,route:'/learn/sb-student-zone/',label:'SB Student Zone',text:'Find your Student Book and Activity Book in SB Student Zone. Choose your course folder and use your registered email and the folder password.',arabic:'الـStudent Book والـActivity Book موجودين في SB Student Zone. اختار فولدر الكورس واستخدم الإيميل المسجّل وباسورد الفولدر.'},
 {id:'practice',pattern:/practice zone|practice sheets?|worksheets?|اوراق تدريب|شيتات/,route:'/learn/practice-zone/',label:'Practice Zone',text:'Open Practice Zone for extra practice sheets. Sign in with your registered email and the password your coach gave you.',arabic:'التمارين الإضافية موجودة في Practice Zone. استخدم الإيميل المسجّل والباسورد اللي الكوتش ادّاهولك.'},
 {id:'culture',pattern:/culture corner|\bbrooklyn\b|\bsitcom\b|مشاهد.*مسلسل/,route:'/learn/culture-corner/',label:'Culture Corner',text:'Open Culture Corner to choose a series or a film activity and practise English with it.',arabic:'في Culture Corner تقدر تختار مسلسل أو نشاط على فيلم وتتدرّب على الإنجليزي.'},
 {id:'daily',pattern:/daily challenge|تحدي.*يومي/,route:'/learn/daily-challenges/',label:'Daily Challenge',text:'Open Daily Challenge for a short practice activity.',arabic:'افتح Daily Challenge عشان تعمل تدريب قصير.'},
 {id:'exam-access',pattern:/\bexam\b|\bexams\b|امتحان/,route:'/learn/test-yourself/',label:'Exams',text:'Open the exams area, choose the curriculum and level your coach assigned, and use the current exam password.',arabic:'افتح صفحة الامتحانات واختار المنهج والليفل اللي الكوتش حددهملك، واستخدم باسورد الامتحان الحالي.'}
];
const normalise=text=>String(text).normalize('NFKC').toLowerCase().replace(/[’‘]/g,"'").replace(/[\u064B-\u065F\u0670]/g,'').replace(/[أإآ]/g,'ا').replace(/ة/g,'ه').trim();
const words=text=>normalise(text).match(/[\p{L}\p{N}]+/gu)||[];
const stop=new Set(['i','a','the','to','do','how','can','is','it','my','you','and','in','of','will','what','me','with','does','for','are','on','we','be']);
const faqIntents=[
 ['rescheduling',/\breschedul\w*|\bcancel\w*|\bpostpon\w*|تاجيل|الغاء|اغير.*(?:معاد|موعد)/],
 ['forgetting-a-word',/(?:forget|forgot|forgetting).*(?:word|vocab)|نسيت.*كلم|انسي.*كلم/],
 ['remembering-words',/\bvocab\w*|(?:remember|learn|memor\w*).*(?:word|phrase)|حفظ.*كلم|احفظ.*كلم/],
 ['translation',/\btranslat\w*|ترجم/],
 ['grammar-in-practice',/(?:grammar|rule).*(?:mistake|speaking|use)|(?:know|understand).*rule.*still|قواعد.*غلط/],
 ['grammar-rules',/\bgrammar\b|\bgrammatical\b|memor\w*.*rule|جرامر|قواعد/],
 ['homework',/\bhomework\b|\bassignment\b|واجب/],
 ['your-progress',/\bprogress\b|improv\w*.*(?:know|measure)|(?:know|measure).*improv|تحسن|تقدم/],
 ['your-instructor',/same.*(?:teacher|instructor)|(?:change|different).*(?:teacher|instructor)|نفس.*مدرس/],
 ['session-format',/\bonline\b|\bin person\b|\bin-person\b|\bzoom\b|where.*(?:located|based|classes|lessons)|اونلاين|حضوري|فين.*(?:مكان|جلس)/],
 ['session-length',/how long.*(?:session|lesson|class)|(?:session|lesson|class).*(?:duration|length|minutes)|مده.*(?:سيشن|جلسه|حصه)/],
 ['starting-english',/\bbeginner\b|no english|don.?t (?:know|speak).*english|مبتدئ|مش.*بعرف.*انجليزي/]
];
function answer(value,topic){return {kind:'answer',...value,topic,next:{topic,clarificationPending:false}};}
export function guideReply(message,faqGroups=[],context={}){
 const raw=String(message).trim(),query=normalise(raw),items=faqGroups.flatMap(group=>group.items||[]),exact=items.find(item=>normalise(item.question)===query);
 if(exact)return answer({text:exact.answer,links:exact.links||[],choices:['How do I start?','How can I contact the team?']},exact.id);
 if(/^(?:hi|hello|hey|اهلا|مرحبا)[!. ]*$/.test(query))return answer({text:'Hi! I’m SB Bot, your automated website guide. Choose a suggested question or type your own about Speak Boldly.',links:[],choices:GUIDE_TOPICS},'hello');
 if(/(?:are you|is this).*(?:bot|robot|human|ai)|انت.*(?:روبوت|بوت|انسان)/.test(query))return answer({text:'I’m SB Bot, an automated guide using Speak Boldly’s website information. I can help with common questions and connect you to the team when you need a person.',links:guideContactLinks(),choices:GUIDE_TOPICS.slice(0,3)},'identity');
 const arabic=/[\p{Script=Arabic}]/u.test(query);
 const priceQuestion=/\b(?:price|prices|cost|fee|fees|much)\b|بكام|سعر|تكلف/.test(query);
 const timingQuestion=/\b(?:duration|sessions|weeks)\b|how long|مده|كام.*(?:جلس|سيشن)/.test(query);
 const explicitProgram=programRoutes.find(([, ,pattern])=>pattern.test(query));
 const program=explicitProgram||((priceQuestion||timingQuestion)&&programRoutes.find(([id])=>id===context.program));
 if(program&&(priceQuestion||timingQuestion||program[0]!=='general-8')){
  const [id,route]=program,course=courses.find(item=>item.id===id),fee=programPriceLabels(course);
  const details=[];
  if(course.comingSoon)details.push(arabic?'الكورس قريبًا.':'This program is coming soon.');
  if(priceQuestion&&fee)details.push(arabic?'السعر '+fee.current+'.':fee.current+(fee.previous?' (previously '+fee.previous+')':'')+'.');
  if(timingQuestion)details.push(id==='general-8'?(arabic?'الليفل فيه ١٢ جلسة للفصول وجلسة امتحان.':'One level has 12 chapter sessions and one exam.'):course.duration+'.');
  if(!priceQuestion&&!timingQuestion&&!course.comingSoon)details.push(course.summary||course.description);
  if(!details.length)details.push(arabic?'صفحة الكورس فيها التفاصيل الحالية.':'The program page has the current details.');
  const reply=answer({text:details.join(' '),links:[link(course.displayTitle||course.title,'/programs/'+route+'/')],choices:arabic?['بكام؟','مدة الكورس قد إيه؟']:['How much does it cost?','How long is it?']},'program-detail');
  reply.next.program=id;return reply;
 }
 if(/\bpassword\b|\bpasscode\b|باسورد|باسوورد|كلمه.*سر/.test(query))return answer(replies.password,'password');
 const matches=learningRoutes.filter(item=>item.pattern.test(query));
 if(matches.length)return answer({text:matches.map(item=>arabic?item.arabic:item.text).join('\n\n'),links:matches.map(item=>link(item.label,item.route)),choices:arabic?['فين الـLearning Hub؟','نسيت باسورد الفولدر']:['Where is my Learning Hub?','I forgot my folder password']},matches[0].id);
 if(/\bcontact\b|\bwhatsapp\b|\binstagram\b|\bemail\b|\be-mail\b|\bhuman\b|\btalk to (?:the team|someone)\b|واتس|انستجرام|ايميل|تواصل/.test(query))return answer({text:'Contact the Speak Boldly team using whichever works best for you. WhatsApp: '+GUIDE_CONTACT.phone+'. Email: '+GUIDE_CONTACT.email+'.',links:guideContactLinks(context.clarificationQuestion||raw),choices:[]},'team');
 for(const [id,pattern]of faqIntents){if(!pattern.test(query))continue;const item=items.find(value=>value.id===id);if(item)return answer({text:item.answer,links:item.links||[],choices:id==='rescheduling'?['How do I book a session?','How can I contact the team?']:['Where is my Learning Hub?','How can I contact the team?']},id);}
 if(/\b(?:ielts|toefl|write boldly|english momentum)\b|(?:kids|children).*(?:course|program|english)/.test(query))return answer({text:'That program isn’t currently listed among our available programs. You can explore the current options or ask the team about a suitable alternative.',links:[link('View current programs','/programs/'),...guideContactLinks(raw)],choices:['Which program is right for me?']},'unavailable');
 if(/\b(?:quote|corporate|group|in person|in-person)\b|شرك|مجموع|عرض.*سعر/.test(query))return answer(replies.quote,'quote');
 if(/\b(?:book|booking|reserve|reservation|appointment)\b|حجز|احجز/.test(query))return answer(replies.booking,'booking');
 if(/how long|how many.*(?:session|week|month)|times a week|per week|level.*(?:duration|length)|مده.*(?:كورس|مستوي)|كام.*(?:اسبوع|شهر|سيشن)/.test(query))return answer(replies.duration,'duration');
 if(/\b(?:price|prices|cost|costs|fee|fees|pay|payment|tuition)\b|how much|بكام|سعر|اسعار|تكلف|فلوس/.test(query))return answer(replies.price,'price');
 if(/\b(?:start|begin|assessment|assessments|placement|register|registration)\b|learner.?type|ابد|تسجيل|تحديد.*مستوي/.test(query))return answer(replies.start,'start');
 if(/\b(?:studio|conversation|ai)\b|محادث/.test(query))return answer(replies.studio,'studio');
 if(/\b(?:enrolled|library|calendar|exam|exams|student|hub)\b|already.*(?:course|learn)|ليرنينج|طالب|learning hub|مكتبه|امتحان|جدول/.test(query))return answer(replies.enrolled,'enrolled');
 if(/\bfaqs?\b|frequently asked/.test(query))return answer(replies.faq,'faq');
 if(/\b(?:program|programs|course|courses|workshop|workshops|learn)\b|كورس|برنامج|برامج|تعلم/.test(query))return answer(replies.programs,'programs');
 const tokens=words(query).filter(word=>word.length>2&&!stop.has(word));let best=null,score=0;
 for(const item of items){const title=new Set(words(item.question));const matching=tokens.filter(word=>title.has(word)).length;const value=matching/Math.max(2,tokens.length);if(matching>=2&&value>score){score=value;best=item;}}
 if(best&&score>=.6)return answer({text:best.answer,links:best.links||[],choices:['Read all FAQs','How can I contact the team?']},best.id);
 if(context.clarificationPending)return {kind:'handoff',text:'I couldn’t find a reliable answer to that in our website information. The team can help with your specific question.\nWhatsApp: '+GUIDE_CONTACT.phone+'\nEmail: '+GUIDE_CONTACT.email,links:guideContactLinks((context.clarificationQuestion||'')+'\nFollow-up: '+raw),choices:['Read all FAQs'],next:{clarificationPending:true,clarificationQuestion:context.clarificationQuestion||raw}};
 return {kind:'clarify',text:'Let me make sure I point you to the right place. Is this about joining a program, your current lessons, or something else? Choose a question below, or add a little more detail. You can also message the team directly.',links:guideContactLinks(raw),choices:['Which program is right for me?','Where is my Learning Hub?','How can I contact the team?'],next:{clarificationPending:true,clarificationQuestion:raw}};
}
