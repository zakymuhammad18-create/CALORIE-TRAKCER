import {it,expect} from 'vitest';
import {photoDraft,reconcileMeal} from './photo-draft';
import {computePlate} from './plate-review';
import type {Food} from './foods';
const fruit={id:'core-pisang',n:'Pisang',sg:80,kcal:89,p:1.1,c:22.8,f:0.3,b:'g',conf:'A'} as Food;
const guess={label:'Pisang',score:.85};
it('refuses weak guesses and nonfood',()=>{
 for(const score of [0,.02,.24,NaN,4])expect(()=>photoDraft([{...guess,score}],[fruit])).toThrow();
 expect(()=>photoDraft([],[])).toThrow();
});
it('scales from a serving once, not per crop',()=>{
 const r=photoDraft([guess,guess],[fruit]);
 expect(r.items.length).toBe(1);
 expect(r.items[0]!.kcal).toBeCloseTo(71.2);
 const rows=r.items.map(item=>({...item,amount:'50',enabled:true}));
 expect(computePlate(rows,2)?.total.kcal).toBe(89);
});
it('cannot log missing energy or use private foods as automatic nutrition',()=>{
 for(const food of [{...fruit,custom:1 as const},{...fruit,kcal:null},{...fruit,m:'Test'}]){
 const item=photoDraft([guess],[food]).items[0]!;
 expect(item.c).toBeNull(); expect(computePlate([{...item,enabled:true,amount:'100'}],1)).toBeNull();
 }
});
it('only reconciles unique reliable matches, retaining unknowns',()=>{
 const r=photoDraft([guess],[fruit]);
 expect(reconcileMeal(r,[{...fruit,p:null}]).items[0]!.p).toBeNull();
 expect(reconcileMeal(r,[fruit,fruit]).items[0]!.source).toContain('tanpa padanan');
});
