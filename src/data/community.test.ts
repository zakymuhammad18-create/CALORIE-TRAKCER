import { describe, expect, it } from 'vitest';
import { communityName, communityWords, escapeLike, listCommunityFoods, rowToFood, searchCommunity, shareFood } from './community';

describe('R1.1 community hold', () => {
  it('no unmoderated catalog reads or writes', async () => {
    expect(await listCommunityFoods()).toEqual([]);
    expect(await searchCommunity('food')).toEqual([]);
    const f = rowToFood({id: 'fixture', source: 'ai', data: {n: 'Example', kcal: 100}});
    await expect(shareFood(f!, 'ai')).rejects.toThrow();
  });
  it('does not trust self-reported official confidence', () => {
    for (const source of ['off','user','unknown']) {
      const f = rowToFood({id:'fixture', source,data:{n:'Example',conf:'A',core:1,custom:1}});
      expect(f?.conf).toBe('U');
      expect(f?.core).toBeUndefined();
      expect(f?.custom).toBeUndefined();
    }
    expect(rowToFood({id:'fixture',source:'ai',data:{n:'Example',conf:'A'}})?.conf).toBe('AI');
  });
  it('retains pure name normalization and pattern escaping', () => {
    expect(communityWords('Mie, level-2!')).toEqual(['mie','level']);
    expect(escapeLike('10%')).toBe('10\\%');
    expect(communityName({n:'Kopi',m:'Merk'})).toBe('Merk Kopi');
  });
});
