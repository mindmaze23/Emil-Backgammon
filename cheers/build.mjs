// Uses the pinned three and esbuild of the parkour game: (cd parkour && npm ci) && node cheers/build.mjs
import {createRequire} from 'node:module';import {fileURLToPath} from 'node:url';
const root=fileURLToPath(new URL('../',import.meta.url)),{build}=createRequire(root+'parkour/package.json')('esbuild');
await build({entryPoints:[root+'cheers/scene.js'],bundle:true,minify:true,format:'iife',globalName:'CheersScene',outfile:root+'cheers-scene.js',nodePaths:[root+'parkour/node_modules'],legalComments:'inline',target:'es2020'});
