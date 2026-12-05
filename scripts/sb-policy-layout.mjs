import {readFileSync} from 'node:fs';
import {PDFDocument,rgb,PDFName,PDFString} from '../vendor/pdf-lib.esm.min.js';
import fontkit from '../vendor/fontkit.es.min.js';
import {DOCUMENT_BRAND,drawDocumentBranding} from '../document-branding.js';

export async function buildPolicy(policy){
 const root=new URL('../',import.meta.url),pdf=await PDFDocument.create();pdf.registerFontkit(fontkit);
 const regular=await pdf.embedFont(readFileSync(new URL('document-templates/DMSans-Regular.ttf',root)),{subset:true}),bold=await pdf.embedFont(readFileSync(new URL('document-templates/DMSans-Bold.ttf',root)),{subset:true}),logo=await pdf.embedPng(readFileSync(new URL(DOCUMENT_BRAND.logo,root)));
 const ink=rgb(25/255,60/255,50/255),muted=rgb(.36,.43,.36),lime=rgb(213/255,237/255,152/255),rule=rgb(.82,.86,.78),width=595.28,height=841.89,left=44,right=551.28;
 function lines(text,font,size,maxWidth){const result=[];let line='';for(const word of text.split(/\s+/)){const next=line?line+' '+word:word;if(line&&font.widthOfTextAtSize(next,size)>maxWidth){result.push(line);line=word;}else line=next;}if(line)result.push(line);return result;}
 function link(page,rect,uri){page.node.addAnnot(pdf.context.register(pdf.context.obj({Type:PDFName.of('Annot'),Subtype:PDFName.of('Link'),Rect:rect,Border:[0,0,0],A:{Type:PDFName.of('Action'),S:PDFName.of('URI'),URI:PDFString.of(uri)}})));}
 const groups=policy.pages||[{id:'default',title:policy.title,subtitle:policy.subtitle}];let sectionNumber=0;
 for(const group of groups){
  const page=pdf.addPage([width,height]);page.drawRectangle({x:0,y:0,width,height,color:rgb(1,1,1)});page.drawText('Speak Boldly',{x:104,y:height-55,font:bold,size:23,color:ink});page.drawText(policy.title,{x:104,y:height-77,font:regular,size:13,color:ink});const revision='Updated '+policy.revision;page.drawText(revision,{x:right-regular.widthOfTextAtSize(revision,8.5),y:height-51,font:regular,size:8.5,color:muted});page.drawLine({start:{x:left,y:height-102},end:{x:right,y:height-102},color:rule,thickness:.7});page.drawText(group.title,{x:left,y:height-129,font:bold,size:18,color:ink});page.drawText(group.subtitle,{x:left,y:height-149,font:regular,size:10,color:muted});
  let y=height-173;const sections=policy.sections.filter(s=>(s.page||'default')===group.id);
  for(const section of sections){sectionNumber++;const rows=lines(section.text,regular,10.5,right-left-28),required=rows.length*15+31;if(y-required<116)throw Error('Policy page '+group.id+' overflows: shorten or regroup '+section.title);
   page.drawEllipse({x:left+10,y:y+4,xScale:13,yScale:9,color:lime});page.drawText(String(sectionNumber).padStart(2,'0'),{x:left+4,y:y+1,font:bold,size:8,color:ink});page.drawText(section.title,{x:left+29,y,font:bold,size:11.7,color:ink});y-=19;
   for(const row of rows){page.drawText(row,{x:left+29,y,font:regular,size:10.5,color:ink});y-=15;}y-=12;
  }
  if(group===groups.at(-1)){const rows=lines(policy.closing,regular,9.5,right-left-24),band=rows.length*14+17;if(y-band<101)throw Error('Policy closing runs into the footer.');page.drawRectangle({x:left,y:y-band+6,width:right-left,height:band,color:rgb(.95,.97,.92)});let cy=y-7;for(const row of rows){page.drawText(row,{x:left+12,y:cy,font:regular,size:9.5,color:ink});cy-=14;}}
  page.drawLine({start:{x:left,y:80},end:{x:right,y:80},color:rule,thickness:.6});page.drawText(policy.email,{x:left,y:61,font:regular,size:9,color:ink});page.drawText(policy.phone,{x:right-regular.widthOfTextAtSize(policy.phone,9),y:61,font:regular,size:9,color:ink});link(page,[left,57,left+regular.widthOfTextAtSize(policy.email,9),73],'mailto:'+policy.email);link(page,[right-96,57,right,73],'https://wa.me/201283786904');
 }
 await drawDocumentBranding(pdf,{font:regular,logo});pdf.setTitle('SB Policy — Speak Boldly · December 2026');pdf.setSubject('Session-based enrolment, rescheduling, reserved time, learning access, exams and offers');pdf.setCreationDate(new Date(policy.revision+'T00:00:00Z'));pdf.setModificationDate(new Date(policy.revision+'T00:00:00Z'));return pdf.save();
}
