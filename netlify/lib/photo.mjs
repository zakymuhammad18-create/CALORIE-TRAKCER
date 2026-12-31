// Accept single-scan baseline JPEG from canvas only. Remove APPn and comments.
export function cleanPhoto(b){
 if(b.length<100||b.readUInt16BE(0)!==0xffd8)return null;
 const parts=[b.subarray(0,2)];
 let frame=false,quant=false,huffman=false;
 for(let i=2;i+4<=b.length;){
  if(b[i]!==255)return null;
  const tag=b[i+1],len=b.readUInt16BE(i+2),end=i+2+len;
  if(len<2||end>b.length)return null;
  if(tag===192){
   if(frame||len!==17||b[i+4]!==8||b[i+9]!==3)return null;
   const w=b.readUInt16BE(i+7),h=b.readUInt16BE(i+5);
   if(!w||!h||Math.max(w,h)>1800)return null;
   frame=true;
  }else if(tag===219)quant=true;
  else if(tag===196)huffman=true;
  else if(tag===218){
   if(!frame||!quant||!huffman||len!==12||end+2>=b.length||b.readUInt16BE(b.length-2)!==0xffd9)return null;
   for(let j=end;j<b.length-2;j++)if(b[j]===255&&b[j+1]!==0&&!(b[j+1]>=208&&b[j+1]<=215))return null;
   return Buffer.concat([...parts,b.subarray(i)]);
  }else if(tag===254||(tag>=224&&tag<=239)){i=end;continue;}
  else if(tag!==221)return null;
  parts.push(b.subarray(i,end));i=end;
 }
 return null;
}
