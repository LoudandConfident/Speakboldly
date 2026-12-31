export const noteColors = {honey:'Honey', sage:'Sage', lavender:'Lavender', rose:'Rose'};
export function noteColor(value) {
 return Object.hasOwn(noteColors, value) ? value : 'honey';
}

export function notebookElement(doc, tag, text='', className='') {
 return Object.assign(doc.createElement(tag), {textContent:text, className});
}

export function noteColorChoice(doc) {
 const label=notebookElement(doc,'label','Sticky note colour','sn-color');
 const select=doc.createElement('select');
 for(const [value,name] of Object.entries(noteColors))select.append(new doc.defaultView.Option(name,value));
 label.append(select);
 return {label,select};
}
