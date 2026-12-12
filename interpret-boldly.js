export const interpretationServices={
 simultaneous:{title:'Simultaneous interpretation',description:'Real-time interpretation for conferences, events and multilingual audiences. Tell us what interpreting equipment or technical support you need.'},
 consecutive:{title:'Consecutive interpretation',description:'Interpretation after each speaker’s turn, suitable for small meetings, interviews, negotiations and training.'},
 remote:{title:'Remote interpretation',description:'Interpretation for virtual meetings, webinars and online events. Tell us whether you use Zoom, Microsoft Teams, Google Meet or another platform.'},
 liaison:{title:'Escort and liaison interpretation',description:'Language support during delegations, professional visits, trade shows and exhibitions.'},
 specialized:{title:'Specialized interpretation',description:'Interpretation for business, trade, technology, education, manufacturing and other professional contexts, subject to verified expertise.'}
};
export const interpretationIndustries=[
 ['Corporate and international organizations','Support multilingual meetings, training and partner discussions.'],
 ['Trade and manufacturing','Discuss negotiation, supplier visits, factory tours and industry terminology.'],
 ['Education and technology','Plan interpretation for workshops, technical presentations and institutional visits.'],
 ['Events and delegations','Plan speaker handovers, schedules and multilingual audience participation.'],
 ['Tourism and hospitality','Discuss professional site visits and guest communication.'],
 ['NGOs and public-facing projects','Plan language support for meetings, workshops and international partnerships.']
];
export const interpretationFaq=[
 ['What is the difference between simultaneous and consecutive interpretation?','Simultaneous interpretation takes place while the speaker is speaking. Consecutive interpretation follows each statement or segment.'],
 ['Can I request remote interpretation?','Yes. Include your preferred platform, time zone and any accessibility or technical requirements in the request. We will confirm what is feasible.'],
 ['Which languages are available?','Availability depends on the direction, subject matter and date. Request any language pair and we will check it before preparing a quote.'],
 ['How much does interpretation cost?','Quotes depend on service type, languages, duration, preparation and any equipment or travel. We confirm the details before asking for payment.'],
 ['How far in advance should I book?','Send the date as soon as you know it. You can flag an urgent request in the event description. Availability is checked individually.'],
 ['Can you support a corporate event?','Use the corporate partnership request to describe event volumes, likely languages and how often you need support.'],
 ['What preparation materials are useful?','An agenda, speaker list, reference material and terminology can help. Ask for an agreed secure transfer method for confidential files.'],
 ['Do you record interpretation sessions?','Recording requires advance agreement and appropriate consent. Tell us your requirements when requesting a quote.'],
 ['Can I reschedule or request equipment?','Use your request reference when contacting the team. Equipment and changes are confirmed individually.'],
 ['Can I request a specialized interpreter?','Tell us the topic and any required qualifications. Regulated assignments require an explicit qualification check.']
];
export const interpretSteps=[
 ['Your details',[['name','Full name','text',true],['company','Company or organization'],['role','Job title'],['email','Email address','email',true],['phone','Telephone','tel'],['clientCountry','Country'],['clientType','Client type','select',true,['Individual','Corporate']]]],
 ['Service requirements',[['service','Interpretation type','service'],['source','Source language','text',true],['target','Target language','text',true],['direction','Direction','select',true,['One way','Both ways']],['industry','Industry'],['subject','Subject matter'],['description','Event description','textarea',true],['audience','Participants','number'],['speakers','Speakers','number'],['languages','Languages required','number']]],
 ['Event details',[['date','First event date','date',true],['start','Start time','time',true],['end','End time','time',true],['timezone','Time zone','text',true],['duration','Estimated duration'],['eventType','Event format','select',true,['On-site','Remote','Hybrid']],['lastDate','Last date if more than one day','date'],['country','Event country'],['city','City'],['venue','Venue address'],['platform','Preferred online platform','select',false,['Zoom','Microsoft Teams','Google Meet','Other']],['equipment','Equipment requirements'],['recording','Recording requirements'],['travel','Travel requirements']]],
 ['Preparation',[['requirements','Preparation materials or additional instructions','textarea'],['nda','Confidentiality agreement requested','checkbox'],['frequency','Expected service frequency for partnerships'],['volume','Estimated event volume']]],
 ['Review and submit',[]]
];
export function validateInterpretRequest(fields){
 if(!fields.name||fields.name.length>100||!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(fields.email||'')||!fields.source||!fields.target||!fields.description||!fields.date||!fields.start||!fields.end||!fields.timezone)throw Error('Complete the required contact, language and event details.');
 if(fields.source.trim().toLowerCase()===fields.target.trim().toLowerCase())throw Error('Choose two different languages.');
 if(fields.lastDate&&fields.lastDate<fields.date)throw Error('The last date must be on or after the first date.');
 if((!fields.lastDate||fields.lastDate===fields.date)&&fields.end<=fields.start)throw Error('The ending time must be later than the starting time on a single-day event.');
 if(Object.values(fields).some(value=>String(value).length>1200))throw Error('Shorten any field over 1,200 characters.');
 return true;
}
