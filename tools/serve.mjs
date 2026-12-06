import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {extname,resolve,sep} from 'node:path';
import {fileURLToPath} from 'node:url';

const root=fileURLToPath(new URL('../',import.meta.url));
const port=Number(process.env.PORT||4173), host=process.env.HOST||'127.0.0.1';
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.png':'image/png','.mp3':'audio/mpeg'};
createServer(async(req,res)=>{
  try{
    const route=decodeURIComponent(new URL(req.url,'http://localhost').pathname);
    const file=resolve(root,'.'+(route==='/'?'/index.html':route));
    if(!file.startsWith(resolve(root)+sep)||!mime[extname(file)]){res.writeHead(404).end();return;}
    const bytes=await readFile(file);res.writeHead(200,{'content-type':mime[extname(file)],'cache-control':'no-cache'}).end(bytes);
  }catch{res.writeHead(404).end('Not found');}
}).listen(port,host,()=>console.log(`Game: http://${host}:${port}`));
