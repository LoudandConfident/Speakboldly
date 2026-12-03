// A free website guide: answers come from public site content, not an AI service.
const link=(label,href)=>({label,href});
export const GUIDE_TOPICS=['Find a program','How do I start?','Prices & sessions','I’m already enrolled','FAQs','Talk to the team'];
const replies={
 programs:{text:'Start with your goals. General English builds everyday communication; focused workshops support interview preparation, business writing, presentations and pronunciation.',links:[link('Explore programs','/programs/')]},
 start:{text:'Choose a program that interests you, take the English placement and learner-type tests, then book a 30-minute spoken and written placement session with needs analysis. We’ll agree a suitable starting point and plan together.',links:[link('Find your starting point','/assessments/')]},
 price:{text:'General English is 4,000 EGP per complete level: 12 chapter sessions and one exam. Choose two or three private sessions a week, lasting 60–80 minutes. Other programs show their own prices; selected services require a quote.',links:[link('See programs & prices','/programs/')]},
 enrolled:{text:'Your Learning Hub brings together your calendar, learning materials, practice, exams and Ask Your Coach. Use the folder passwords shared by your instructor. Daily Challenge and Culture Corner also offer independent practice.',links:[link('Open the Learning Hub','/learn/'),link('Session Calendar','/learn/session-calendar/')]},
 faq:{text:'Our FAQs open in a separate tab, so you can keep your place here.',links:[link('Read the FAQs','/faqs/')]},
 team:{text:'For a personal recommendation, booking or a question about your account, contact the Speak Boldly team on WhatsApp.',links:[link('Talk on WhatsApp','https://wa.me/201283786904?text=Hi%2C%20my%20inquiry%20is%20about%20Speak%20Boldly.') ]},
 studio:{text:'SB Studio is a space to practise independently. Try the free conversation experience on a supported browser, or explore the guided speaking practice.',links:[link('Try SB Studio','/learn/sb-studio/')]}
};
const patterns=[['enrolled',/enrolled|already|password|library|homework|calendar|exam|student|طالب|باسورد|باسوورد|امتحان|جدول/],['price',/price|cost|fee|pay|schedule|duration|session|كم|بكام|سعر|فلوس|مدة|سيشن/],['start',/start|assessment|placement|begin|register|book|level|ابد|حجز|تسجيل|مستوى/],['studio',/studio|conversation|ai\b|محادث/],['faq',/faq|frequently/],['team',/team|contact|whatsapp|human|coach|واتس|تواصل|مدرب/],['programs',/program|course|workshop|learn|كورس|برنامج|تعلم/]];
const words=text=>String(text).normalize('NFKC').toLowerCase().replace(/[’']/g,'').match(/[\p{L}\p{N}]+/gu)||[];
export function guideReply(message,faqGroups=[]){
 const query=String(message).trim().toLowerCase();
 const exact=faqGroups.flatMap(group=>group.items||[]).find(item=>item.question.toLowerCase()===query);
 if(exact)return {text:exact.answer,links:exact.links||[]};
 for(const [key,pattern]of patterns)if(pattern.test(query))return replies[key];
 const stop=new Set(['i','a','the','to','do','how','can','is','it','my','you','and','in','of','will','what','me','with']);const queryWords=words(query).filter(word=>word.length>2&&!stop.has(word));let best=null,score=0;
 for(const item of faqGroups.flatMap(group=>group.items||[])){const title=new Set(words(item.question));const value=queryWords.filter(word=>title.has(word)).length;if(value>score){score=value;best=item;}}
 if(best&&score>=2)return {text:best.answer,links:best.links||[]};
 if(/^(hi|hello|hey|اهلا|أهلا|مرحبا)[!. ]*$/.test(query))return {text:'Hi! What would you like help with? Choose a topic below or ask about programs, prices, booking or your Learning Hub.',links:[]};
 return {text:'I can help with programs, prices, getting started and the Learning Hub. For your specific question, the team can help you on WhatsApp.',links:[link('Read the FAQs','/faqs/'),...replies.team.links]};
}
