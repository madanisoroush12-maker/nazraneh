import http from 'node:http';
import fs from 'node:fs/promises';
import {createReadStream} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {publicHandler} from './api.mjs';
const root=fileURLToPath(new URL('../public/',import.meta.url));
const port=Number(process.env.PORT)||4173;
const types={'.html':'text/html; charset=utf-8','.css':'text/css','.js':'text/javascript','.webp':'image/webp','.woff2':'font/woff2','.svg':'image/svg+xml','.json':'application/json','.webmanifest':'application/manifest+json','.png':'image/png','.mp4':'video/mp4'};
http.createServer(async(req,res)=>{
  try{
    const url=new URL(req.url,'http://localhost:'+port);
    if(url.pathname.startsWith('/api/')){
      const chunks=[];let size=0;for await(const ch of req){size+=ch.length;if(size>(url.pathname==='/api/evidence'?290000:20000)){res.writeHead(413).end();return;}chunks.push(ch);}
      const response=await publicHandler(new Request(url,{method:req.method,headers:req.headers,body:chunks.length?Buffer.concat(chunks):undefined}));
      res.writeHead(response.status,Object.fromEntries(response.headers));res.end(Buffer.from(await response.arrayBuffer()));return;
    }
    let file=path.resolve(root,'.'+decodeURIComponent(url.pathname));
    if(file!==path.resolve(root)&&!file.startsWith(root)){res.writeHead(404).end();return;}
    if((await fs.stat(file)).isDirectory())file=path.join(file,'index.html');
    if(path.extname(file)==='.mp4'){
      const {size}=await fs.stat(file);
      res.setHeader('Content-Type','video/mp4');
      res.setHeader('Accept-Ranges','bytes');
      let start=0,end=size-1;
      if(req.headers.range){
        const match=/^bytes=(\d*)-(\d*)$/.exec(req.headers.range);
        if(!match||(!match[1]&&!match[2])){res.writeHead(416,{'Content-Range':'bytes */'+size}).end();return;}
        start=match[1]?Number(match[1]):Math.max(0,size-Number(match[2]));
        end=match[1]&&match[2]?Math.min(Number(match[2]),size-1):size-1;
        if(start>end||start>=size){res.writeHead(416,{'Content-Range':'bytes */'+size}).end();return;}
        res.statusCode=206;res.setHeader('Content-Range','bytes '+start+'-'+end+'/'+size);
      }
      res.setHeader('Content-Length',end-start+1);
      if(req.method==='HEAD'){res.end();return;}
      const stream=createReadStream(file,{start,end});res.on('close',()=>stream.destroy());stream.on('error',()=>res.destroy());stream.pipe(res);return;
    }
    res.setHeader('content-type',types[path.extname(file)]||'application/octet-stream');res.end(await fs.readFile(file));
  }catch{res.writeHead(404).end('Not found');}
}).listen(port,'127.0.0.1',()=>console.log('Nazraneh: http://localhost:'+port));
