import {buildFaqPage} from './build-faq-page.mjs';
import {buildShareAndEarnPage} from './build-share-and-earn-page.mjs';
import {isBlogComingSoon,blogComingSoonLabel,blogPostDate} from '../blog-availability.js';
import {mergeBlogPosts} from '../bold-blog-posts.js';
import {readFileSync,writeFileSync,mkdirSync,existsSync,rmSync,readdirSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {resolve,dirname} from 'node:path';
import {courses,compareCatalogCourses,courseStudyOptions,programPriceLabels} from '../courses.js';
import {renderSiteFooter} from '../site-footer.js';
import {DOCUMENT_BRAND} from '../document-branding.js';
import {coursePaths} from '../public-seo-routes.js';
import {courseBookingUrl} from '../student-start.js';
import {tongueTwisters} from '../tongue-twister-lines.js';
import {LEARNING_HUB_ROUTES,learningHubPanel} from '../learning-hub-routes.js';
import {idioms} from '../daily-idiom.js';
import {dailyQuotes,quoteDetails,quoteForDate,dailyPractice,motivationCopyUrl} from '../home-gallery.js';
import {publicSiteShell} from './public-site-shell.mjs';
import {renderBeyondHeader,renderBeyondFooter} from '../beyond-shell.js';
import {motivationPreviews} from '../motivation-preview-images.js';
const root=resolve(dirname(fileURLToPath(import.meta.url)),'..'),origin='https://speakboldly.space';
const e=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const ld=value=>JSON.stringify(value).replace(/</g,'\\u003c');
function withSeasonalBrand(html){
 html=html.replace(/<div\b[^>]*class="page-signature"[^>]*>[\s\S]*?<\/div>/g,block=>{const footer=renderSiteFooter('page-signature','div');return block.includes('home-mobile-credentials')?block:footer;});
 html=html.replace(/(<div\b[^>]*data-blog-footer[^>]*>)[\s\S]*?<\/div>/g,(_,open)=>open+'<small>© 2026 Speak Boldly. All rights reserved.</small></div>');
 if(!html.includes('/site-footer.css'))html=html.replace('</head>','<link rel="stylesheet" href="/site-footer.css?v=141"></head>');
 html=html.replace(/src="\/seasonal-brand\.js\?[^"]+"/g,'src="/seasonal-brand.js?v=new-year-27-1"');
 html=html.replace(/<img\b[^>]*\bsrc="(?:\/|\.\.\/)sb-logo-green\.svg[^>]*>/g,tag=>/header-sb-logo|data-sb-seasonal-logo/.test(tag)?tag:tag.replace('<img','<img data-sb-seasonal-logo'));
 if(!html.includes('src="/seasonal-brand.js?v=new-year-27-1"'))html=html.replace('</head>','<script type="module" src="/seasonal-brand.js?v=new-year-27-1"></script></head>');
 return html;
}
const slug=value=>String(value).normalize('NFKD').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
const paragraphs=value=>String(value||'').split(/\n\s*\n/).filter(Boolean).map(p=>'<p>'+e(p)+'</p>').join('');
const generated=[],indexable=[];
const brandFooter=renderSiteFooter('page-signature','div');
// Keep public search pages on the same header and brand styles as the main site.
const mainPage=readFileSync(resolve(root,'index.html'),'utf8');
const programQuote=mainPage.match(/<details class="program-code"[\s\S]*?<\/details>/)[0];
const mainHeader=mainPage.match(/<header>[\s\S]*?<\/header>/)[0]
 .replace(/ data-open-view="[^"]*"/g,'').replace(/ aria-controls="(?!main-navigation)[^"]*"/g,'')
 .replace('href="#home"','href="/"').replaceAll('src="./','src="/');

const org={'@type':'EducationalOrganization','@id':origin+'/#organization',name:'Speak Boldly',url:origin+'/',logo:origin+'/speak-boldly-preview-dark-green.png',email:'Contactus@speakboldly.space',telephone:'+201283786904',description:'Online English coaching for everyday conversation, speaking confidence and professional communication.',founder:{'@type':'Person',name:'Mira Nasser'},sameAs:['https://whatsapp.com/channel/0029VbDnklQKwqSNnCqGpW2b']};
const link=(path,text)=>'<a href="'+e(path)+'">'+e(text)+'</a>';
const resources=()=>'<div class="resource-links" aria-label="Explore free English resources">'+link('/learn/daily-idioms/','Daily idioms')+link('/learn/daily-challenges/','Daily English challenges')+link('/learn/daily-quotes/','Learning motivation')+link('/assessments/','Free assessments')+'</div>';
function page(path,{title,description,heading,body,eyebrow='Speak Boldly',noindex=false,schema=[],image='/speak-boldly-preview-dark-green.png',parent='/'}={}){
 if(path==='/learn/daily-quotes/')title='Motivation';
 const previewViews={'/reviews/':'reviews','/student-portal/':'student-dashboard','/programs/':'programs','/assessments/':'assessments','/vision/':'vision','/how-it-works/':'method','/contact/':'contact','/join-us/':'join-us','/get-a-quote/':'quote','/speak-hub/':'speak-hub','/learn/':'student-dashboard','/learn/daily-idioms/':'student-dashboard','/learn/daily-challenges/':'student-dashboard'};
 if(previewViews[path])image='/images/tab-previews/'+previewViews[path]+(path==='/vision/'?'-v2.jpg':'-v1.jpg');else if(path.startsWith('/programs/'))image='/images/tab-previews/programs-v1.jpg';
 const url=origin+path,fullTitle=path.startsWith('/blog/')?'Bold Blog from Speak Boldly English Language Coaching'+(path==='/blog/'?'':' | '+title):title+' | Speak Boldly';
 const crumbs=[{'@type':'ListItem',position:1,name:'Home',item:origin+'/'}];
 if(parent!=='/')crumbs.push({'@type':'ListItem',position:2,name:parent==='/programs/'?'Programs':parent==='/blog/'?'Bold Blog':'Free English practice',item:origin+parent});
 crumbs.push({'@type':'ListItem',position:crumbs.length+1,name:heading,item:url});
 const graph=[org,{'@type':'WebSite','@id':origin+'/#website',url:origin+'/',name:'Speak Boldly',publisher:{'@id':org['@id']}},{'@type':'WebPage','@id':url+'#webpage',url,name:fullTitle,description,inLanguage:'en',isPartOf:{'@id':origin+'/#website'}},{'@type':'BreadcrumbList',itemListElement:crumbs},...schema];
 let html='<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="theme-color" content="#193c32"><title>'+e(fullTitle)+'</title><meta name="description" content="'+e(description)+'"><meta name="robots" content="'+(noindex?'noindex,follow':'index,follow,max-image-preview:large')+'"><link rel="canonical" href="'+url+'"><meta property="og:type" content="'+(schema.some(s=>s['@type']==='BlogPosting')?'article':'website')+'"><meta property="og:site_name" content="Speak Boldly"><meta property="og:title" content="'+e(fullTitle)+'"><meta property="og:description" content="'+e(description)+'"><meta property="og:url" content="'+url+'"><meta property="og:image" content="'+e(new URL(image,origin).href)+'"><meta property="og:image:alt" content="'+e(image==='/speak-boldly-preview-dark-green.png'?'Speak Boldly — English Language Coaching':heading)+'"><meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="'+e(fullTitle)+'"><meta name="twitter:description" content="'+e(description)+'"><meta name="twitter:image" content="'+e(new URL(image,origin).href)+'"><link rel="icon" type="image/svg+xml" sizes="any" href="/favicon.svg?v=transparent-99"><link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700;900&amp;family=Manrope:wght@400;500;600;700;800&amp;display=swap"><link rel="stylesheet" href="/assets/site-base.min.css?v=seo-1"><link rel="stylesheet" href="/assets/site-theme.min.css?v=classic-footer-1"><link rel="stylesheet" href="/mobile.css?v=shared-brand-1"><link rel="stylesheet" href="/assets/public-pages.css?v=shared-brand-1"><link rel="stylesheet" href="/request-refinements.css?v=green-blog-2"><script type="module" src="/assets/public-navigation.js?v=shared-brand-1"></script><script type="module" src="/seasonal-brand.js?v=new-year-27-1"></script><script type="application/ld+json">'+ld({'@context':'https://schema.org','@graph':graph})+'</script></head><body class="public-page">'+mainHeader+'<main id="content"><p class="breadcrumbs">'+link('/','Home')+' / '+(parent==='/'?'':link(parent,parent==='/programs/'?'Programs':parent==='/blog/'?'Bold Blog':'Free practice')+' / ')+e(heading)+'</p><p class="eyebrow">'+e(eyebrow)+'</p><h1>'+e(heading)+'</h1>'+body+'</main><footer><div class="footer-links">'+link('/#vision','Our vision')+link('/#how','Your journey')+link('/brochures/SB-Policy.pdf','SB Policy')+link('/#students-portal/student','Learning Hub')+link('/#contact','Contact us')+'</div>'+brandFooter+'</footer>'+(path==='/learn/daily-challenges/'?'<script type="module" src="/assets/public-practice.js?v=seo-1"></script>':'')+'</body></html>\n';
 const tabViews={'/assessments/':'placement','/learn/daily-quotes/':'daily-quote','/motivation/':'daily-quote','/learn/daily-idioms/':'students-portal','/learn/daily-challenges/':'students-portal','/learn/':'students-portal','/blog/':'boldly-notes','/reviews/':'reviews','/student-portal/':'students-portal','/vision/':'vision','/how-it-works/':'how','/contact/':'contact','/join-us/':'join-team','/get-a-quote/':'quote','/speak-hub/':'speak-hub'};
 const panel=learningHubPanel(path)||(path==='/learn/daily-idioms/'?'mission':'');
 if(path.startsWith('/programs/')||path.startsWith('/blog/')||tabViews[path]||panel){
  const view=path.startsWith('/blog/')?'boldly-notes':tabViews[path]||(panel?'students-portal':'courses');
  const post=path.startsWith('/blog/')&&path!=='/blog/'?path.split('/')[2]:'';
  const course=!path.startsWith('/programs/')||path==='/programs/'?'':Object.keys(coursePaths).find(id=>coursePaths[id]===path)||'';
  const selected=['/learn/daily-quotes/','/motivation/'].includes(path)?quoteForDate():null;
  html=publicSiteShell(readFileSync(resolve(root,'index.html'),'utf8'),{path,title:fullTitle,description,graph,view,course,post,panel,image:selected?(motivationPreviews[selected.image]?.image||selected.image):image,imageAlt:selected?.alt||heading,fallback:body,motivation:selected?{quote:selected.quote,paragraphs:quoteDetails[dailyQuotes.indexOf(selected)].paragraphs||[quoteDetails[dailyQuotes.indexOf(selected)].reflection,dailyPractice[dailyQuotes.indexOf(selected)]]}:null,noindex});
 }
 const relative=path.slice(1)+'index.html';mkdirSync(dirname(resolve(root,relative)),{recursive:true});writeFileSync(resolve(root,relative),html);generated.push(relative);if(!noindex)indexable.push(path);
}
// Remove only files generated by the previous run, never user uploads or source content.
const manifestPath=resolve(root,'content/public-pages-manifest.json');
if(existsSync(manifestPath)){for(const file of JSON.parse(readFileSync(manifestPath,'utf8')).files||[]){if(/^(programs|learn|assessments|blog|reviews|student-portal|vision|how-it-works|contact|join-us|get-a-quote|speak-hub)\/[a-z0-9/-]*index\.html$/.test(file))rmSync(resolve(root,file),{force:true});}}
const publicCourses=courses.filter(c=>!c.catalogHidden).sort(compareCatalogCourses),active=publicCourses.filter(c=>!c.dimmed&&!c.comingSoon);
const groups=new Map();for(const c of publicCourses){const path=coursePaths[c.id];if(!path)throw Error('Missing public course URL: '+c.id);if(!groups.has(path))groups.set(path,[]);groups.get(path).push(c);}
const durationLabel=c=>c.id==='english-day-out'?c.duration:c.duration+(c.frequency?' · '+c.frequency:'')+(c.sessionDuration?' · '+c.sessionDuration+' per session':'');
function programFee(course){
 const price=programPriceLabels(course);
 if(!price)return '';
 return '<p class="course-pricing"><strong>'+e(price.current)+'</strong>'+
  (price.previous?' instead of <s>'+e(price.previous)+'</s>':'')+'</p>';
}
const card=(path,items)=>{const c=items[0],closed=c.dimmed||c.comingSoon,title=c.id.startsWith('general-')?'General English coaching':(c.displayTitle||c.title);return '<article class="card'+(closed?' upcoming':'')+'"><p class="eyebrow">'+e(c.category)+'</p><h3>'+link(path,title)+'</h3><p>'+e(c.summary||c.description)+'</p><p class="status">'+e(items.map(durationLabel).join(' or '))+'</p>'+programFee(c)+'</article>';};
for(const [path,title,description] of [
 ['/reviews/','Reviews','Honest experiences from Speak Boldly learners. Read their feedback on private English coaching, or share your own brief, honest review.'],
 ['/student-portal/','Student Dashboard','Your Speak Boldly learning space: find daily practice, materials, assessments and session tools. Personal files stay behind their normal access checks.'],
 ['/vision/','Our Vision','Meet the ideas behind Speak Boldly: practical English learning, confidence, and a voice that feels like your own.'],
 ['/how-it-works/','The SB Method','Discover how Speak Boldly combines personal coaching, practical English, feedback and independent practice.'],
 ['/contact/','Contact Speak Boldly','Get in touch with Speak Boldly through WhatsApp or email, and find our WhatsApp channel.'],
 ['/join-us/','Join Us','Explore opportunities to join the Speak Boldly English coaching community.'],
 ['/speak-hub/','Speak Hub','Speak Hub is prepared biweekly: virtual meetings, book clubs and one-to-one English outings for real-life English practice.'],
 ['/get-a-quote/','Get quote','Ask Speak Boldly about English coaching for your team or group and discuss a program tailored to your needs.']
])page(path,{title,heading:title,description,body:'<p class="lead">'+e(description)+'</p>'});
page('/programs/',{title:'Online English Courses & Professional Communication',heading:'Find your next step in English',description:'Explore one-to-one online English courses, interview preparation and business writing workshops. Compare schedules and choose coaching for your goals.',eyebrow:'Programs',body:'<p class="lead">From everyday conversations to English at work. Build speaking confidence, communication skills and habits for independent practice with coaching tailored to your level.</p><p>Online sessions last 60 minutes. Group sessions last 60 minutes. English Day Out is a one-day outing. General English has a 12-level curriculum. Each level includes 12 chapter sessions and one exam, with a choice of one or two sessions a week.</p><div class="grid">'+[...groups].sort(([,a],[,b])=>Number(Boolean(a[0].dimmed||a[0].comingSoon))-Number(Boolean(b[0].dimmed||b[0].comingSoon))).map(([p,cs])=>card(p,cs)).join('')+'</div>'+programQuote+'<div class="actions"><a class="button" href="/#courses">Open the interactive course catalog</a><a class="button secondary" href="/#contact">Talk about your goals</a></div><h2>Included in your coaching</h2><p>Coaching includes examinations, progress reports, notes and access to the materials for your level. Progress is a shared responsibility: regular practice between sessions helps you use what you learn.</p><p>Part of our course funds supports people who cannot afford English coaching in Egypt, with the hope of reaching more places.</p><h2>Not sure where to start?</h2><p>'+link('/assessments/','Take both free online tests')+' before your 60-minute spoken and written placement appointment. You can reserve a time now and complete the tests before you meet your instructor.</p>'+resources(),schema:[{'@type':'ItemList',name:'Available Speak Boldly English programs',itemListElement:[...groups].filter(([,cs])=>!cs[0].dimmed&&!cs[0].comingSoon).map(([path,cs],i)=>({'@type':'ListItem',position:i+1,name:cs[0].id.startsWith('general-')?'General English coaching':cs[0].title,url:origin+path}))}]});
const courseTitles={'general-8':'General English Speaking & Conversation Course','english-momentum':'English Momentum: Intensive English Coaching',interview:'English Interview Preparation Workshop',writing:'E-mail and Professional Business Writing'};
for(const [path,items] of groups){
 const c=items[0],closed=Boolean(c.dimmed||c.comingSoon),title=courseTitles[c.id]||c.displayTitle||c.title;
 const description=(c.id==='general-8'?'A 12-level General English curriculum. Each level includes 12 chapter sessions and one exam. Private sessions last 60 minutes. Study three times a week for about 5 weeks, or twice a week for about 7 weeks.':c.id==='english-momentum'?'Build a steady English practice routine with 16 one-to-one online sessions across four weeks. Work on communication skills with personalised feedback.':c.id==='interview'?'Prepare for English job interviews with focused speaking practice, useful language and feedback on clear, confident answers in a two-session workshop.':c.id==='writing'?'Practise clear professional English in a five-session business email and writing workshop. Work on tone, structure and messages for real workplace situations.':c.summary||c.description);
 const sessionBlock=closed||!c.sessionDuration?'':'<h2>Sessions</h2>'+items.flatMap(courseStudyOptions).map(option=>'<p><strong>'+e(option.label)+'</strong> · '+e(option.durationLabel)+'</p>').join('')+'<p>'+e(c.sessionDuration)+' per session.</p>';
 const courseSchema={'@type':'Course','@id':origin+path+'#course',name:title,description:c.description,url:origin+path,provider:{'@id':org['@id']},inLanguage:'en',educationalLevel:c.level,teaches:c.topics};
 page(path,{title,heading:title,description,eyebrow:c.category,parent:'/programs/',noindex:closed,schema:closed?[]:[courseSchema],body:'<p class="lead">'+e(c.summary||c.description)+'</p><p class="course-facts"><span>'+e(c.level)+'</span><span>'+e(items.map(i=>i.duration).join(' or '))+'</span><span>'+e(c.id==='english-day-out'?'One-day outing':c.id==='in-person-sessions'?'Face-to-face coaching':c.id==='group-sessions'?'Group coaching':'Online coaching')+'</span></p>'+programFee(c)+'<div class="reading"><h2>Course description</h2>'+paragraphs(c.viewDescription||c.description)+paragraphs(c.detailDescription)+'<h2>What you’ll work on</h2><ul>'+c.topics.map(t=>'<li>'+e(t)+'</li>').join('')+'</ul>'+(c.outcomes?'<h2>What you’ll take away</h2>'+paragraphs(c.outcomes):'') +sessionBlock+(!closed&&c.quoteOnly?'<div class="actions"><a class="button" href="/get-a-quote/">Request a quote</a></div>':!closed?'<h2>Before you begin</h2><p>Tell us about your goals and needs. A dedicated 60-minute Zoom placement, with spoken and written tasks, helps us understand your level and personalise your coaching. Complete both free online tests before your placement appointment. You may reserve a time first; bring both results when you meet your instructor. They guide our discussion, rather than certify your English level.</p><div class="actions"><a class="button" href="/#contact">Discuss this course</a><a class="button secondary" href="'+e(courseBookingUrl({course:c.id}))+'">Book</a></div>':'')+'<p>'+link('/brochures/SB-Policy.pdf','Read SB Policy')+' for registration, payment and cancellation terms.</p></div><h2>Explore your next step</h2><p>'+link('/programs/','Compare all programs')+' or '+link('/assessments/','try the free assessments')+'.</p>'+resources()});
}
page('/learn/',{title:'Free English Speaking Practice & Learning Resources',heading:'A little English practice, every day',eyebrow:'Free learning resources',description:'Explore free English idioms, speaking challenges and learning motivation. Build a practical routine for everyday and professional communication.',body:'<p class="lead">Make English part of your day with short, practical activities. Explore an expression, read aloud and try explaining an idea in your own words.</p><div class="grid"><article class="card"><h2>'+link('/learn/daily-idioms/','Daily idioms')+'</h2><p>Common English expressions, clear meanings and examples you can use in conversations.</p></article><article class="card"><h2>'+link('/learn/daily-challenges/','Daily English challenges')+'</h2><p>Reading, listening and speaking practice for A1–A2, B1–B2 and C1–C2 learners.</p></article><article class="card"><h2>'+link('/learn/daily-quotes/','Learning motivation')+'</h2><p>Short reminders about confidence, consistency and enjoying the learning process.</p></article><article class="card"><h2>'+link('/assessments/','Free assessments')+'</h2><p>Reflect on your English level and learning preferences before discussing a personalised plan.</p></article></div><h2>Put practice into conversation</h2><p>Use these resources independently or bring a question to your instructor. For guided speaking and professional English training, '+link('/programs/','explore our English programs')+'.</p>'});
page('/learn/daily-idioms/',{title:'English Idioms with Meanings & Everyday Examples',heading:'English idioms for everyday conversations',parent:'/learn/',eyebrow:'Daily idioms',description:'Learn common English idioms with simple meanings and practical example sentences. Practise expressions for everyday conversations and English at work.',body:'<p class="lead">Learn an expression, notice how it works in context, then make it your own. Our Daily Challenge in the Learning Hub includes an idiom selected by Cairo date.</p><p>Choose one expression below. Say the example aloud, create a different sentence and look for a natural chance to use it. An idiom is useful when it fits the situation; you do not need to use one in every conversation.</p><div class="actions"><a class="button" href="/#students-portal/student">Open the Learning Hub</a></div><h2>Common idioms: meanings and examples</h2><div class="grid">'+idioms.map(i=>'<article class="card idiom" id="'+slug(i.expression)+'"><h3>'+e(i.expression)+'</h3><p>'+e(i.meaning)+'</p><blockquote>'+e(i.example)+'</blockquote></article>').join('')+'</div><h2>Practise expressions in context</h2><p>'+link('/learn/daily-challenges/','Try a daily English challenge')+' or '+link('/programs/general-english/','explore General English conversation coaching')+'.</p>'+resources()});
const levels=[['foundation','A1–A2','Simple sentences and familiar situations'],['developing','B1–B2','More detail, connected ideas and everyday opinions'],['stretching','C1–C2','Nuance, professional communication and more complex ideas']];
const sampleHtml=levels.map(([key,label,help],index)=>{const m=JSON.parse(readFileSync(resolve(root,'daily-missions/'+key+'/01.json'),'utf8')).missions[0];return '<details class="level-sample"'+(index===0?' open':'')+'><summary>'+label+' · '+e(help)+'</summary><section class="reading"><h2>'+e(m.title)+'</h2>'+m.paragraphs.map(p=>'<p data-reading>'+e(p)+'</p>').join('')+'<h3>1. Hear it</h3><p>Listen to the passage, then answer: '+e(m.question)+'</p><button class="button secondary" type="button" data-listen>Listen to this reading</button><p data-audio-status role="status" aria-live="polite"></p><details class="answer"><summary>Check your understanding</summary><p>'+e(m.answer)+'</p></details><h3>2. Say it</h3><p>'+e(m.say)+'</p><h3>3. Learn it</h3>'+m.useItems.slice(0,2).map(i=>'<p><strong>'+e(i.expression)+'</strong> — '+e(i.meaning)+'<br>Example: '+e(i.example)+'</p>').join('')+'<h3>4. Fix it</h3><p>Correct these two sentences before revealing the answers.</p>'+m.fixItems.slice(0,2).map(i=>'<details class="answer"><summary>'+e(i.mistake)+'</summary><p>'+e(i.answer)+'</p><p>'+e(i.explanation)+'</p></details>').join('')+'<h3>5. Build it</h3>'+m.build.rules.map(r=>'<p><strong>'+e(r.structure)+'</strong><br>'+e(r.example)+'</p>').join('')+'</section></details>';}).join('');
page('/learn/daily-challenges/',{title:'Free Daily English Speaking & Listening Challenges',heading:'Daily English challenges for your level',parent:'/learn/',eyebrow:'Hear it. Say it. Keep going.',description:'Try free English speaking and listening activities for A1–A2, B1–B2 and C1–C2. Read, learn expressions, correct sentences and practise grammar.',body:'<p class="lead">Short, regular practice can help you feel more comfortable using English. Daily Challenge in the Learning Hub offers a full year of original material for three level groups.</p><p>Each mission combines a reading with listening, speaking, expressions, sentence correction and a brief grammar structure. The level labels guide your choice; they are not a formal assessment.</p><div class="actions"><a class="button" href="/#students-portal/student">Open today’s challenge in the Learning Hub</a></div><h2>Try a sample mission</h2><p>These are fixed examples of the format. Today’s selection changes in the Learning Hub; this page does not erase or store your answers.</p>'+sampleHtml+'<h2>Build a routine you can keep</h2><p>Start with one short reading. Listen, say a useful phrase aloud, then explain the idea without reading. Try again tomorrow rather than trying to memorise everything at once.</p><p>'+link('/programs/general-english/','General English coaching')+' adds personalised guidance to your independent practice.</p>'+resources()});
// Each dashboard card has a real entry URL for direct visits and sharing.
for(const [id,route]of Object.entries(LEARNING_HUB_ROUTES)){
 if(id==='mission')continue; // The existing daily challenge URL already has its public fallback.
 if(id==='tongue-twisters'){
  const samples=tongueTwisters.filter(entry=>entry.level==='Warm-up').filter((_,index)=>index%3===0).slice(0,3);
  const body='<p>'+e(route.description)+'</p><h2>Try three warm-ups</h2>'+samples.map(entry=>'<p>'+e(entry.line)+'</p><audio controls preload="none" aria-label="'+e(entry.line)+'" src="/audio/tongue-twisters/'+e(entry.id)+'.mp3"></audio>').join('');
  page(route.path,{title:route.title,heading:route.title,parent:'/learn/',eyebrow:'Learning Hub',description:route.description,body});
  continue;
 }
 page(route.path,{title:route.title,heading:route.title,parent:'/learn/',eyebrow:'Learning Hub',description:route.description,noindex:Boolean(route.noindex),body:'<p class="lead">'+e(route.description)+'</p><p>Open this page with JavaScript enabled to use '+e(route.title)+'. Your usual student access requirements still apply.</p>'});
}
// Keep motivation scheduling and the owner's frozen daily selection untouched.
const quotes=[dailyQuotes[0],dailyQuotes[2],dailyQuotes[6],dailyQuotes[11]].filter(Boolean);
page('/learn/daily-quotes/',{title:'English Learning Motivation & Speaking Confidence',heading:'Encouragement for your English learning journey',parent:'/learn/',eyebrow:'Motivation',description:'Find English learning motivation and practical ways to build speaking confidence. Reflect on consistency, small steps and enjoying the learning process.',body:'<p class="lead">You do not need perfect English to start communicating. Use these reminders to take one practical step, then give yourself time to improve.</p><p>A fresh dose of encouragement each week. Return when you need a little momentum.</p><div class="grid">'+quotes.map((q,i)=>'<article class="card"><h2 class="quote">'+e(q.quote)+'</h2><p>'+e(['Choose a realistic time for English. Read a short passage or practise one useful question today.','Notice what is easier than it was last month. Keep a small example of progress rather than judging every sentence.','Give yourself room to pause and try again. Clear communication grows through repeated use.','Listen to a short passage, replay a useful phrase and say it aloud in your own context.'][i])+'</p></article>').join('')+'</div><div class="actions"><a class="button" href="/#daily-quote">See the current motivational message</a></div><details><summary>Explore more learning reflections</summary><ul>'+dailyQuotes.map(q=>'<li>'+link('/motivation/'+q.image.split('/').pop().replace(/\.(?:png|webp)$/,'.html'),q.quote)+'</li>').join('')+'</ul></details><h2>Turn encouragement into practice</h2><p>Pick one '+link('/learn/daily-challenges/','English challenge')+' or explore '+link('/programs/','coaching for your communication goals')+'. Small actions give motivation somewhere to go.</p>'+resources()});
page('/motivation/',{title:'Motivation & Reflection',heading:'Motivation',eyebrow:'Motivation',parent:'/learn/',noindex:true,description:'Thoughtful encouragement, fresh perspectives and a little momentum for your learning journey.',body:''});
page('/assessments/',{title:'Free English Level & Learner Preference Assessments',heading:'Find a starting point for your English',eyebrow:'Free assessments',description:'Take a free English grammar and vocabulary level test or reflect on your learning preferences. Get practical guidance before a separate spoken and written placement.',body:'<h2>Online placement test</h2><p class="lead">Complete both free tests below before booking your 60-minute online placement test. Bring both results to your appointment. Your instructor will review them with you, discuss your goals, and recommend a starting level and program.</p><p><a class="button" href="/student-portal/?booking=placement#students-portal/calendar">Book your 60-minute placement test</a></p><div class="grid"><article class="card"><p class="status">Free</p><h2>English placement test</h2><p>Answer 50 grammar and vocabulary questions in 20 minutes. Your result includes an estimated CEFR range and practical areas to work on.</p><p>This does not assess all your speaking or listening skills.</p><a class="button" href="/#placement">Open the placement test</a></article><article class="card"><p class="status">Free</p><h2>Learner-type reflection</h2><p>Explore learning preferences and get ideas for practising independently and during your course. Preferences can change across situations; this is not a diagnosis or a scientific classification of your abilities.</p><a class="button" href="/#placement">Open the learner-type test</a></article></div><p>'+link('/programs/','Explore English programs')+' or '+link('/#contact','talk to us about your goals')+'.</p>'+resources()});
const blogSource=JSON.parse(readFileSync(resolve(root,'content/bold-blog-public.json'),'utf8'));
const app=readFileSync(resolve(root,'index.html'),'utf8');const blogOpen=!/<section[^>]*id="boldly-notes"[^>]*data-stay-tuned="true"/.test(app);
const today=new Intl.DateTimeFormat('en-CA',{timeZone:'Africa/Cairo',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
const posts=blogOpen?mergeBlogPosts(blogSource.posts||[]).filter(p=>p.published===true&&/^\d{4}-\d{2}-\d{2}$/.test(p.date)&&p.date<=today):[];
const ids=new Set();
for(const p of posts){if(!/^[a-zA-Z0-9_-]{1,100}$/.test(p.id)||ids.has(p.id.toLowerCase())||typeof p.title!=='string'||!Array.isArray(p.pages)||(!p.pages.length&&!isBlogComingSoon(p))||p.pages.length>5||p.pages.some(s=>typeof s!=='string'))throw Error('Invalid public blog article');ids.add(p.id.toLowerCase());}
const postPath=p=>'/blog/'+p.id.toLowerCase()+'/';
page('/blog/',{image:'/images/bold-blog-lion-share.png',title:'Bold Blog: Teaching, Learning & Life Experiences',heading:'Small reads. Fresh perspectives.',eyebrow:'We learn from each other’s experiences',noindex:!posts.length,description:'Bold Blog shares perspectives on teaching, learning and everyday experiences. Reading practice for learners, classroom ideas for teachers and useful reflections.',body:'<p class="lead">Reading practice if you’re a student, fresh material if you teach, and a useful perspective even if English is not your focus.</p>'+(posts.length?'<div class="grid">'+posts.map(p=>'<article class="card'+(isBlogComingSoon(p)?' blog-post-coming-soon':'')+'"><p class="eyebrow">'+e(p.topic)+'</p><h2>'+(isBlogComingSoon(p)?e(p.title):link(postPath(p),p.title))+'</h2><p>'+e(isBlogComingSoon(p)?blogComingSoonLabel(p):blogPostDate(p))+'</p></article>').join('')+'</div>':'<p class="status">Stay Tuned — articles are being prepared.</p><p>While you wait, explore our free English resources.</p>')+resources()});
for(const p of posts){if(isBlogComingSoon(p)){page(postPath(p),{title:p.title,heading:p.title,description:blogComingSoonLabel(p)+'. A fresh perspective is being prepared for Bold Blog.',noindex:true,parent:'/blog/',body:'<p class="status">'+e(blogComingSoonLabel(p))+'</p><p>This article is being prepared. Explore the other perspectives already available in Bold Blog.</p>'+link('/blog/','Explore Bold Blog')});continue;}const path=postPath(p),description=p.title+' Read the article, explore its vocabulary and expressions, and share your thoughts in Bold Blog from Speak Boldly English Language Coaching.';const images=(p.images||[]).filter(i=>{try{const u=new URL(i.url,origin);return u.protocol==='https:'&&[new URL(origin).hostname,'drive.google.com','lh3.googleusercontent.com'].includes(u.hostname);}catch{return false;}});page(path,{title:p.title,heading:p.title,eyebrow:p.topic||'Bold Blog',description,parent:'/blog/',image:'/images/bold-blog-lion-share.png',body:'<p class="muted">By '+e(DOCUMENT_BRAND.founder)+' · <time datetime="'+e(blogPostDate(p))+'">'+e(blogPostDate(p))+'</time></p><article class="reading">'+p.pages.map((text,i)=>paragraphs(text)+(images[i]?'<img class="article-image" src="'+e(images[i].url)+'" alt="Illustration for '+e(p.title)+'" loading="lazy" decoding="async">':'')).join('')+'</article>'+resources(),schema:[{'@type':'BlogPosting',headline:p.title,description,datePublished:blogPostDate(p),author:{'@type':'Person',name:'Mira Nasser'},publisher:{'@id':org['@id']},mainEntityOfPage:origin+path,...(images.length?{image:images.map(i=>i.url)}:{})}]});}
// Existing share cards keep their original design. Index only each current canonical version.
const motivationPaths=[];
const publishedNames=new Set(dailyQuotes.map(q=>q.image.split('/').pop().replace(/\.(?:png|webp)$/,'.html')));
for(const [index,q] of dailyQuotes.entries()){
 const name=q.image.split('/').pop().replace(/\.(?:png|webp)$/,'.html'),file=resolve(root,'motivation',name);
 if(!existsSync(file)){
  const details=quoteDetails[index],preview=motivationPreviews[q.image],path='/motivation/'+name,description=details?.reflection||q.quote;
  let initial=publicSiteShell(readFileSync(resolve(root,'index.html'),'utf8'),{path,title:'Motivation | Speak Boldly',description,graph:[org],view:'daily-quote',image:preview?.image||q.image,imageAlt:q.alt,motivation:{quote:q.quote,paragraphs:details.paragraphs||[details.reflection,dailyPractice[index]]}});
  const pin='const u=new URL(location.href);u.searchParams.set("motivation-entry",'+JSON.stringify(name.replace(/\.html$/,''))+');history.replaceState(null,"",u);';initial=initial.replace('<head>','<head><script>'+pin+'</script>');mkdirSync(dirname(file),{recursive:true});writeFileSync(file,initial);
 }
 let html=readFileSync(file,'utf8');const url=origin+'/motivation/'+name;
 // Retained motivation URLs also need the current homepage and navigation shell.
 const currentShell=readFileSync(resolve(root,'index.html'),'utf8');
 html=html.replace(/beyond-shared\.css\?[^"]+/g,'beyond-shared.css?v=back-links-1');
 const currentHome=currentShell.match(/<div id="home"[\s\S]*?(?=<section id="speak-hub")/)?.[0];
 if(currentHome)html=html.replace(/<div id="home"[\s\S]*?(?=<section id="speak-hub")/,()=>currentHome.replace('<div id="home" data-view>','<div id="home" data-view hidden>'));
 const header=currentShell.match(/<header>[\s\S]*?<\/header>/)?.[0];if(header)html=html.replace(/<header>[\s\S]*?<\/header>/,()=>header);
 const importmap=currentShell.match(/<script type="importmap">[\s\S]*?<\/script>/)?.[0];if(importmap)html=html.replace(/<script type="importmap">[\s\S]*?<\/script>/,()=>importmap);
 const refinements=currentShell.match(/href="\.\/interface-refinements\.css\?[^\"]+"/)?.[0];if(refinements)html=html.replace(/href="\.\/interface-refinements\.css\?[^\"]+"/,refinements);
 const appEntry=currentShell.match(/src="\.\/app\.js\?[^\"]+"/)?.[0];if(appEntry)html=html.replace(/src="\.\/app\.js\?[^\"]+"/,appEntry);
 for(const name of ['interface-refinements.js','journey-preview.css','rewards.js']){const attr=name.endsWith('.js')?'src':'href',pattern=new RegExp(attr+'="\\./'+name.replaceAll('.','\\.')+'\\?[^\\"]+"'),current=currentShell.match(pattern)?.[0];if(current)html=html.replace(pattern,current);}

 html=html.replace(/<link\b[^>]*rel="icon"[^>]*>/g,'<link rel="icon" type="image/svg+xml" sizes="any" href="/favicon.svg?v=transparent-99">');
 const preview=motivationPreviews[q.image],previewUrl=new URL(preview?.image||q.image,origin).href;
 html=html.replace(/<meta property="og:image"[^>]*>/,'<meta property="og:image" content="'+previewUrl+'">');
 html=html.replace(/<meta property="og:image:secure_url"[^>]*>/,'<meta property="og:image:secure_url" content="'+previewUrl+'">');
 html=html.replace(/<meta property="og:image:type"[^>]*>/,'<meta property="og:image:type" content="'+(preview?'image/jpeg':'image/png')+'">');
 if(preview){html=html.replace(/<meta property="og:image:width"[^>]*>/,'<meta property="og:image:width" content="'+preview.width+'">').replace(/<meta property="og:image:height"[^>]*>/,'<meta property="og:image:height" content="'+preview.height+'">');}
 html=html.replace(/<meta name="twitter:image"[^>]*>/,'<meta name="twitter:image" content="'+previewUrl+'">');
 const title=q.quote.length>75?q.quote.slice(0,72).trim()+'…':q.quote;
 const details=quoteDetails[index],reflection=details?.reflection||details?.paragraphs?.[0]||q.quote;
 // Keep this week's retained article and share URL on the revised reflection too.
 if(['daily-motivation-5.html','daily-motivation-keep-going-clean.html'].includes(name)){
  const copy=details.paragraphs||[details.reflection,dailyPractice[index]];
  html=html.replace(/<article><h1>[\s\S]*?<\/article>/,()=>'<article><h1>'+e(q.quote)+'</h1>'+copy.filter(Boolean).map(text=>'<p>'+e(text)+'</p>').join('')+'</article>');
  const summary=reflection.replace(/\s+/g,' ').slice(0,157).trim()+'…';
  html=html.replace(/<meta property="og:description"[^>]*>/,'<meta property="og:description" content="'+e(summary)+'">').replace(/<meta name="twitter:description"[^>]*>/,'<meta name="twitter:description" content="'+e(summary)+'">');
 }
 const description=reflection.replace(/\s+/g,' ').slice(0,157).trim()+'…';
 html=html.replace(/<title>[\s\S]*?<\/title>/,'<title>Motivation — '+e(title)+' | Speak Boldly</title>');
 html=html.replace(/<meta name="description"[^>]*>/,'<meta name="description" content="'+e(description)+'">');
 html=html.replace(/<meta property="og:title"[^>]*>/,'<meta property="og:title" content="Motivation — '+e(q.quote)+'">').replace(/<meta name="twitter:title"[^>]*>/,'<meta name="twitter:title" content="Motivation — '+e(q.quote)+'">');
 html=html.replace(/<p class="eyebrow">[^<]*<\/p>/,'<p class="eyebrow">Motivation</p>');

 html=html.replace(/<meta name="robots"[^>]*>/,'<meta name="robots" content="index,follow,max-image-preview:large">');
 const metadata='<script type="application/ld+json">'+ld({'@context':'https://schema.org','@type':'WebPage',name:title,description,url,isPartOf:{'@id':origin+'/#website'},publisher:{'@id':org['@id']}})+'</script>';html=html.includes('application/ld+json')?html.replace(/<script type="application\/ld\+json">[\s\S]*?<\/script>/,()=>metadata):html.replace('</head>',metadata+'</head>');
 // The shared page is the content itself; do not send readers through another motivation landing page.
 html=html.replace(/<a class="return"[^>]*>[\s\S]*?<\/a>/g,'').replace(/<p><a href="\/learn\/daily-quotes\/">More English learning motivation<\/a><\/p>/g,'');
 html=withSeasonalBrand(html);writeFileSync(file,html);motivationPaths.push('/motivation/'+name);
 // Fresh picture-specific share URLs avoid cached homepage-logo previews.
 const shareUrl=motivationCopyUrl(q),shareName=new URL(shareUrl).pathname.split('/').pop();
 let shareHtml=html.replace(/<meta property="og:url"[^>]*>/,'<meta property="og:url" content="'+shareUrl+'">');
 shareHtml=shareHtml.replace(/<meta name="twitter:card"[^>]*>/,'<meta name="twitter:card" content="summary_large_image">');
 shareHtml=shareHtml.replace('<img class="picture"','<img fetchpriority="high" class="picture"');
 shareHtml=shareHtml.replaceAll('href="../"','href="/"').replaceAll('src="../sb-logo-green.svg"','src="/sb-logo-green.svg"').replaceAll('href="../#daily-quote"','href="/learn/daily-quotes/"');
 // Social crawlers read the picture metadata; people open the real website view automatically.
 const websiteTarget='/?motivation-entry='+encodeURIComponent(name.replace(/\.html$/,''))+'#daily-quote';
 shareHtml=shareHtml.replace('</head>','<script>location.replace('+JSON.stringify(websiteTarget)+');</script></head>');
 mkdirSync(resolve(root,'motivation/share'),{recursive:true});writeFileSync(resolve(root,'motivation/share',name),shareHtml);
 if(shareName!==name)writeFileSync(resolve(root,'motivation/share',shareName),shareHtml);

}
for(const name of readdirSync(resolve(root,'motivation')).filter(n=>n.endsWith('.html'))){
 const file=resolve(root,'motivation',name);if(publishedNames.has(name))continue;
 const html=withSeasonalBrand(readFileSync(file,'utf8').replace(/<meta name="robots"[^>]*>/,'<meta name="robots" content="noindex,follow">'));
 writeFileSync(file,html);
}
const faqPage=buildFaqPage(root);generated.push(faqPage.file);indexable.push(faqPage.path);
const sharePage=buildShareAndEarnPage(root);generated.push(sharePage.file);
const urls=['/',...indexable,...motivationPaths,'/brochures/Speak-Boldly-Method.pdf','/brochures/SB-Policy.pdf'];
writeFileSync(resolve(root,'sitemap.xml'),'<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'+urls.map(p=>'  <url><loc>'+e(origin+p)+'</loc></url>').join('\n')+'\n</urlset>\n');
writeFileSync(manifestPath,JSON.stringify({files:generated,indexable:urls},null,2)+'\n');
// Every independent Beyond page uses the same header, wordmark and footer.
for(const [file,section]of [
 ['literatespace/index.html',''],
 ['literatespace/interpret-boldly/index.html','Interpretation Services'],
 ['literatespace/sign-language/index.html','Sign Language'],
 ['literatespace/monthly-edit/index.html','The Monthly Edit'],
 ['literatespace/monthly-edit/archive/2026-11/index.html','The Monthly Edit · Archive'],
 ['beyond-words/index.html','Bold Reads']
]){
 const path=resolve(root,file);let html=readFileSync(path,'utf8');
 html=html.replace(/<header\b[\s\S]*?<\/header>/,renderBeyondHeader(section,file.includes('/archive/')?'/literatespace/monthly-edit/':'/literatespace/')).replace(/<footer\b[\s\S]*?<\/footer>/,renderBeyondFooter());
 html=html.replace(/<body([^>]*)>/,(_,attrs)=>'<body'+attrs.replace(/ data-beyond-space(?:="[^"]*")?/g,'')+' data-beyond-space>');
 html=html.replace(/beyond-shared\.css\?[^\"]+/g,'beyond-shared.css?v=back-links-1');
 if(!html.includes('/back-control.css'))html=html.replace('<body','<link rel="stylesheet" href="/back-control.css?v=left-gutter-1"><body');
 html=html.replace(/back-control\.css\?v=[a-z0-9-]+/g,'back-control.css?v=left-gutter-1');
 if(!html.includes('beyond-season.js?'))html=html.replace('</body>','<script type="module" src="/literatespace/beyond-season.js?v=new-year-27-1"></script></body>');
 if(!html.includes('/literatespace/beyond-shared.css?')){const link='<link rel="stylesheet" href="/literatespace/beyond-shared.css?v=back-links-1">';html=html.includes('</head>')?html.replace('</head>',link+'</head>'):html.replace('<body',link+'<body');}
 writeFileSync(path,html);
}
// Retained Motivation and Beyond pages also use the current site typography.
const siteTypeLink='<link rel="stylesheet" href="/site-type.css?v=back-links-1">';
const standaloneTypePages=['literatespace/index.html','literatespace/interpret-boldly/index.html',
 'literatespace/sign-language/index.html','literatespace/monthly-edit/index.html',
 'literatespace/monthly-edit/archive/2026-11/index.html','beyond-words/index.html'];
for(const directory of ['motivation','motivation/share']){
 for(const name of readdirSync(resolve(root,directory)).filter(name=>name.endsWith('.html')))standaloneTypePages.push(directory+'/'+name);
}
for(const file of standaloneTypePages){
 const path=resolve(root,file),html=readFileSync(path,'utf8');
 const clean=html.replace(/<link rel="stylesheet" href="\/site-type\.css[^"]*">/g,'');
 const next=clean.includes('</head>')?clean.replace('</head>',siteTypeLink+'</head>'):clean.replace('<body',siteTypeLink+'<body');
 if(next!==html)writeFileSync(path,next);
}
console.log('Built '+generated.length+' public pages; '+urls.length+' sitemap URLs. Blog articles: '+posts.length+'.');
