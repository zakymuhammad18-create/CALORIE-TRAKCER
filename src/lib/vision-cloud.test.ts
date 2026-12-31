import {it,expect,vi,afterEach} from 'vitest';
import {readCloud,reconcileMeal} from './vision-cloud';
import type {Food} from './foods';
const label={name:'Makanan',grams:30,unit:'g' as const,kcal:120,p:null,c:0,f:4};
const result={name:'Makanan',items:[label]};
const scan=(consent=true,token='example')=>readCloud('gemini','/9j/','label',consent,token,new AbortController().signal);
afterEach(()=>vi.unstubAllGlobals());
it('requires consent and session',async()=>{
 vi.stubGlobal('fetch',vi.fn());
 await expect(scan(false)).rejects.toThrow();
 await expect(scan(true,'')).rejects.toThrow();
 expect(fetch).not.toHaveBeenCalled();
});
it('sends authenticated request to same-origin endpoint without metadata',async()=>{
 const f=vi.fn().mockResolvedValue(Response.json(result));vi.stubGlobal('fetch',f);
 expect(await scan()).toEqual(result);
 const [url,init]=f.mock.calls[0]!;
 expect(url).toBe('/.netlify/functions/ai-estimate');
 expect(init.headers.Authorization).toBe('Bearer example');
 expect(JSON.parse(init.body)).toEqual({provider:'gemini',mode:'label',operation:expect.any(String),consent:'vision-v1',image:'/9j/'});
});
it.each([400,401,403,404,429,500,504])('does not leak provider content on %s',async status=>{
 vi.stubGlobal('fetch',vi.fn().mockResolvedValue(new Response('secret',{status})));
 await expect(scan()).rejects.toThrow(/^(?!.*secret).+$/);
 expect(fetch).toHaveBeenCalledOnce();
});
it('unique catalog basis only, avoid uncertain duplicates',()=>{
 const food={id:'abc',n:label.name,b:'g',conf:'A',kcal:100,p:null,c:10,f:0} as Food;
 expect(reconcileMeal(result,[food]).items[0]).toMatchObject({kcal:30,p:null,c:3,f:0});
 expect(reconcileMeal(result,[food,food]).items[0]?.kcal).toBe(120);
});
