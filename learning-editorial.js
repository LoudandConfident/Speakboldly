export function learningIllustration(doc,kind){
 const art=doc.createElement('span');
 art.className='learning-editorial-art';
 art.dataset.innerArt=kind;
 art.setAttribute('aria-hidden','true');
 return art;
}

export function learningIntro(doc,{title,description,art}){
 const header=doc.createElement('header');
 header.className='learning-editorial-intro';
 const copy=doc.createElement('div');
 const heading=doc.createElement('h2');
 heading.textContent=title;
 const detail=doc.createElement('p');
 detail.textContent=description;
 copy.append(heading,detail);
 header.append(copy,learningIllustration(doc,art));
 return header;
}
