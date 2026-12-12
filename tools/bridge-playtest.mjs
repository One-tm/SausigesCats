import {readFile,writeFile} from 'node:fs/promises';

const target=process.argv[2];
if(!target||process.argv.length!==3)throw new Error('Usage: node tools/bridge-playtest.mjs <new-html-file>');

let html=await readFile(new URL('../dist/index.html',import.meta.url),'utf8');
const change=(before,after)=>{
  if(html.indexOf(before)<0||html.indexOf(before)!==html.lastIndexOf(before))throw new Error(`Unexpected build structure: ${before}`);
  html=html.replace(before,after);
};

html=html.replaceAll("'sausage-cats-","'sausage-cats-bridge-playtest-");
change('3D-приключение <small>9 ГЛАВ</small>','Тест Бруклинского моста <small>3D · 1–2 ИГРОКА</small>');
change('Начать одному</button>','Мост: одному</button>');
change('Начать вдвоём</button><button id="night-resume"','Мост: вдвоём</button><button id="night-resume"');
change('Продолжить 3D</button>','Продолжить тест</button>');
change("find('night-solo').onclick=()=>begin(1);","find('night-solo').onclick=()=>begin(1,{district:4});");
change("find('night-coop').onclick=()=>begin(2);","find('night-coop').onclick=()=>begin(2,{district:4});");

await writeFile(target,html,{encoding:'utf8',flag:'wx'});
console.log(target);
