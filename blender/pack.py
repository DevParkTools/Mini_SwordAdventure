import sys,os,glob,json,base64,io
from PIL import Image,ImageFilter,ImageChops

SRC,HTML=sys.argv[1],sys.argv[2]
NOLINE=('f','o15','o17','boom','flame','orb','sleep')

def outline(im,px=2):
    a=im.getchannel('A')
    solid=a.point(lambda v:255 if v>110 else 0)
    grow=solid.filter(ImageFilter.MaxFilter(px*2+1))
    under=Image.new('RGBA',im.size,(22,14,30,0))
    under.putalpha(grow.point(lambda v:215 if v else 0))
    under.alpha_composite(im)
    return under

def build():
    ims={}
    for p in sorted(glob.glob(os.path.join(SRC,'*.png'))):
        n=os.path.basename(p)[:-4]
        if n=='title':
            continue
        im=Image.open(p).convert('RGBA')
        if not n.startswith(NOLINE):
            im=outline(im)
        ims[n]=im
    W=1024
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
    return sheet,pos

sheet,pos=build()
buf=io.BytesIO()
sheet.save(buf,'WEBP',quality=92,method=6)
art='data:image/webp;base64,'+base64.b64encode(buf.getvalue()).decode()
tb=io.BytesIO()
Image.open(os.path.join(SRC,'title.png')).convert('RGB').save(tb,'WEBP',quality=88,method=6)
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
