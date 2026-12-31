import '../seasonal-brand.js?v=new-year-27-1';
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
reduced.addEventListener('change',event=>{if(event.matches)document.documentElement.classList.remove('faq-motion');});
