import {writeFile} from 'node:fs/promises';
import {randomBytes} from 'node:crypto';
const team=[['manager','admin'],['mashhad','executor'],['tehran','executor'],['quality','reviewer']].map(([id,role])=>({id,role,key:randomBytes(32).toString('hex')}));
try{await writeFile('.env.team',"NZ_TEAM='"+JSON.stringify(team)+"'\n",{flag:'wx',mode:0o600});console.log('Created .env.team. Open it locally to copy the individual team keys. Restart the server.');}
catch(e){if(e.code!=='EEXIST')throw e;console.log('Existing .env.team retained.');}
