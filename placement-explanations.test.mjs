import test from 'node:test';
import assert from 'node:assert/strict';
import {placementFeedback,renderPlacementReview} from './assessment-feedback.js';
import {questions} from './placement-questions.js';
import {answerKey} from './placement-scoring.js';
import {placementExplanations} from './placement-explanations.js';
test('all 50 questions have a specific explanation including the correct word or construction',()=>{
 assert.equal(placementExplanations.length,questions.length);
 for(const q of questions){const text=placementExplanations[q.number-1];assert(text.length>70);assert(text.toLowerCase().includes(q.options[answerKey[q.number-1]].toLowerCase()),'Explanation must cover correct answer for '+q.number);}
});
test('results expose only mistakes with explanations and handle unanswered and perfect results',()=>{
 const perfect=Object.fromEntries(answerKey.map((answer,index)=>['q'+(index+1),answer]));
 assert.equal(placementFeedback(perfect).mistakes.length,0);
 const answers={...perfect,q10:0};delete answers.q48;
 const feedback=placementFeedback(answers);
 const el=tag=>({tag,children:[],append(...children){this.children.push(...children)},replaceChildren(){this.children=[]}});
 const host=el('div'),doc={querySelector:()=>host,createElement:el};
 renderPlacementReview(doc,feedback);
 assert.equal(host.children.length,2);
 assert.equal(host.children[1].children[1].textContent,'Your answer: Not answered');
 assert.equal(host.children[0].children[3].textContent,'Why: '+placementExplanations[9]);
});
