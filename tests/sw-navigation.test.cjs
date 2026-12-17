const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
test('offline cache recognizes launcher fragments and school query strings',async()=>{
 const listeners={},requests=[];
 const ctx=vm.createContext({URL,self:{registration:{scope:'https://example/arcade/'},addEventListener:(type,fn)=>listeners[type]=fn},caches:{open:async()=>({match:async key=>{requests.push(key);return key}})},fetch(){throw Error('unexpected network')}});
 vm.runInContext(fs.readFileSync(__dirname+'/../sw.js','utf8'),ctx);
 for(const [url,expected] of [['https://example/arcade/#chess','./index.html'],['https://example/arcade/#draughts','./index.html'],['https://example/arcade/school.html?game=backgammon','./school.html'],['https://example/arcade/bg-training.js','./bg-training.js'],['https://example/arcade/chess-puzzles.html','./chess-puzzles.html']]){
  let result;listeners.fetch({request:{method:'GET',url},respondWith:r=>result=r});assert.equal(await result,expected);
 }assert.equal(requests.length,5);
});
