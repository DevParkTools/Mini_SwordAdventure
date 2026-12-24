import sys,os,glob,json,base64,io
from PIL import Image,ImageFilter,ImageEnhance

SRC,HTML=sys.argv[1],sys.argv[2]
NOLINE=('f','o15','o17','boom','flame','orb','sleep')

def outline(im):
    a=im.getchannel('A')
    grow=a.filter(ImageFilter.MaxFilter(3))
    under=Image.new('RGBA',im.size,(26,18,34,0))
    under.putalpha(grow)
    under.alpha_composite(im)
    return under

def pixel(im,k):
    size=(im.width//k,im.height//k)
    small=im.convert('RGBa').resize(size,Image.BOX).convert('RGBA')
    rgb=ImageEnhance.Color(small.convert('RGB')).enhance(1.18)
    rgb=ImageEnhance.Contrast(rgb).enhance(1.08).filter(ImageFilter.UnsharpMask(1,70,2))
    rgb.putalpha(small.getchannel('A').point(lambda v:255 if v>=105 else 0))
    return rgb

def quantize(im,colors):
    q=im.convert('RGB').quantize(colors,method=Image.MEDIANCUT,dither=Image.Dither.NONE).convert('RGBA')
    q.putalpha(im.getchannel('A'))
    return q

def build():
    ims={}
    for p in sorted(glob.glob(os.path.join(SRC,'*.png'))):
        n=os.path.basename(p)[:-4]
        if n=='title':
            continue
        raw=Image.open(p).convert('RGBA')
        im=pixel(raw,4)
        if not n.startswith(NOLINE):
            im=outline(im)
        ims[n]=im
        if n.startswith(('i_','h_')):
            ims['s_'+n.replace('i_','')]=outline(pixel(raw,8))
    W=256
    pos={}
    x=y=row=0
    for n,im in sorted(ims.items(),key=lambda kv:(-kv[1].height,kv[0])):
        if x+im.width+2>W:
            x=0
            y+=row+2
            row=0
        pos[n]=[x,y,im.width,im.height]
        x+=im.width+2
        row=max(row,im.height)
    sheet=Image.new('RGBA',(W,y+row))
    for n,(px,py,w,h) in pos.items():
        sheet.paste(ims[n],(px,py))
    return quantize(sheet,96),pos

sheet,pos=build()
buf=io.BytesIO()
sheet.save(buf,'WEBP',lossless=True,method=6)
art='data:image/webp;base64,'+base64.b64encode(buf.getvalue()).decode()
tb=io.BytesIO()
back=Image.open(os.path.join(SRC,'title.png')).convert('RGB').resize((256,224),Image.BOX)
back.quantize(48,method=Image.MEDIANCUT,dither=Image.Dither.NONE).convert('RGB').save(tb,'WEBP',lossless=True,method=6)
title='data:image/webp;base64,'+base64.b64encode(tb.getvalue()).decode()
block='<script id="art">\nconst ART='+json.dumps(pos,separators=(',',':'))+";\nconst ART_SRC='"+art+"';\nconst TITLE_SRC='"+title+"';\n</script>\n"
html=open(HTML,encoding='utf-8').read()
a=html.find('<script id="art">')
if a>=0:
    b=html.index('</script>\n',a)+len('</script>\n')
    html=html[:a]+block+html[b:]
else:
    a=html.index('<script>\nconst T=16')
    html=html[:a]+block+html[a:]
open(HTML,'w',encoding='utf-8').write(html)
sheet.save('/tmp/atlas_preview.png')
print(len(pos),sheet.size,len(art),len(title))
