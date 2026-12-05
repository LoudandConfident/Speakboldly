import '../seasonal-brand.js?v=january-7';
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
reduced.addEventListener('change',event=>{if(event.matches)document.documentElement.classList.remove('faq-motion');});
