import {it,expect,vi,afterEach} from 'vitest';
import {imageToPayload} from './ai';
afterEach(()=>{vi.unstubAllGlobals();vi.restoreAllMocks();});
it('rejects spoofed MIME before decoding',async()=>{
 const decode=vi.fn();vi.stubGlobal('createImageBitmap',decode);
 await expect(imageToPayload(new File(['<svg/>'],'error.jpg',{type:'image/jpeg'}))).rejects.toThrow('format');
 expect(decode).not.toHaveBeenCalled();
});
it('releases temporary URL on native decoder failure (synthetic HEIF header)',async()=>{
 const revoke=vi.spyOn(URL,'revokeObjectURL');
 vi.stubGlobal('createImageBitmap',vi.fn().mockRejectedValue(Error()));
 vi.stubGlobal('Image',class {async decode(){throw Error();}});
 await expect(imageToPayload(new File(['0000ftypheic'],'test.heic'))).rejects.toThrow('JPEG');
 expect(revoke).toHaveBeenCalledOnce();
});
it('rejects excessive resolution before canvas work and releases bitmap',async()=>{
 const close=vi.fn();vi.stubGlobal('createImageBitmap',vi.fn().mockResolvedValue({width:5000,height:5000,close}));
 await expect(imageToPayload(new File(['RIFF0000WEBP'],'test.webp',{type:'image/webp'}))).rejects.toThrow('Resolusi');
 expect(close).toHaveBeenCalledOnce();
});
