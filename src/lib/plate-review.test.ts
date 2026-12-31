import {expect,it} from 'vitest';
import {computePlate,type ReviewRow} from './plate-review';
const item:ReviewRow={name:'Contoh',grams:30,unit:'g',amount:'45',kcal:120,p:0,c:18,f:null,enabled:true};
it('preserves label energy, zero and unknown nutrients at fractional and multiple servings',()=>{
  expect(computePlate([item],2)?.total).toEqual({kcal:360,p:0,c:54,f:null});
  expect(computePlate([item],.25)?.total.kcal).toBe(45);
});
it('does not save a partial macro total as complete',()=>{
 const meal=computePlate([item,{...item,name:'garnish',f:3}],1)!;
 expect(meal.known.f).toBe(4.5);expect(meal.total.f).toBeNull();expect(meal.missing.f).toBe(1);
});
it('excludes disabled toppings, scales with explicit edible quantity per piece only',()=>{
 expect(computePlate([{...item,enabled:false},{...item,measure:'butir',count:'2',size:'15'}],1.2)?.total.kcal).toBe(144);
 expect(computePlate([{...item,measure:'sendok',count:'1',size:''}],1)).toBeNull();
});
it('refuses invalid quantities, totals and unknown energy',()=>{
 for(const n of [0,NaN,11,Infinity,-1])expect(computePlate([item],n)).toBeNull();
 for(const r of [{enabled:false},{amount:''},{amount:'-2'},{kcal:NaN},{p:-3},{grams:0},{kcal:15000},{measure:'butir',count:'-2',size:'-3'}])expect(computePlate([{...item,...r}],1)).toBeNull();
});
it('keeps millilitres independent and rounds once at end',()=>{
 const x={...item,unit:'ml' as const,grams:100,amount:'33',kcal:1};
 expect(computePlate([x,x,x],1)?.total.kcal).toBe(1);
});
