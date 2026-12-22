// Builds a Java datapack with the same 20 jumps, for side-by-side comparison in Minecraft itself.
import fs from'fs';import{LANES,goalTest}from'../src/lanes.js';
const B={base:'stone',goal:'orange_concrete',step:'yellow_concrete',wall:'gray_concrete',roof:'red_concrete',ice:'packed_ice',slime:'slime_block',honey:'honey_block',fence:'oak_fence',ladderZ:'ladder[facing=north]'};
const P='dist/emil_parkour_datapack',X=n=>90-n*9,Y=100;fs.rmSync(P,{recursive:true,force:true});
const f={},place=['say Emil Parkour: building'];
LANES.forEach((l,n)=>{const ord=[...l.blocks].sort((a,b)=>(a[6]==='ladderZ')-(b[6]==='ladderZ'));
 for(const b of ord)place.push(`fill ${X(n)+b[0]} ${Y+b[1]} ${b[2]} ${X(n)+b[3]} ${Y+b[4]} ${b[5]} minecraft:${B[b[6]]}`);
 const s=l.start,c=v=>(+v.toFixed(3)).toString().replace(/^(-?\d+)$/,'$1.0');
 f[`go_${n+1}`]=[`scoreboard players set @s emil_lane ${n+1}`,`tp @s ${c(X(n)+s[0])} ${Y+s[1]}.0 ${c(s[2])} 0 12`];});
place.push('forceload remove -100 -20 110 20','say Emil Parkour: ready. /function emil:go_1');
f.place=place;
f.build=['scoreboard objectives add emil_lane dummy','tp @s 0.5 112.0 0.5','gamemode adventure @s','effect give @s minecraft:resistance 100000 4 true','effect give @s minecraft:slow_falling 6 0 true','forceload add -100 -20 110 20','schedule function emil:place 5s'];
f.tick=LANES.map((l,n)=>{const low=Math.min(...l.blocks.map(b=>b[1]));return`execute as @a[scores={emil_lane=${n+1}},x=-300,y=-64,z=-300,dx=600,dy=${Y+low-3+64},dz=600] run function emil:go_${n+1}`});
const put=(p,t)=>{fs.mkdirSync(P+'/'+p.replace(/\/[^/]*$/,''),{recursive:true});fs.writeFileSync(P+'/'+p,t)};
for(const d of['function','functions'])for(const k in f)put(`data/emil/${d}/${k}.mcfunction`,f[k].join('\n')+'\n');
for(const d of['function','functions'])put(`data/minecraft/tags/${d}/tick.json`,JSON.stringify({values:['emil:tick']}));
fs.writeFileSync(P+'/pack.mcmeta',JSON.stringify({pack:{description:'Emil Parkour: 20 calibration jumps',pack_format:48,supported_formats:{min_inclusive:15,max_inclusive:9999},min_format:15,max_format:9999}},null,1));
