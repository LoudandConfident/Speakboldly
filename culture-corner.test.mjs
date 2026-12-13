import test from 'node:test';
import assert from 'node:assert/strict';
import {cultureFilmLineup,cultureFilms,filmFortnight,validateCultureFilms,novelDetails} from './culture-corner-data.js';
import {MONTHLY_NOVELS} from './novels-catalog.js';
test('all three films change together every two weeks from December 13 at Cairo midnight',()=>{
 const first=new Date('2026-12-12T22:00:00Z'),same=new Date('2026-12-26T21:59:59Z'),next=new Date('2026-12-26T22:00:00Z');
 assert.equal(filmFortnight(first),0);
 assert.equal(filmFortnight(new Date('2026-12-12T21:59:59Z')),-1);
 assert.equal(filmFortnight(first),filmFortnight(same));
 assert.equal(filmFortnight(next),filmFortnight(first)+1);
 const titles=({adaptation,films})=>[adaptation,...films].map(film=>film.title);
 for(const settings of [{},{mode:'manual',films:[cultureFilms(first)[0],cultureFilms(next)[1]]}]){
  assert.deepEqual(titles(cultureFilmLineup(first,settings)),titles(cultureFilmLineup(same,settings)));
  const before=titles(cultureFilmLineup(first,settings)),after=titles(cultureFilmLineup(next,settings));
  assert.equal(before.length,3);
  assert.equal(after.length,3);
  assert.equal(new Set([...before,...after]).size,6);
 }
});
test('instructor film choices remain fixed and validated; book descriptions retain author context',()=>{const films=validateCultureFilms(cultureFilms(new Date('2026-11-04T10:00:00Z')));assert.deepEqual(cultureFilms(new Date('2027-02-01T10:00:00Z'),{mode:'manual',films}).map(f=>f.title),films.map(f=>f.title));assert.throws(()=>validateCultureFilms([films[0]]));assert.throws(()=>validateCultureFilms([{...films[0],year:'soon'},films[1]]));for(const book of MONTHLY_NOVELS){const info=novelDetails(book);assert(info.brief.length>30);assert(info.language.length>30);}assert.equal(novelDetails(MONTHLY_NOVELS[0]).adaptation.title,'Jane Eyre');});

test('featured films have reviewed suitability and modern release years',()=>{for(const day of ['2026-11-02','2026-11-09'])for(const film of cultureFilms(new Date(day+'T12:00:00Z'))){assert(Number(film.year)>=1990);assert.equal(film.suitability.verified,true);assert.match(film.suitability.source,/^https:/);assert.match(film.language,/American|British/);}const films=cultureFilms(new Date(),{mode:'manual',films:[{title:'Unreviewed',year:'2026'},{title:'Unreviewed',year:'2026'}]});assert(films.every(f=>f.suitability.verified));});
