import {it,expect,vi,afterEach} from 'vitest';
import {readPhoto} from './vision';
const label={name:'Test',grams:30,unit:'g',kcal:120,p:null,c:0,f:4};
const meal={...label,min:20,max:40,uncertainty:'How much was eaten?'};
const file=new File(['synthetic'],'test.png',{type:'image/png'});
function mock(items:unknown[],status='available'){
  const close=vi.fn(),destroy=vi.fn(),prompt=vi.fn().mockResolvedValue(JSON.stringify({name:'food',items}));
  const create=vi.fn().mockResolvedValue({prompt,destroy});
  vi.stubGlobal('LanguageModel',{availability:vi.fn().mockResolvedValue(status),create});
  vi.stubGlobal('createImageBitmap',vi.fn().mockResolvedValue({width:128,height:128,close}));
  vi.stubGlobal('fetch',vi.fn(()=>{throw Error('No network');}));
  return {close,destroy,prompt,create};
}
afterEach(()=>{vi.unstubAllGlobals();vi.useRealTimers();});
it('local label preserves declared basis, zeros, null and energy',async()=>{
  const {close,destroy,prompt}=mock([label]);
  expect((await readPhoto(file,'label')).items).toEqual([label]);
  expect(prompt.mock.calls[0]![0][0].content[1].value).toHaveProperty('close');
  expect(close).toHaveBeenCalledOnce();expect(destroy).toHaveBeenCalledOnce();expect(fetch).not.toHaveBeenCalled();
});
it('separate components and ranges for confirmation',async()=>{
  mock([meal,{...meal,name:'Side'}]);const result=await readPhoto(file,'meal');expect(result.items).toHaveLength(2);expect(result.items[0]?.range).toEqual({min:20,max:40});
});
it.each(['unavailable','downloadable','downloading'])('no downloads %s',async status=>{
  const {create}=mock([],status);await expect(readPhoto(file,'meal')).rejects.toThrow('belum tersedia');expect(create).not.toHaveBeenCalled();
});
it.each([[],[label,label],[{...label,p:-1}],[{...label,grams:0}],[{...label,kcal:'120'}],[{...label,extra:'bad'}],[{...label,c:600}]].map(items=>({items})))('rejects invalid output $items',async({items})=>{
  const {close,destroy}=mock(items);await expect(readPhoto(file,'label')).rejects.toThrow('jelas');expect(close).toHaveBeenCalledOnce();expect(destroy).toHaveBeenCalledOnce();
});
it('rejects repeated components',async()=>{mock([meal,meal]);await expect(readPhoto(file,'meal')).rejects.toThrow('jelas');});
it('abort before decode',async()=>{const {create}=mock([label]);await expect(readPhoto(file,'label',AbortSignal.abort())).rejects.toThrow('dibatalkan');expect(create).not.toHaveBeenCalled();});
it('timeout releases image/session even on stalled prompt',async()=>{
  vi.useFakeTimers();const {prompt,close,destroy}=mock([label]);prompt.mockReturnValue(new Promise(()=>{}));
  const done=expect(readPhoto(file,'label')).rejects.toThrow('habis');await vi.advanceTimersByTimeAsync(45001);await done;
  expect(destroy).toHaveBeenCalledOnce();expect(close).toHaveBeenCalledOnce();
});
