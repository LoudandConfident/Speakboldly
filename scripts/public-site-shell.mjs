// These search URLs render the existing website, rather than a second design.
export function publicSiteShell(shell,{path,title,description,graph,view,course='',post='',panel='',image='/speak-boldly-preview-dark-green.png',imageAlt='',fallback='',motivation=null,noindex=false}){
 const origin='https://speakboldly.space',url=origin+path;
 const escape=value=>String(value).replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
 let html=shell.replace(/<base href="\/">/g,'').replace(/<title>[\s\S]*?<\/title>/,'<title>'+escape(title)+'</title>');
 if(view==='boldly-notes')html=html.replace(/<link\b[^>]*rel="(?:shortcut )?icon"[^>]*>/g,'<link rel="icon" type="image/svg+xml" sizes="any" href="/literatespace/beyond-mark.svg?v=1">');
 html=html.replace(/<meta name="description"[^>]*>/,'<meta name="description" content="'+escape(description)+'">');
 html=html.replace(/<link rel="canonical"[^>]*>/,'<link rel="canonical" href="'+url+'">');
 html=html.replace(/<meta name="robots"[^>]*>/g,'<meta name="robots" content="'+(noindex?'noindex,follow':'index,follow,max-image-preview:large')+'">');
 for(const [key,value]of [['og:title',title],['og:description',description],['og:url',url],['og:image',new URL(image,origin).href],['og:image:secure_url',new URL(image,origin).href]])html=html.replace(new RegExp('<meta property="'+key+'"[^>]*>','g'),'<meta property="'+key+'" content="'+escape(value)+'">');
 for(const [key,value]of [['twitter:title',title],['twitter:description',description],['twitter:image',new URL(image,origin).href],['twitter:card','summary_large_image']])html=html.replace(new RegExp('<meta name="'+key+'"[^>]*>','g'),'<meta name="'+key+'" content="'+escape(value)+'">');
 if(image.includes('/images/bold-blog-lion'))html=html.replace(/<meta property="og:image:type"[^>]*>/,'<meta property="og:image:type" content="image/png">').replace(/<meta property="og:image:width"[^>]*>/,'<meta property="og:image:width" content="600">').replace(/<meta property="og:image:height"[^>]*>/,'<meta property="og:image:height" content="600">');
 if(image.includes('/images/tab-previews/'))html=html.replace(/<meta property="og:image:type"[^>]*>/,'<meta property="og:image:type" content="image/jpeg">').replace(/<meta property="og:image:width"[^>]*>/,'<meta property="og:image:width" content="1200">').replace(/<meta property="og:image:height"[^>]*>/,'<meta property="og:image:height" content="630">').replace(/<meta property="og:image:alt"[^>]*>/,'<meta property="og:image:alt" content="'+escape(imageAlt)+'">');
 if(image.includes('/images/tab-previews/reviews-'))html=html.replace(/<meta property="og:image:width"[^>]*>/,'<meta property="og:image:width" content="600">');
 if(view==='daily-quote'){
  html=html.replace(/<img id="daily-quote-image"[^>]*>/,'<img id="daily-quote-image" src="'+escape(image)+'" alt="'+escape(imageAlt)+'" width="600" height="600" decoding="async" fetchpriority="high">');
  if(motivation){html=html.replace(/(<blockquote id="daily-quote-text"[^>]*>)[\s\S]*?<\/blockquote>/,'$1<strong>'+escape(motivation.quote)+'</strong></blockquote>').replace('<div id="daily-quote-reflection" class="motivation-reflection"></div>','<div id="daily-quote-reflection" class="motivation-reflection">'+motivation.paragraphs.map(p=>'<p>'+escape(p)+'</p>').join('')+'</div>');}
  html=html.replace('</head>','<link rel="modulepreload" href="/home-gallery.js?v=stern-teacher-10"><link rel="preload" as="image" href="'+escape(image)+'"></head>');
  html=html.replace(/<meta property="og:image:type"[^>]*>/,'<meta property="og:image:type" content="image/jpeg">').replace(/<meta property="og:image:width"[^>]*>/,'<meta property="og:image:width" content="600">').replace(/<meta property="og:image:height"[^>]*>/,'<meta property="og:image:height" content="600">').replace(/<meta property="og:image:alt"[^>]*>/,'<meta property="og:image:alt" content="'+escape(imageAlt)+'">');
 }
 html=html.replace(/<script type="application\/ld\+json"[^>]*>[\s\S]*?<\/script>/g,'');
 html=html.replace('</head>','<script type="application/ld+json">'+JSON.stringify({'@context':'https://schema.org','@graph':graph}).replace(/</g,'\\u003c')+'</script></head>');
 html=html.replace('<head>','<head><base href="/"><script>if(!location.hash)history.replaceState(null,"",location.pathname+location.search+"#'+view+(post?'/'+post:panel?'/student/'+panel:'')+'");</script>');
 html=html.replace('<body>','<body data-public-site-view="'+view+'" data-public-panel="'+escape(panel)+'" data-public-course="'+escape(course)+'" data-public-post="'+escape(post)+'">');
 html=html.replace(/<([a-z]+)\b([^>]*\bdata-view\b[^>]*)>/g,(whole,tag,attributes)=>{const id=attributes.match(/\bid="([^"]+)"/)?.[1];attributes=attributes.replace(/\s+hidden(?:="")?/g,'');return '<'+tag+attributes+(id===view?'':' hidden')+'>';});
 if(view!=='home')html=html.replace(/<link\b[^>]*data-home-hero-preload[^>]*>/g,'');
 if(view!=='home')html=html.replace(/<img\b[^>]*\bsrc="\.\/images\/home-background-desktop-v\d+\.webp"[^>]*>/,tag=>tag.replace('fetchpriority="high"','loading="lazy"'));
 html=html.replace('</main>','<noscript><section class="catalog">'+fallback+'</section></noscript></main>');
 return html.replace('</body>','<script type="module" src="/assets/public-site-route.js?v=hub-design-1"></script></body>');
}
