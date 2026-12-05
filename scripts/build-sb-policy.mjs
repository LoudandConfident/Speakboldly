import {readFileSync,writeFileSync} from 'node:fs';
import {buildPolicy} from './sb-policy-layout.mjs';
const root=new URL('../',import.meta.url),policy=JSON.parse(readFileSync(new URL('content/sb-policy.json',root)));
writeFileSync(new URL('brochures/SB-Policy.pdf',root),await buildPolicy(policy));
console.log('Built the updated two-page SB Policy.');
