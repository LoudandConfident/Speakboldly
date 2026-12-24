import {cycleIndex} from './portal-content-cycle.js';
export function filmWeek(now=new Date()){
 const parts=new Intl.DateTimeFormat('en-CA',{timeZone:'Africa/Cairo',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(now),get=t=>parts.find(p=>p.type===t).value;
 return Math.floor((Date.parse(`${get('year')}-${get('month')}-${get('day')}T00:00:00Z`)-Date.parse('2026-12-13T00:00:00Z'))/604800000);
}
export const CULTURE_FILMS=[
 {title:'Finding Nemo',year:'2003',genre:'Animation · family adventure · A2–B1',language:'American English · asking for help, directions and reassurance.',brief:'A cautious clownfish travels across the ocean to find his son. Listen for friendly requests and short everyday exchanges.',art:2,suitability:{verified:true,source:'https://kids-in-mind.com/f/findingnemo.htm',note:'G · some scenes of peril and separation.'}},
 {title:'Christopher Robin',year:'2018',genre:'Live-action family comedy · B1–B2',language:'British and American English · workplace conversation, polite requests and warm humour.',brief:'A busy adult rediscovers his childhood friends and finds room for imagination. Notice how formal workplace language differs from friendly conversation.',art:0,suitability:{verified:true,source:'https://childrenandmedia.org.au/movie-reviews/movies/christopher-robin',note:'G · brief war imagery and mild peril.'}},
 {title:'Finding Dory',year:'2016',genre:'Animation · A2–B1',language:'American English · remembering, explaining and asking for help.',brief:'Dory follows a sudden memory on a journey to find her family. Listen for short questions, reassurance and everyday expressions.',art:2,suitability:{verified:true,source:'https://kids-in-mind.com/f/findingdory.htm',note:'PG · peril and themes of separation.'}},
 {title:'The Muppet Christmas Carol',year:'1992',genre:'Live-action musical comedy · B1–B2',language:'British and American English · storytelling, expressive dialogue and songs.',brief:'The Muppets retell Charles Dickens’s story of Scrooge. Notice how tone of voice expresses kindness, surprise and regret.',art:3,suitability:{verified:true,source:'https://kids-in-mind.com/m/muppet_christmas_carol_1992__010.htm',note:'G · ghost scenes may frighten younger viewers.'}},
 {title:'The Peanuts Movie',year:'2015',genre:'Animation · A2–B1',language:'American English · introducing yourself and talking about friendship.',brief:'Charlie Brown tries to make a good impression on a new classmate. Listen for encouragement and polite attempts to start a conversation.',art:2,suitability:{verified:true,source:'https://www.commonsensemedia.org/movie-reviews/the-peanuts-movie',note:'G · mild comic mishaps.'}},
 {title:'Paddington 2',year:'2017',genre:'Live-action family comedy · A2–B1',language:'British English · polite requests, explanations and friendly exchanges.',brief:'Paddington takes on odd jobs to buy a book for Aunt Lucy. Notice how a polite request can sound clear without sounding abrupt.',art:0,suitability:{verified:true,source:'https://childrenandmedia.org.au/movie-reviews/movies/paddington-2',note:'PG · mild peril and comic misbehaviour.'}},
 {title:'Kiki’s Delivery Service',year:'1989',genre:'Animation · A2–B1',language:'English dub · talking about work, asking for help and making plans.',brief:'Kiki starts a delivery service in a new town. In the English dub, listen for practical requests and offers of help.',art:2,suitability:{verified:true,source:'https://www.commonsensemedia.org/movie-reviews/kikis-delivery-service',note:'G · brief moments of peril.'}},
 {title:'Akeelah and the Bee',year:'2006',genre:'Family drama · B1–B2',language:'American English · spelling, encouragement and discussing challenges.',brief:'Akeelah enters a spelling bee and learns to accept help from people around her. Listen for supportive feedback and expressions of determination.',art:0,suitability:{verified:true,source:'https://www.commonsensemedia.org/movie-reviews/akeelah-and-the-bee',note:'PG · bullying and some mild language.'}}
];
export const MODERN_ADAPTATION={title:'The Secret Garden',year:'2020',genre:'Book adaptation · B1–B2',language:'British English · descriptions, encouragement and friendship.',brief:'A modern adaptation of Frances Hodgson Burnett’s classic novel. Compare how film dialogue and visual details build a world with the way a novel describes it.',suitability:{verified:true,source:'https://childrenandmedia.org.au/movie-reviews/movies/the-secret-garden-2020',note:'PG · grief and some frightening scenes.'}};
const ALTERNATE_ADAPTATION={
 title:'Little Women',year:'2019',genre:'Book adaptation · B1–B2',
 language:'American English · family conversations, disagreement and storytelling.',
 brief:'The March sisters follow different paths while trying to stay close as a family. Listen for how each sister talks about her hopes and choices.',
 suitability:{verified:true,source:'https://www.commonsensemedia.org/movie-reviews/little-women-2019',note:'PG · grief and mild peril.'}
};
function manualFilmPair(settings){
 if(settings.mode!=='manual'||!Array.isArray(settings.films)||settings.films.length!==2)return null;
 const reviewed=settings.films.map(film=>CULTURE_FILMS.find(known=>known.title===film?.title&&known.year===film?.year));
 return reviewed.every(Boolean)&&reviewed[0]!==reviewed[1]?reviewed:null;
}
export function cultureFilms(now=new Date(),settings={}){
 const offset=cycleIndex(filmWeek(now)+1,CULTURE_FILMS.length/2)*2;
 return manualFilmPair(settings)||CULTURE_FILMS.slice(offset,offset+2);
}
export function cultureFilmLineup(now=new Date(),settings={}){
 const alternate=filmWeek(now)%2===0;
 const selected=manualFilmPair(settings);
 const automatic=cultureFilms(now);
 const pair=selected&&!alternate?selected:
  selected&&automatic.some(film=>selected.includes(film))
   ? CULTURE_FILMS.filter(film=>!selected.includes(film)).slice(0,2)
   : automatic;
 return {adaptation:alternate?ALTERNATE_ADAPTATION:MODERN_ADAPTATION,films:pair};
}
export function validateCultureFilms(input){
 if(!Array.isArray(input)||input.length!==2)throw Error('Choose two films: one light or animated, and one regular film.');
 return input.map(item=>{const out={};for(const [key,max]of [['title',150],['year',4],['genre',150],['language',500],['brief',1000]]){if(typeof item?.[key]!=='string'||!item[key].trim()||item[key].trim().length>max)throw Error('Check the film '+key+'.');out[key]=item[key].trim();}if(!/^\d{4}$/.test(out.year))throw Error('Use a four-digit release year.');out.art=Number.isInteger(item.art)&&item.art>=0&&item.art<=3?item.art:0;return out;});
}
export const NOVEL_DETAILS={
 '1260':{brief:'Jane grows from an isolated child into a determined young woman. Her work as a governess brings friendship, difficult choices and a mysterious house into her life.',type:'Gothic coming-of-age novel',language:'Classic British English · advanced; long sentences, historical vocabulary and reflective descriptions.',adaptation:{title:'Jane Eyre',year:'1943',brief:'Joan Fontaine plays Jane and Orson Welles plays Rochester in this black-and-white adaptation. Compare Jane’s quiet determination on screen with the novel’s narration.'}},
 '1342':{brief:'Elizabeth Bennet and Mr Darcy question their first impressions in a witty story about family, expectations and relationships.',type:'Social comedy and romance',language:'Classic British English · upper-intermediate to advanced; irony, formal dialogue and historical expressions.',adaptation:{title:'Pride and Prejudice',year:'1940',brief:'Greer Garson and Laurence Olivier play Elizabeth Bennet and Mr Darcy in a witty adaptation about first impressions, family and changing one’s mind.'}},
 '158':{brief:'Emma enjoys arranging other people’s relationships, until her confidence in her own judgement is challenged.',type:'Social comedy',language:'Classic British English · advanced; irony, indirect meaning and social conversation.',adaptation:{title:'Emma',year:'1996',brief:'Notice the polite language and what the characters mean beneath it.'}},
 '514':{brief:'The March sisters grow up together, facing changing ambitions, family responsibilities and the choices that shape their lives.',type:'Family and coming-of-age',language:'Classic American English · upper-intermediate to advanced; family dialogue and descriptive prose.',adaptation:{title:'Little Women',year:'2019',brief:'Compare how the sisters express their ambitions in the book and on screen.'}},
 '11':{brief:'Alice follows a rabbit into an extraordinary world where language, logic and everyday rules turn upside down.',type:'Fantasy and wordplay',language:'Classic British English · playful but challenging; puns, unusual expressions and nonsense.',adaptation:{title:'Alice in Wonderland',year:'1951',brief:'A light animated adaptation. Compare the wordplay with a chapter you have read.'}}
};
export function novelDetails(book){return NOVEL_DETAILS[book.id]||{brief:`Read ${book.title} by ${book.author} in the original English. Start with a few pages and follow the story before looking up every unfamiliar word.`,type:'Classic fiction',language:'Original classic English; historical vocabulary and longer sentences. Read a short passage at a time.'};}
export const filmSearch=film=>'https://www.justwatch.com/eg/search?q='+encodeURIComponent(film.title+' '+film.year);
