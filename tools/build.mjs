import {mkdir,readFile,writeFile} from 'node:fs/promises';
const root=new URL('../',import.meta.url);
const read=path=>readFile(new URL(path,root),'utf8');
const png=async name=>'data:image/png;base64,'+(await readFile(new URL(`img/${name}`,root))).toString('base64');
let css=await read('styles.css');
for(const match of [...css.matchAll(/url\("\.\/img\/([^"]+)"\)/g)])css=css.replace(match[0],`url("${await png(match[1])}")`);
const sources=await Promise.all(['data','operations','arcade','props','vertical','districts','story','story-audio','hunts','combat','paw','engine','art','surfaces','boss-art','render','audio','gamepad','version','night-campaign','market-dialogue','market-devourer','metro','square','passages','sewer','bridge','chapter3d','night-render','night-voice','night-ui','main'].map(name=>read(`src/${name}.js`)));
let js=sources.map(source=>source.replace(/^import .*\r?\n/gm,'').replace(/^export /gm,'')).join('\n');
for(const match of new Set([...js.matchAll(/'img\/([^']+\.png)'/g)].map(item=>item[1])))js=js.replaceAll(`'img/${match}'`,`'${await png(match)}'`);
for(const match of new Set([...js.matchAll(/'audio\/(?:market|metro|square|sewer|bridge|coach|story)\/[^']+\.mp3'/g)].map(item=>item[0]))){
  const bytes=await readFile(new URL(match.slice(1,-1),root));
  js=js.replaceAll(match,"'data:audio/mpeg;base64,"+bytes.toString('base64')+"'");
}
const html=(await read('index.html')).replace('<link rel="stylesheet" href="styles.css">',()=>`<style>${css}</style>`).replace('<script type="module" src="src/main.js"></script>',()=>`<script type="module">${js.replace(/<\/script/gi,'<\\/script')}</script>`);
await mkdir(new URL('dist/',root),{recursive:true});
await writeFile(new URL('dist/index.html',root),html);
console.log(`dist/index.html (${(Buffer.byteLength(html)/1024/1024).toFixed(1)} MiB, offline)`);



