export const studentBookSeries=[
 {level:1,band:'A1.1',name:'First Steps',id:'first-steps',theme:'first-steps'},
 {level:2,band:'A1.2',name:'Building Connections',id:'building-connections',theme:'building-connections'},
 {level:3,band:'A2.1',name:'Beyond the Basics',id:'beyond-the-basics',theme:'beyond-the-basics'},
 {level:4,band:'A2.2',name:'Everyday Confidence',id:'everyday-confidence',theme:'everyday-confidence'},
 {level:5,band:'B1.1',name:'Finding Your Voice',id:'finding-your-voice',theme:'finding-your-voice'},
 {level:6,band:'B1.2',name:'Expanding Horizons',id:'expanding-horizons',theme:'expanding-horizons'},
 {level:7,band:'B2.1',name:'Speak with Confidence',id:'speak-with-confidence',theme:'speak-with-confidence'},
 {level:8,band:'B2.2',name:'Communicate with Impact',id:'communicate-with-impact',theme:'communicate-with-impact'},
 {level:9,band:'C1.1',name:'Advanced Expression',id:'advanced-expression',theme:'advanced-expression'},
 {level:10,band:'C1.2',name:'Master Your Voice',id:'master-your-voice',theme:'master-your-voice'},
 {level:11,band:'C2.1',name:'Language Without Limits',id:'language-without-limits',theme:'language-without-limits'},
 {level:12,band:'C2.2',name:'Beyond Fluency',id:'beyond-fluency',theme:'beyond-fluency'}
];

export function loadSeriesStyles(doc){
 if(!doc.querySelector('[data-series-cover-style="level-photos-1"]')){
  const stylesheet=doc.createElement('link');
  stylesheet.rel='stylesheet';
  stylesheet.href=new URL('./student-book-series.css?v=level-page-theme-1',import.meta.url).href;
  stylesheet.dataset.seriesCoverStyle='level-photos-1';
  doc.head.append(stylesheet);
 }
}

export function createSeriesCover(doc,book,activity=false){
 loadSeriesStyles(doc);
 const cover=doc.createElement('div');
 cover.className='sb-series-cover';
 cover.dataset.series=book.theme;
 cover.setAttribute('aria-label',book.name+' '+(activity?'Activity Book':'Student Book')+' cover');
 const add=(tag,text,cls)=>{
  const node=doc.createElement(tag);
  node.className=cls;
  node.textContent=text;
  cover.append(node);
 };
 add('span',String(book.level).padStart(2,'0'),'sb-series-number');
 cover.lastElementChild.setAttribute('aria-hidden','true');
 add('span','Speak Boldly','sb-series-brand');
 add('span','Level '+String(book.level).padStart(2,'0')+' · '+book.band,'sb-series-level');
 add('strong',book.name,'sb-series-title');
 add('span',activity?'Activity Book':'Student Book','sb-series-type');
 add('span','','sb-series-photo');
 return cover;
}
