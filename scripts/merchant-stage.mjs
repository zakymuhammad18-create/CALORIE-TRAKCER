// Node 24. Pipe to a private file for review. No fetch, no DB writes.
import {readFileSync} from 'node:fs';
import {stageMenus} from '../src/lib/merchant-stage.ts';
const feed=JSON.parse(readFileSync(process.argv[2]||new URL('../src/lib/merchant-feed.json', import.meta.url),'utf8'));
const {candidates,duplicates}=stageMenus(feed);
for(const candidate of candidates) console.log(JSON.stringify(candidate));
console.error(JSON.stringify({input:candidates.length+duplicates,staged:candidates.length,duplicates,promoted:0}));
