import{buildSync}from'esbuild';import fs from'fs';
const r=buildSync({entryPoints:['src/main.js'],bundle:true,minify:true,format:'iife',write:false,target:'es2022',charset:'utf8',loader:{'.json':'json','.glb':'base64'}}).outputFiles[0].text.replace(/<\/script/g,'<\\/script');
fs.mkdirSync('dist',{recursive:true});const o=fs.readFileSync('src/index.html','utf8').replace('/*GAME*/',()=>r);fs.writeFileSync('dist/index.html',o);console.log('dist/index.html',(o.length/1e6).toFixed(2)+' MB');
