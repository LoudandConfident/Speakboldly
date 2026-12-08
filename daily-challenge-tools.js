export const minimumDailySentences=level=>({foundation:2,developing:4,stretching:6}[level]||2);
export function grammarName(structure){const s=structure.toLowerCase();if(/no sooner/.test(s))return 'Past perfect · no sooner … than';if(/^had \+ subject/.test(s))return 'Third conditional · past perfect';if(/not until|only after/.test(s))return 'Past simple · inversion';if(/under no circumstances/.test(s))return 'Negative inversion · modal verbs';if(/^what/.test(s))return 'Cleft sentences · emphasis';if(/recommendation/.test(s))return 'Present subjunctive';if(/^if/.test(s))return 'First conditional · present simple + will';if(/going to/.test(s))return 'Future plans · be going to';if(/did not/.test(s))return 'Past simple · negatives';if(/would like/.test(s))return 'Polite wishes · would like to';if(/can/.test(s))return 'Modal verbs · can + base verb';if(/will/.test(s))return 'Future simple · will';if(/need/.test(s))return 'Present simple · need / needs';if(/look.*forward/.test(s))return 'Present simple · look forward to + -ing';if(/responsible/.test(s))return 'Present simple · responsible for + -ing';if(/enjoy/.test(s))return 'Present simple · enjoy + -ing';if(/agreed on/.test(s))return 'Past simple · agreed on + -ing';if(/agreed/.test(s))return 'Past simple · agreed + to-infinitive';if(/decided/.test(s))return 'Past simple · decided + to-infinitive';if(/suggested/.test(s))return 'Past simple · suggested + -ing';if(/^before/.test(s))return 'Sequencing · before + -ing';return 'Sentence pattern';}
export function completionTasks(mission){return mission.useItems.slice(0,2).map(item=>{const example=item.example||item.expression,words=item.expression.match(/[A-Za-z]+/g)||[];let word=[...words].reverse().filter(w=>w.length>=4).find(w=>new RegExp('\\b'+w+'\\b','i').test(example));if(!word)word=(example.match(/[A-Za-z]{4,}/g)||example.match(/[A-Za-z]+/g)).at(-1);return {prompt:example.replace(new RegExp('\\b'+word+'\\b','i'),'_____'),answer:word};});}
export const normalizePractice=value=>String(value).normalize('NFKC').toLowerCase().replace(/[’‘]/g,"'").replace(/[^a-z0-9'\s]/g,'').replace(/\s+/g,' ').trim();

const completionDistractors = {
 work:['works','working'],
 joining:['join','joined'],
 example:['grammar','homework'],
 little:['small','few'],
 need:['needed','needing'],
 start:['started','starts'],
 writing:['write','wrote'],
 platform:['journey','luggage'],
 this:['these','those'],
 order:['ordering','ordered'],
 idea:['thinking','know'],
 help:['helping','helped'],
 stands:['standing','stand'],
 step:['stepping','stepped'],
 here:['hear','heard'],
 leave:['leaving','left'],
 specific:['specifically','specify'],
 right:['correct','straight'],
 remembering:['remember','remembered'],
 expected:['expect','expecting'],
 about:['above','along'],
 started:['starting','start'],
 explains:['explaining','explain'],
 that:['those','these'],
 welcome:['welcoming','welcomed'],
 still:['until','yet'],
 mean:['meaning','meant'],
 shape:['shaped','shapes'],
 listening:['listen','listened'],
 included:['include','including'],
 bill:['billing','billed'],
 rent:['rented','renting'],
 expect:['expected','expecting'],
 role:['roles','rolling'],
 point:['pointed','pointing'],
 through:['between','under'],
 give:['giving','gave'],
 best:['good','well']
};

export function completionChoice(mission){
 const {prompt,answer}=completionTasks(mission)[0];
 const {expression,meaning}=mission.useItems[0];
 const alternatives=completionDistractors[answer.toLowerCase()]||['across','today','later'];
 const distractors=alternatives.filter(option=>option!==answer.toLowerCase()).slice(0,2);
 const options=[answer,...distractors];
 const offset=mission.number%options.length;
 return {
  prompt,answer,expression,meaning,
  options:[...options.slice(offset),...options.slice(0,offset)]
 };
}
