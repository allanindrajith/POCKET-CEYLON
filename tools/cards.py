from PIL import Image
from pathlib import Path
import json
reg=json.load(open('src/atlas/registry.json'))
area_count=len(json.load(open('src/atlas/data.json',encoding='utf-8'))['areas'])
for key,(i,_,_) in reg.items():
 w,h=(320,200) if i<area_count else (180,120)
 p=Path('reports/render')/(str(i)+'.rgba');im=Image.frombytes('RGBA',(w,h),p.read_bytes())
 if i<area_count:im.convert('RGB').save('public/art/v'+str(i)+'.webp',quality=79)
 else:
  j=i-area_count
  if j%36==0:out=Image.new('RGB',(6*w,6*h))
  out.paste(im,(j%6*w,j%36//6*h))
  if j%36==35 or i==len(reg)-1:out.save('public/art/m'+str(j//36)+'.webp',quality=68)
 p.unlink()
Path('reports/render').rmdir()
