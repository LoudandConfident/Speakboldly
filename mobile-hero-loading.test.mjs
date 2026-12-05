import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,statSync} from 'node:fs';
import {publicSiteShell} from './scripts/public-site-shell.mjs';
const shell=readFileSync(new URL('./index.html',import.meta.url),'utf8');
test('the mobile hero is preloaded before blocking styles using the same responsive sources as the picture',()=>{
 const preload=shell.match(/<link\b[^>]*data-home-hero-preload[^>]*>/)?.[0];assert(preload);assert.match(preload,/fetchpriority="high"/);assert.match(preload,/type="image\/avif"/);assert(shell.indexOf(preload)<shell.indexOf('rel="stylesheet"'));
 const sources=preload.match(/imagesrcset="([^"]+)"/)?.[1].replaceAll('="','');const picture=shell.match(/<picture>[\s\S]*?<\/picture>/)?.[0];for(const part of sources.split(',').map(s=>s.trim().replace(/^\//,'./')))assert(picture.includes(part));
 assert.match(picture,/type="image\/webp"[^>]*home-background-mobile-v2\.webp/);assert.match(picture,/src="\.\/images\/home-background-desktop-v1\.webp"/);
});
test('optimized phone images are substantially smaller while both browser formats are present',()=>{
 const size=name=>statSync(new URL('./images/'+name,import.meta.url)).size,original=size('home-background-mobile-v1.webp');
 assert(size('home-background-mobile-960-v2.avif')<original*.45);assert(size('home-background-mobile-640-v2.avif')<original*.3);assert(size('home-background-mobile-v2.webp')<original*.7);
 for(const width of [640,960])assert(readFileSync(new URL('./images/home-background-mobile-'+width+'-v2.avif',import.meta.url)).subarray(0,40).includes(Buffer.from('avif')));
});
test('direct links to other sections do not preload the hidden homepage image',()=>{
 for(const view of ['students-portal','placement','courses','reviews','boldly-notes','daily-quote']){
  const html=publicSiteShell(shell,{path:'/example/',title:'Example',description:'Example',graph:[],view});assert(!html.includes('data-home-hero-preload'),view);assert.match(html,/<img\b[^>]*home-background-desktop-v1\.webp[^>]*loading="lazy"/,view);
 }
 assert(publicSiteShell(shell,{path:'/',title:'Home',description:'Home',graph:[],view:'home'}).includes('data-home-hero-preload'));
});
