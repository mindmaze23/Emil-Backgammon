const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const source=fs.readFileSync(__dirname+'/../profiles.js','utf8'),html=fs.readFileSync(__dirname+'/../index.html','utf8');
function linkHidden(isFamily,active){
 const link={hidden:true},store={'emil.club.active.v1':active};
 const window={addEventListener(){},FamilyAccess:{isFamily,profiles:[{id:'mom',label:'אמא',icon:''},{id:'emil',label:'אמיל',icon:''}]}};
 vm.runInContext(source,vm.createContext({window,localStorage:{getItem:k=>store[k]??null,setItem(){}},document:{getElementById:id=>id==='parkourLink'?link:null}}));
 return link.hidden;
}
test('parkour is offered only while Emil is the active family profile',()=>{
 assert.equal(linkHidden(true,'emil'),false);
 assert.equal(linkHidden(true,'mom'),true);
 assert.equal(linkHidden(false,'emil'),true);
 assert.match(html,/id="parkourLink" href="\.\/parkour\/dist\/" hidden/);
});
