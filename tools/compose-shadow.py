# Generate the alpha texture from rasterized mesh geometry, not a rectangular decal.
import sys
from PIL import Image,ImageFilter,ImageChops
prefix,w,h,out=sys.argv[1:];w=int(w);h=int(h)
full=Image.frombytes('L',(w,h),open(prefix+'-full.raw','rb').read())
low=Image.frombytes('L',(w,h),open(prefix+'-low.raw','rb').read())
# Large-radius ambient penumbra, narrow body core, and tight tire/low-mesh contacts.
broad=full.filter(ImageFilter.GaussianBlur(19)).point(lambda v:round(v*.20))
core=full.filter(ImageFilter.GaussianBlur(9)).point(lambda v:round(v*.24))
contact=low.filter(ImageFilter.GaussianBlur(5)).point(lambda v:round(v*.54))
alpha=ImageChops.screen(ImageChops.screen(broad,core),contact)
assert not any(alpha.crop((0,0,w,1)).getdata()) and not any(alpha.crop((0,h-1,w,h)).getdata()),'mask must fade to transparent before the geometry edge'
im=Image.new('RGBA',(w,h),(0,0,0,0));im.putalpha(alpha);im.save(out,optimize=True)
