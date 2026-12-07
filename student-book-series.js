export const studentBookSeries=[
 {level:1,band:'A1.1',name:'First Steps',id:'first-steps',theme:'first-steps'},
 {level:2,band:'A1.2',name:'Building Connections',id:'building-connections',theme:'building-connections'},
 {level:3,band:'A2.1',name:'Beyond the Basics',id:'beyond-the-basics',theme:'beyond-the-basics'},
 {level:4,band:'A2.2',name:'Everyday Confidence',id:'everyday-confidence',theme:'everyday-confidence'}
];

export function loadSeriesStyles(doc){
 if(!doc.querySelector('[data-series-cover-style]')){
  const stylesheet=doc.createElement('link');
  stylesheet.rel='stylesheet';
  stylesheet.href=new URL('./student-book-series.css?v=book-world-1',import.meta.url).href;
  stylesheet.dataset.seriesCoverStyle='';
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
