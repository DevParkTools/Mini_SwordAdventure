import bpy,math,os,random,sys
from mathutils import Vector,Euler

OUT=sys.argv[1]
ONLY=sys.argv[2:]
os.makedirs(OUT,exist_ok=True)
MATS={}

def lin(c):
    c=c.lstrip('#')
    r=[int(c[i:i+2],16)/255 for i in (0,2,4)]
    return tuple(v/12.92 if v<=.04045 else ((v+.055)/1.055)**2.4 for v in r)

def mat(c,rough=.65,metal=0.0,emit=0.0):
    k=(c,rough,metal,emit)
    if k in MATS:
        return MATS[k]
    m=bpy.data.materials.new('m')
    m.use_nodes=True
    b=m.node_tree.nodes['Principled BSDF']
    col=(*lin(c),1)
    b.inputs['Base Color'].default_value=col
    b.inputs['Roughness'].default_value=rough
    b.inputs['Metallic'].default_value=metal
    if emit:
        b.inputs['Emission Color'].default_value=col
        b.inputs['Emission Strength'].default_value=emit
    MATS[k]=m
    return m

def link(me,name,m,loc,rot,scale,smooth=True,bev=0.0):
    o=bpy.data.objects.new(name,me)
    bpy.context.collection.objects.link(o)
    o.location=loc
    o.rotation_euler=Euler(rot)
    o.scale=scale
    me.materials.clear()
    me.materials.append(m)
    if smooth:
        for p in me.polygons:
            p.use_smooth=True
    if bev>0:
        md=o.modifiers.new('b','BEVEL')
        md.width=bev
        md.segments=3
        md.limit_method='ANGLE'
    return o

def mesh(verts,faces):
    me=bpy.data.meshes.new('p')
    me.from_pydata(verts,[],faces)
    me.update()
    return me

def box(c,x,y,z,sx,sy,sz,bev=.03,rot=(0,0,0),**kw):
    a,b,d=sx/2,sy/2,sz/2
    v=[(-a,-b,-d),(a,-b,-d),(a,b,-d),(-a,b,-d),(-a,-b,d),(a,-b,d),(a,b,d),(-a,b,d)]
    f=[(0,3,2,1),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)]
    return link(mesh(v,f),'box',mat(c,**kw),(x,y,z),rot,(1,1,1),False,min(bev,min(sx,sy,sz)*.45))

def sph(c,x,y,z,rx,ry=None,rz=None,rot=(0,0,0),**kw):
    ry=rx if ry is None else ry
    rz=rx if rz is None else rz
    seg,rin=24,14
    v=[(0,0,-1)]
    for i in range(1,rin):
        p=-math.pi/2+math.pi*i/rin
        for j in range(seg):
            t=2*math.pi*j/seg
            v.append((math.cos(p)*math.cos(t),math.cos(p)*math.sin(t),math.sin(p)))
    v.append((0,0,1))
    f=[]
    for j in range(seg):
        f.append((0,1+(j+1)%seg,1+j))
    for i in range(rin-2):
        for j in range(seg):
            a=1+i*seg+j
            b=1+i*seg+(j+1)%seg
            f.append((a,b,b+seg,a+seg))
    top=len(v)-1
    base=1+(rin-2)*seg
    for j in range(seg):
        f.append((base+j,base+(j+1)%seg,top))
    return link(mesh(v,f),'sph',mat(c,**kw),(x,y,z),rot,(rx,ry,rz))

def cone(c,x,y,z,r1,r2,h,rot=(0,0,0),seg=28,bev=.015,smooth=True,**kw):
    v=[]
    for j in range(seg):
        t=2*math.pi*j/seg
        v.append((r1*math.cos(t),r1*math.sin(t),-h/2))
    for j in range(seg):
        t=2*math.pi*j/seg
        v.append((r2*math.cos(t),r2*math.sin(t),h/2))
    f=[(j,(j+1)%seg,seg+(j+1)%seg,seg+j) for j in range(seg)]
    f.append(tuple(range(seg-1,-1,-1)))
    f.append(tuple(range(seg,2*seg)))
    me=mesh(v,f)
    o=link(me,'cone',mat(c,**kw),(x,y,z),rot,(1,1,1),False,bev)
    if smooth:
        for i,p in enumerate(me.polygons):
            p.use_smooth=i<seg
    return o

def cyl(c,x,y,z,r,h,**kw):
    return cone(c,x,y,z,r,r,h,**kw)

def reset():
    for o in list(bpy.data.objects):
        bpy.data.objects.remove(o,do_unlink=True)
    for me in list(bpy.data.meshes):
        bpy.data.meshes.remove(me)

def setup():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    MATS.clear()
    s=bpy.context.scene
    s.render.engine='CYCLES'
    s.cycles.device='CPU'
    s.cycles.samples=24
    s.cycles.use_denoising=False
    s.cycles.max_bounces=4
    s.render.film_transparent=True
    s.view_settings.view_transform='Standard'
    s.render.image_settings.file_format='PNG'
    s.render.image_settings.color_mode='RGBA'
    w=bpy.data.worlds.new('w')
    s.world=w
    w.use_nodes=True
    bg=w.node_tree.nodes['Background']
    bg.inputs['Color'].default_value=(*lin('#c4d2ff'),1)
    bg.inputs['Strength'].default_value=.62

def lights():
    l=bpy.data.lights.new('s','SUN')
    l.energy=3.1
    l.color=(1,.95,.85)
    l.angle=.25
    o=bpy.data.objects.new('s',l)
    bpy.context.collection.objects.link(o)
    o.rotation_euler=Euler((math.radians(22),math.radians(-38),0))

def camera(elev,scale,lift):
    cam=bpy.data.cameras.new('c')
    cam.type='ORTHO'
    cam.ortho_scale=scale
    o=bpy.data.objects.new('c',cam)
    bpy.context.collection.objects.link(o)
    e=math.radians(elev)
    d=Vector((0,-math.cos(e),math.sin(e)))
    up=Vector((0,math.sin(e),math.cos(e)))
    o.location=up*lift+d*10
    o.rotation_euler=Euler((math.radians(90-elev),0,0))
    bpy.context.scene.camera=o

def render(name,w,h,elev,scale,lift,build,samples=24):
    if ONLY and not any(name.startswith(p) for p in ONLY):
        return
    reset()
    lights()
    camera(elev,scale,lift)
    build()
    s=bpy.context.scene
    s.cycles.samples=samples
    s.render.resolution_x=w
    s.render.resolution_y=h
    s.render.filepath=os.path.join(OUT,name+'.png')
    bpy.ops.render.render(write_still=True)

def flat(name,build,size=64):
    render(name,size,size,90,size/64,0,build,20)

def char(name,build,face=0):
    def b():
        before=set(bpy.data.objects)
        build()
        root=bpy.data.objects.new('r',None)
        bpy.context.collection.objects.link(root)
        for o in set(bpy.data.objects)-before-{root}:
            o.parent=root
        root.rotation_euler=Euler((0,0,math.radians(face)))
    render(name,96,96,36,1.5,.5,b)

def obj(name,build):
    render(name,96,96,52,1.5,.28,build)

SKIN='#ffcf99'

def face_(z,eye='#1b1420',closed=False,dx=.105,y=-.262):
    for s in (-1,1):
        if closed:
            box(eye,s*dx,y,z,.075,.02,.018,.005)
        else:
            sph(eye,s*dx,y,z,.038,.025,.055)
            sph('#ffffff',s*dx-.012,y-.022,z+.022,.012,emit=1.0)
        sph('#ff9c8a',s*.19,y+.045,z-.075,.045,.02,.028)

def humanoid(shirt,hair,step=0,arms='down',boots='#4e342e',pants='#3e4a5c',dress=False,face=True,drop=0,closed=False):
    for s in (-1,1):
        lift=.07 if step and s==(1 if step==1 else -1) else 0
        fy=-.09 if lift else 0
        sph(boots,s*.11,fy-.02,.055+lift,.09,.13,.065)
        cyl(pants,s*.1,fy*.5,.13+lift*.6,.065,.13)
    if dress:
        cone(shirt,0,0,.27,.31,.15,.34)
    else:
        cone(shirt,0,0,.3-drop*.3,.22,.17,.28)
    z=.69-drop
    if arms=='up':
        for s in (-1,1):
            cyl(shirt,s*.24,-.02,.48,.062,.22,rot=(0,math.radians(s*38),0))
            sph(SKIN,s*.33,-.03,.6,.066)
    else:
        for s in (-1,1):
            sw=(.09 if step==1 else -.09 if step==2 else 0)*s
            cyl(shirt,s*.23,sw*.5,.32-drop*.3,.062,.2,rot=(math.radians(sw*220),math.radians(-s*24),0))
            sph(SKIN,s*.28,sw,.22-drop*.3,.064)
    sph(SKIN,0,0,z,.28,.27,.26)
    if face:
        face_(z-.005,closed=closed)
    return z

def hair_(z,c,back=True):
    sph(c,0,.045,z+.075,.3,.29,.23)
    for s in (-1,1):
        sph(c,s*.235,.03,z-.01,.085,.13,.17)
    if back:
        sph(c,0,.13,z-.02,.26,.19,.22)
    for x,r in ((-.13,.3),(0,-.1),(.13,-.35)):
        sph(c,x,-.205,z+.165,.105,.075,.062,rot=(0,r,0))

def hero(step=0,arms='down',drop=0,closed=False,shield=True):
    def b():
        z=humanoid('#2f9e48','#8a5a2b',step,arms,drop=drop,closed=closed,pants='#d9c6a0')
        hair_(z,'#c8862f')
        sph('#2f9e48',0,.06,z+.13,.31,.3,.2)
        cone('#2f9e48',0,.29,z+.13,.17,.015,.42,rot=(math.radians(-108),0,0))
        cyl('#1f7a34',0,.035,z+.105,.305,.045)
        cyl('#7a4a2a',0,0,.245-drop*.3,.208,.055)
        box('#ffd54f',0,-.205,.245-drop*.3,.09,.045,.07,.012,metal=.6,rough=.3)
        if shield and arms!='up':
            x,y=.34,-.04
            sph('#cfd8dc',x,y,.3,.055,.17,.2,metal=.7,rough=.3)
            sph('#1e63c4',x+.028,y,.3,.04,.14,.17,rough=.35)
            sph('#ffd54f',x+.065,y,.31,.02,.05,.06,metal=.8,rough=.3)
    return b

setup()
for d,f in enumerate((180,90,0,-90)):
    for s in range(3):
        char(f'p{d}_{s}',hero(s),f)
    char(f'ptired{d}',hero(0,drop=.05,closed=True),f)
char('ppose',hero(0,arms='up',shield=False),0)

def fallen():
    sph('#2f9e48',-.06,0,.17,.3,.2,.16)
    sph('#d9c6a0',-.36,0,.1,.12,.15,.08)
    sph('#4e342e',-.5,-.07,.08,.09,.07,.07)
    sph('#4e342e',-.5,.08,.08,.09,.07,.07)
    sph(SKIN,.3,-.02,.22,.23,.23,.21)
    sph('#2f9e48',.37,.03,.31,.22,.23,.17)
    cone('#2f9e48',.55,.05,.29,.1,.01,.24,rot=(0,math.radians(105),0))
    for x in (.24,.37):
        box('#1b1420',x,-.245,.23,.085,.02,.022,.005,rot=(0,math.radians(30),0))
        box('#1b1420',x,-.245,.23,.085,.02,.022,.005,rot=(0,math.radians(-30),0))
obj('pfall',fallen)

def npc(kind,shirt,hair):
    def b():
        girl=kind in ('girl','princess','witch')
        z=humanoid(shirt,hair,0,dress=girl)
        bald=kind=='monk'
        if not bald:
            hair_(z,hair)
        if kind in ('grandpa','hermit','monk'):
            sph('#f2f2f2',0,-.2,z-.17,.17,.1,.14)
            sph('#f2f2f2',-.07,-.27,z-.085,.09,.05,.035)
            sph('#f2f2f2',.07,-.27,z-.085,.09,.05,.035)
        if kind=='girl':
            for s in (-1,1):
                sph(hair,s*.33,.04,z-.07,.11,.11,.19)
                sph('#ff5c8a',s*.29,-.02,z+.1,.055)
        if kind=='princess':
            sph(hair,0,.15,z-.16,.3,.17,.3)
            cyl('#ffcf33',0,0,z+.3,.15,.07,metal=.8,rough=.25)
            for i in range(5):
                t=i*2*math.pi/5-math.pi/2
                cone('#ffcf33',.13*math.cos(t),.13*math.sin(t),z+.38,.045,.004,.11,metal=.8,rough=.25)
            sph('#e53965',0,-.155,z+.3,.035,emit=.4)
            sph('#fff1a8',0,-.19,.4,.045,metal=.5)
        if kind in ('farmer','farmer2','gardener'):
            cyl('#e8c35a',0,.02,z+.22,.43,.045)
            cone('#e8c35a',0,.02,z+.31,.25,.17,.16)
            cyl('#b5522f',0,.02,z+.26,.245,.05)
        if kind=='fisher':
            cone('#d8d2b8',0,.02,z+.25,.36,.2,.2)
        if kind in ('sailor','sailor2'):
            cyl('#f7f7f7',0,.02,z+.28,.24,.14)
            cyl('#1c4fa0',0,.02,z+.23,.248,.05)
            sph('#1c4fa0',0,-.19,.4,.09,.04,.06)
        if kind=='miner':
            sph('#f2b705',0,.02,z+.13,.31,.3,.2)
            cyl('#f2b705',0,.0,z+.13,.34,.035)
            sph('#fff6b0',0,-.29,z+.22,.07,.05,.07,emit=2.0)
        if kind=='witch':
            cyl('#2b1140',0,.02,z+.21,.43,.04)
            cone('#2b1140',0,.03,z+.42,.26,.075,.38)
            cone('#2b1140',.06,.06,z+.66,.08,.004,.2,rot=(0,math.radians(32),0))
            cyl('#ff9f1c',0,.025,z+.27,.255,.06)
        if kind=='merchant':
            sph('#00695c',0,.03,z+.15,.31,.3,.17)
            sph('#ffd54f',0,-.27,z+.19,.05,metal=.8)
            box('#6d4c41',.34,-.05,.25,.18,.2,.22,.06)
        if kind=='trader':
            for k,r in enumerate((.3,.26,.18)):
                sph('#f1e3c6',0,.02,z+.14+k*.08,r,r,.08)
            sph('#e53965',0,-.28,z+.18,.05,emit=.4)
        if kind=='traveler':
            sph('#2b3170',0,.075,z+.045,.335,.31,.3)
            box('#8d6e63',0,.27,.38,.32,.18,.3,.08)
        if kind=='scholar':
            for s in (-1,1):
                for k in range(14):
                    t=k*2*math.pi/14
                    sph('#2a2233',s*.105+.062*math.cos(t),-.295,z+.0+.062*math.sin(t),.014)
            box('#c0392b',.3,-.14,.26,.14,.08,.2,.015)
        if kind=='innkeeper':
            box('#fafafa',0,-.19,.27,.24,.05,.24,.04)
            cyl('#fafafa',0,.02,z+.29,.19,.12)
            sph('#fafafa',0,.02,z+.37,.22,.21,.1)
        if kind=='shepherd':
            cyl('#8d6e63',.34,-.08,.4,.028,.72)
            sph('#8d6e63',.3,-.08,.77,.07,.035,.07)
            cone('#a1887f',0,.02,z+.27,.3,.05,.2)
        if kind=='kid':
            sph('#e53935',0,.02,z+.17,.29,.29,.14)
            box('#e53935',0,-.29,z+.17,.24,.18,.035,.015)
        if kind=='child2':
            sph(hair,.08,.02,z+.31,.07,.07,.09)
    return b

NPCS=[('grandpa','#8d6e63','#eceff1'),('kid','#fbc02d','#6d4c41'),('girl','#ab47bc','#5d4037'),('merchant','#00897b','#4e342e'),('traveler','#3949ab','#212121'),('hermit','#546e7a','#cfd8dc'),('farmer','#7cb342','#ffd54f'),('farmer2','#8d6e63','#d9a441'),('fisher','#00838f','#eeeeee'),('scholar','#6a1b9a','#e0e0e0'),('gardener','#8bc34a','#795548'),('shepherd','#e0e0e0','#bcaaa4'),('monk','#f9a825','#ffffff'),('sailor','#1565c0','#ffffff'),('sailor2','#00acc1','#f5f5f5'),('child2','#ffb74d','#6d4c41'),('innkeeper','#5d4037','#c9b8a8'),('trader','#6a1b9a','#ffd54f'),('miner','#8d6e63','#ffeb3b'),('witch','#4a148c','#3a2b45'),('princess','#ec407a','#ffd54f')]
for k,c,h in NPCS:
    char('n_'+k,npc(k,c,h),0)

def bat(f):
    def b():
        z=.46
        sph('#6b5a8c',0,0,z,.21,.19,.2)
        for s in (-1,1):
            cone('#6b5a8c',s*.11,0,z+.23,.07,.004,.17,rot=(0,math.radians(s*20),0))
            cone('#e99ab5',s*.11,-.05,z+.21,.032,.002,.09,rot=(0,math.radians(s*20),0))
            tilt=math.radians(-s*(28 if f==0 else -24))
            dz=.1 if f==0 else -.09
            sph('#3b3050',s*.33,.03,z+dz,.2,.035,.1,rot=(0,tilt,0))
            sph('#3b3050',s*.5,.03,z+dz*1.9,.12,.028,.065,rot=(0,tilt,0))
            sph('#ff3b4e',s*.075,-.175,z+.03,.045,.03,.048,emit=2.2)
            cone('#ffffff',s*.045,-.18,z-.085,.022,.002,.07,rot=(math.pi,0,0))
    return b

def slime(f):
    def b():
        sx,sz=(1,1) if f==0 else (1.1,.84)
        sph('#8656d6',0,0,.21*sz,.38*sx,.33*sx,.29*sz,rough=.18)
        sph('#8656d6',0,0,.08,.43*sx,.37*sx,.11,rough=.18)
        sph('#e6d7ff',-.15,-.17,.4*sz,.08,.05,.05,rough=.1)
        for s in (-1,1):
            sph('#ffffff',s*.12,-.3*sx,.24*sz,.075,.045,.095)
            sph('#1b1420',s*.115,-.34*sx,.23*sz,.042,.025,.06)
        sph('#3b1f66',0,-.33*sx,.11*sz,.075,.02,.025)
    return b

def soldier(step,big):
    def b():
        k=1.22 if big else 1.0
        arm='#b02626' if big else '#4a5ab8'
        trim='#ffcb47' if big else '#c9d2ef'
        steel='#c3ced6' if big else '#aab4e6'
        for s in (-1,1):
            lift=.07 if step and s==1 else 0
            if not step:
                lift=.07 if s==-1 else 0
            sph('#22272c',s*.13*k,-.03,(.06+lift)*k,.1*k,.14*k,.075*k)
            cyl('#37474f',s*.12*k,0,(.14+lift*.5)*k,.07*k,.13*k)
        cone(arm,0,0,.32*k,.25*k,.22*k,.27*k)
        cyl(trim,0,0,.2*k,.256*k,.05*k,metal=.6,rough=.35)
        for s in (-1,1):
            sph(steel,s*.27*k,0,.43*k,.12*k,.13*k,.1*k,metal=.75,rough=.3)
            sph(arm,s*.3*k,-.02,.28*k,.075*k,.085*k,.11*k)
        sph(SKIN,0,-.02,.62*k,.22*k,.21*k,.19*k)
        sph(steel,0,.02,.7*k,.27*k,.26*k,.22*k,metal=.75,rough=.3)
        box('#14161c',0,-.215*k,.645*k,.33*k,.07*k,.085*k,.02)
        for s in (-1,1):
            sph('#ff2546',s*.075*k,-.255*k,.645*k,.033*k,.02,.028*k,emit=3.0)
        cone('#e53935' if big else '#7b8ce0',0,.04,.96*k,.06*k,.004,.2*k)
        if big:
            for s in (-1,1):
                cone('#f3ead2',s*.27,0,.99,.075,.004,.27,rot=(0,math.radians(s*42),0))
            sph('#455a64',-.43,-.12,.35,.07,.2,.25,metal=.7,rough=.35)
            sph('#ffcb47',-.5,-.12,.36,.03,.07,.08,metal=.8,rough=.3)
            h=.82
        else:
            h=.66
        x=.37*k
        box('#e8eef2',x,-.1,.26+h/2,.075*k,.035,h,.012,metal=.85,rough=.22)
        cone('#e8eef2',x,-.1,.3+h,.04*k,.002,.09,metal=.85,rough=.22)
        box('#ffcb47',x,-.1,.26,.22*k,.07,.055,.015,metal=.7,rough=.3)
        cyl('#5d4037',x,-.1,.17,.033,.12)
    return b

for f in range(2):
    char(f'bat{f}',bat(f))
    char(f'slime{f}',slime(f))
    char(f'k{f}',soldier(f,False))
    render(f'K{f}',128,128,36,2.0,.66,soldier(f,True))

def boss(f,rage):
    def b():
        z=.02*(1 if f else 0)
        cone('#2a1670',0,.03,.33+z,.43,.2,.56)
        for i in range(7):
            t=i*2*math.pi/7
            cone('#1c0f52',.34*math.cos(t),.03+.34*math.sin(t),.09+z,.11,.004,.2,rot=(math.pi,0,0))
        cone('#4b2bb0',0,-.02,.45+z,.27,.17,.3)
        sph('#4b2bb0',0,.05,.79+z,.32,.31,.3)
        sph('#08040f',0,-.17,.76+z,.21,.17,.2)
        eye='#ffe100' if rage else '#ff2050'
        for s in (-1,1):
            sph(eye,s*.085,-.34,.78+z,.05,.03,.036,emit=4.0)
            cone('#d9ceff',s*.29,.05,1.02+z,.08,.004,.34,rot=(0,math.radians(s*46),0))
            sph('#4b2bb0',s*.33,0,.54+z,.14,.14,.12)
            h=.34+(.08 if (f==0)==(s<0) else 0)+z
            sph('#9575e0',s*.49,-.1,h,.1)
            sph('#e040fb',s*.49,-.19,h+.02,.05,emit=4.0)
        sph('#e040fb',0,-.27,.43+z,.085,.05,.085,emit=3.0)
        cone('#ffcb47',0,-.24,.43+z,.11,.11,.03,rot=(math.pi/2,0,0),metal=.8,rough=.3)
    return b

for f in range(2):
    for r in range(2):
        render(f'boss{f}{r}',128,128,36,1.75,.56,boss(f,r))

def noise_patch(rng,cols,n,z,rx,ry,rz,spread=.5):
    for i in range(n):
        x,y=rng.uniform(-spread,spread),rng.uniform(-spread,spread)
        c=rng.choice(cols)
        a=rng.uniform(0,math.pi)
        s=rng.uniform(.6,1.25)
        for ox in (-1,0,1):
            for oy in (-1,0,1):
                if abs(x+ox)<.5+rx*2 and abs(y+oy)<.5+rx*2:
                    sph(c,x+ox,y+oy,z,rx*s,ry*s,rz,rot=(0,0,a))

def base(c,z=-.1,**kw):
    box(c,0,0,z,1.6,1.6,.2,0,**kw)

def wood(v):
    def b():
        rng=random.Random(11+v)
        base('#8a6438')
        cols=['#cfa66a','#c79c60','#d6ae72','#c29558']
        cuts=[[-.18,.24],[.14,-.3],[-.3,.05],[.3,-.1]]
        for r in range(4):
            y=.375-r*.25
            cut=cuts[r][v]
            c=rng.choice(cols)
            for a,z in ((-.62,cut),(cut,cut+1.0),(cut-2.0,cut-1.0)):
                x0,x1=(-.7,cut) if a==-.62 else (a,z)
                box(c if a==-.62 else cols[(r+v+1)%4],(x0+x1)/2,y,0,x1-x0-.015,.232,.06,.012)
            for k in range(3):
                box('#b58a50',rng.uniform(-.4,.4),y+rng.uniform(-.07,.07),.031,rng.uniform(.1,.24),.008,.003,0)
    return b

def grass(v):
    def b():
        rng=random.Random(40+v)
        base('#4aa63f')
        noise_patch(rng,['#57b348','#4aa83e','#63bd4f'],22,-.01,.11,.1,.025)
        for i in range(16):
            x,y=rng.uniform(-.4,.4),rng.uniform(-.4,.4)
            c=rng.choice(['#6fcb55','#88d864','#3c9436'])
            for k in (-1,0,1):
                cone(c,x+k*.028,y,.055,.018,.002,.11,rot=(math.radians(-28),math.radians(k*24),0),seg=8,bev=0)
        if v in (1,3):
            col='#fff3a0' if v==1 else '#ffc1dc'
            for (x,y) in ([(.12,.06),(.24,-.04)] if v==1 else [(-.2,-.22),(-.08,-.3)]):
                for k in range(5):
                    t=k*2*math.pi/5
                    sph(col,x+.036*math.cos(t),y+.036*math.sin(t),.06,.029,.029,.015)
                sph('#ffae00',x,y,.075,.022)
    return b

def stone_floor(v):
    def b():
        rng=random.Random(70+v)
        base('#23263a')
        cols=['#454964','#40445e','#4a4e6a']
        for x in (-.25,.25):
            for y in (-.25,.25):
                box(rng.choice(cols),x,y,0,.475,.475,.07,.035)
        noise_patch(rng,['#3b3e56','#50546f'],10,.035,.018,.014,.006)
        if v:
            for x,y,a,l in ((-.2,.2,.6,.18),(-.09,.25,-.3,.12),(.22,-.22,1.1,.14)):
                box('#2a2d41',x,y,.037,l,.012,.004,0,rot=(0,0,a))
    return b

def path(v):
    def b():
        rng=random.Random(90+v)
        base('#d8b577')
        noise_patch(rng,['#dfc086','#d0ab6c'],18,-.015,.12,.1,.02)
        noise_patch(rng,['#b9955c','#e9d3a2','#c2a473'],9,.008,.036,.028,.022)
    return b

def water():
    rng=random.Random(5)
    base('#1f74cc',rough=.25)
    noise_patch(rng,['#2580d8','#1b68bd','#2e8ce0'],20,-.02,.15,.06,.022,.5)
    for x,y,l in ((-.24,.2,.24),(.16,-.18,.28),(.3,.3,.1),(-.1,-.34,.14)):
        sph('#8fd0ff',x,y,.008,l/2,.018,.006)

def brick(body,mortar,top,v=0):
    def b():
        rng=random.Random(120+v)
        base(mortar,-.05)
        rows=[(.25,[-.5,0,.5]),(-.25,[-.25,.25,.75,-.75])]
        for y,xs in rows:
            for x in xs:
                box(body,x,y,.12,.47,.46,.2,.07)
                box(top,x-.04,y+.06,.215,.26,.2,.03,.02)
    return b

def roof():
    base('#7c2b2a',-.06)
    for r in range(4):
        y=.375-r*.25
        off=0 if r%2 else .125
        for k in range(-3,4):
            x=k*.25+off
            c=['#c4504a','#b64440','#cc5c52'][(k+r)%3]
            sph(c,x,y,.03+r*.004,.122,.17,.075)

def windowwall():
    base('#e6d5ae')
    for y in (.47,-.47):
        box('#b9a171',0,y,.04,1.3,.085,.08,.02)
    box('#6d4c41',0,-.01,.05,.66,.6,.09,.035)
    box('#7fd6ff',0,-.01,.09,.54,.48,.05,.01,rough=.12,emit=.18)
    box('#6d4c41',0,-.01,.13,.05,.5,.03,.008)
    box('#6d4c41',0,-.01,.13,.56,.05,.03,.008)
    box('#ffffff',-.14,.1,.119,.06,.19,.006,0,rot=(0,0,-.7),emit=.8)
    box('#8d6e63',0,-.35,.12,.74,.09,.13,.025)
    for x,c in ((-.22,'#ff6b8a'),(0,'#ffd54f'),(.2,'#ff6b8a')):
        sph(c,x,-.33,.21,.055)
        sph('#3f9a3a',x+.07,-.34,.19,.05,.035,.03)

def awning():
    base('#cdbb92')
    for i in range(4):
        x=-.375+i*.25
        c='#f7f7f7' if i&1 else '#1f7aa6'
        cyl(c,x,.14,.1,.124,.72,rot=(math.radians(96),0,0),bev=.01)
        sph(c,x,-.22,.06,.124,.125,.11)
    box('#14506b',0,.47,.19,1.3,.08,.08,.02)

def planks():
    base('#5f4327',-.05)
    for r,y in enumerate((.333,0,-.333)):
        box(['#80603e','#8a6a45','#765636'][r],0,y,.02,1.3,.31,.09,.025)
        for x in (-.38,.38):
            sph('#3d2c1c',x,y,.072,.028)

def checker(v):
    def b():
        base('#b9a57c')
        box('#d3bf94' if v else '#f0e6cc',0,0,0,.975,.975,.06,.025,rough=.35)
        box('#c9b485' if v else '#e6d9b8',0,0,.032,.3,.3,.004,0,rot=(0,0,math.pi/4),rough=.35)
    return b

def carpet():
    rng=random.Random(8)
    base('#9a3044')
    noise_patch(rng,['#a6364b','#8f2a3e'],24,-.012,.08,.06,.015)
    for y in (.47,-.47):
        box('#e6b64c',0,y,.012,1.3,.05,.012,.004,metal=.4,rough=.45)
    for s,c in ((.3,'#e6b64c'),(.24,'#9a3044'),(.12,'#c9546b')):
        box(c,0,0,.012+(.3-s)*.04,s,s,.012,.003,rot=(0,0,math.pi/4))

def torchwall():
    brick('#2f3354','#171a2e','#3b4068',3)()
    box('#2b2f38',0,-.2,.26,.3,.09,.1,.02,metal=.7,rough=.4)
    cyl('#6d4c41',0,-.08,.27,.055,.24,rot=(math.radians(90),0,0))
    cyl('#90a4ae',0,.04,.28,.095,.07,rot=(math.radians(90),0,0),metal=.8,rough=.35)

flat('f0a',wood(0))
flat('f0b',wood(1))
for v in range(4):
    flat(f'f2_{v}',grass(v))
for v in range(2):
    flat(f'f13_{v}',stone_floor(v))
    flat(f'f5_{v}',path(v))
    flat(f'f29_{v}',checker(v))
flat('f4',water)
flat('f1',brick('#86664c','#3b2a1f','#9a7a5c'))
flat('f14',brick('#363a62','#15182a','#454a78',1))
flat('f25',roof)
flat('f26',windowwall)
flat('f27',awning)
flat('f28',planks)
flat('f31',torchwall)
flat('f33',carpet)

def door():
    base('#4a3326')
    box('#130b08',0,-.09,.02,.62,.84,.04,.01,rough=1.0)
    for s in (-1,1):
        box('#8d6e63',s*.375,-.02,.09,.15,.96,.18,.04)
    box('#a1887f',0,.4,.12,.92,.19,.22,.05)
    box('#3a2418',0,.2,.04,.6,.2,.03,.005)

def grate():
    base('#141728',-.06)
    for x in (-.375,-.125,.125,.375):
        cyl('#9aa6e8',x,0,.08,.055,1.2,rot=(math.pi/2,0,0),metal=.8,rough=.28)
    box('#4455b0',0,.04,.15,1.3,.11,.07,.02,metal=.7,rough=.35)

def locked():
    base('#3b2a20')
    box('#7d5a43',0,0,.06,.86,.96,.12,.04)
    for x in (-.21,0,.21):
        box('#4e342e',x,0,.122,.016,.9,.006,0)
    for y in (.3,-.3):
        box('#546e7a',0,y,.14,.88,.1,.04,.012,metal=.8,rough=.35)
    box('#ffc21c',0,-.04,.17,.3,.3,.09,.04,metal=.75,rough=.28)
    cyl('#3e2723',0,.0,.22,.052,.03)
    box('#3e2723',0,-.08,.22,.04,.1,.025,.005)

def shutter():
    base('#141728',-.06)
    for x in (-.22,.22):
        box('#455a64',x,0,.03,.12,1.3,.07,.02,metal=.7)
    for y in (.33,-.02,-.37):
        box('#9fb0ba',0,y,.11,1.3,.17,.12,.04,metal=.8,rough=.3)
    sph('#ff3b3b',0,-.02,.19,.08,.1,.05,emit=1.6)

flat('f6',door)
flat('f16',grate)
flat('f18',locked)
flat('f19',shutter)

def plate():
    box('#1d2045',0,0,.02,.8,.8,.04,.04)
    box('#4653b8',0,0,.06,.66,.66,.07,.06,metal=.3,rough=.35)
    cyl('#9fa8da',0,0,.11,.21,.05,metal=.4,rough=.3)
    sph('#cfe0ff',0,0,.135,.09,.09,.035,emit=1.2)

def posts():
    for s in (-1,1):
        box('#565a7a',s*.445,0,.07,.11,1.0,.14,.03)
        for y in (.36,-.36):
            sph('#c5cae9',s*.445,y,.15,.045,metal=.8)

flat('o15',plate)
flat('o17',posts)

def bedtop():
    box('#6d4c41',0,-.05,.08,.96,1.02,.16,.05)
    box('#f4f7fa',0,-.14,.17,.86,.86,.1,.05)
    box('#ffffff',0,.05,.26,.6,.4,.13,.065)
    box('#8d5a3b',0,.43,.2,1.0,.14,.36,.05)

def bedbottom():
    box('#6d4c41',0,.05,.08,.96,1.0,.16,.05)
    box('#cf3636',0,.1,.19,.88,.92,.13,.06)
    box('#f2a0a0',0,.36,.26,.89,.15,.03,.012)
    box('#a81f24',0,-.08,.26,.89,.13,.025,.01)
    box('#5a3a28',0,-.43,.17,1.0,.13,.3,.045)

flat('o7',bedtop)
flat('o24',bedbottom)

def sleep():
    sph(SKIN,-.5,.3,.42,.27,.26,.2)
    sph('#2f9e48',-.5,.46,.45,.3,.22,.2)
    sph('#c8862f',-.5,.4,.57,.23,.14,.1)
    for t in (-1,1):
        box('#1b1420',-.5+t*.1,.22,.63,.1,.028,.02,.008)
    box('#dd4040',0,-.34,.42,1.78,.74,.18,.09)
    box('#ffd2d2',0,.01,.51,1.8,.16,.05,.02)

flat('sleep',sleep,128)

def block():
    box('#777b9c',0,.0,.2,.9,.88,.4,.075)
    box('#a9adc8',0,.0,.405,.72,.7,.03,.012)
    box('#696d8e',0,0,.425,.4,.4,.02,.008)
    box('#c6c9df',0,0,.437,.25,.25,.02,.008)
    for x in (-.29,.29):
        for y in (-.28,.28):
            sph('#d9dcef',x,y,.42,.035,metal=.6)

obj('block',block)

def shadow_disc(r=.4):
    pass

def tree():
    cone('#6d4a33',0,.02,.15,.13,.085,.3)
    rng=random.Random(3)
    for x,y,z,r,c in ((0,0,.5,.36,'#2f8a3c'),(-.24,.02,.37,.23,'#287a35'),(.24,0,.38,.23,'#2a7f37'),(0,-.12,.34,.23,'#35933f'),(-.11,-.05,.7,.23,'#43a54a'),(.13,.03,.67,.21,'#3a9b44'),(0,.02,.86,.16,'#5cbc55')):
        sph(c,x,y,z,r,r*.92,r*.88)
    for i in range(26):
        a=rng.uniform(0,6.28)
        e=rng.uniform(.1,1.4)
        sph(rng.choice(['#5cbc55','#72cc62','#2f8a3c']),.34*math.cos(a)*math.cos(e),-abs(.3*math.sin(a)*math.cos(e)),.52+.34*math.sin(e),.07,.06,.06)

obj('o3',tree)

def bush():
    for x,y,z,r,c in ((0,.05,.24,.29,'#3f9f42'),(-.23,-.02,.17,.2,'#368d3b'),(.23,0,.18,.2,'#368d3b'),(0,-.17,.14,.19,'#4bb04a'),(-.08,.02,.38,.17,'#62c255')):
        sph(c,x,y,z,r)
    rng=random.Random(4)
    for i in range(14):
        sph('#86d96a',rng.uniform(-.3,.3),rng.uniform(-.28,-.05),rng.uniform(.18,.45),.042,.03,.035)

obj('o11',bush)

def chest():
    box('#8d5a2b',0,0,.17,.76,.5,.34,.04)
    cyl('#a36a33',0,0,.34,.25,.76,rot=(0,math.pi/2,0))
    for x in (-.31,.31):
        box('#ffc933',x,0,.17,.09,.525,.35,.015,metal=.75,rough=.3)
        cyl('#ffc933',x,0,.34,.262,.09,rot=(0,math.pi/2,0),metal=.75,rough=.3)
    box('#ffc933',0,0,.335,.78,.525,.05,.012,metal=.75,rough=.3)
    box('#ffe27a',0,-.275,.31,.15,.04,.17,.02,metal=.8,rough=.25)
    box('#3e2723',0,-.298,.29,.035,.01,.065,.003)

obj('o8',chest)

def pot():
    sph('#b0744a',0,0,.25,.29,.29,.26,rough=.35)
    cone('#b0744a',0,0,.5,.15,.19,.12,rough=.35)
    cyl('#8a5534',0,0,.57,.2,.05)
    cyl('#3b2416',0,0,.6,.15,.015)
    cone('#e8c9a0',0,0,.27,.296,.296,.06,bev=0)
    sph('#f0c9a5',-.11,-.24,.37,.045,.02,.07,emit=.25)

obj('o9',pot)

def stump():
    cone('#7a5236',0,0,.11,.33,.29,.22,seg=12)
    cyl('#c79a66',0,0,.23,.27,.03,seg=12)
    cyl('#7a5236',0,0,.245,.17,.012,seg=24)
    cyl('#c79a66',0,0,.25,.14,.014,seg=24)

obj('o10',stump)

def rock():
    for x,y,z,rx,ry,rz,c in ((0,0,.24,.4,.34,.31,'#7d929e'),(-.2,-.1,.14,.22,.2,.18,'#6b808c'),(.24,-.08,.13,.2,.19,.16,'#8aa0ab')):
        sph(c,x,y,z,rx,ry,rz,rough=.9).data.polygons.foreach_set('use_smooth',[False]*336)
    for x,y,z,a,l in ((.03,-.31,.36,1.3,.24),(-.06,-.34,.25,.3,.18),(.12,-.31,.2,-.9,.17)):
        box('#1d282e',x,y,z,l,.03,.024,.004,rot=(0,a,0))

obj('o12',rock)

def table():
    for x in (-.32,.32):
        for y in (-.2,.2):
            box('#6d4c41',x,y,.16,.08,.08,.32,.02)
    box('#a57b5b',0,0,.36,.9,.62,.09,.03)
    box('#fff6dd',-.08,.02,.41,.3,.24,.014,.003,rot=(0,0,.25))
    for k in range(3):
        box('#8d6e63',-.08,.07-k*.06,.42,.2,.014,.004,0,rot=(0,0,.25))
    cyl('#e57373',.27,.08,.46,.065,.12)

obj('o20',table)

def pillar():
    box('#5c64a8',0,0,.06,.62,.52,.12,.025)
    cyl('#8b94d9',0,0,.47,.19,.72)
    for i in range(8):
        t=i*math.pi/4
        cyl('#a9b1ea',.18*math.cos(t),.18*math.sin(t),.47,.04,.7)
    box('#c5cae9',0,0,.87,.56,.46,.11,.03)

obj('o21',pillar)

def sign():
    cyl('#5d4037',0,.02,.2,.06,.4)
    box('#a57b5b',0,-.02,.48,.76,.1,.42,.035)
    box('#c9a27c',0,-.05,.48,.66,.06,.32,.012)
    for k,w in enumerate((.46,.52,.34)):
        box('#4e342e',0,-.085,.57-k*.09,w,.012,.03,.004)

obj('o22',sign)

def shelf():
    box('#4e342e',0,.08,.4,.96,.42,.8,.03)
    for z in (.16,.45,.74):
        box('#8d6e63',0,-.14,z,.88,.08,.05,.01)
    for x,z,c in ((-.29,.29,'#ef5350'),(0,.29,'#42a5f5'),(.29,.29,'#ffee58'),(-.2,.58,'#66bb6a'),(.2,.58,'#ab47bc')):
        sph(c,x,-.19,z,.1,.09,.11,rough=.2)
        cyl('#efe2c6',x,-.19,z+.12,.035,.06)

obj('o23',shelf)

def counter():
    box('#6d4c41',0,.02,.2,1.04,.54,.4,.02)
    for x in (-.25,.25):
        box('#55392f',x,-.262,.19,.4,.03,.27,.012)
    box('#c99568',0,0,.44,1.04,.66,.1,.015,rough=.35)

obj('o30',counter)

def fountain():
    cone('#90a4ae',0,0,.11,.46,.49,.22)
    cyl('#2a86d6',0,0,.23,.39,.02,rough=.12)
    for i in range(10):
        t=i*math.pi/5
        sph('#cfd8dc',.45*math.cos(t),.45*math.sin(t),.23,.085,.085,.06)
    cyl('#b0bec5',0,0,.39,.075,.36)
    cone('#cfd8dc',0,0,.58,.08,.2,.09)
    sph('#9fdcff',0,0,.67,.09,.09,.08,emit=.6,rough=.1)

obj('o32',fountain)

def tallgrass():
    rng=random.Random(9)
    for i in range(38):
        x,y=rng.uniform(-.38,.38),rng.uniform(-.3,.28)
        h=rng.uniform(.3,.55)
        cone(rng.choice(['#2f8f37','#46a944','#66c252','#8bd766']),x,y,h/2-.02,.045,.003,h,rot=(math.radians(rng.uniform(-14,8)),math.radians(rng.uniform(-22,22)),0),seg=8,bev=0)

obj('o34',tallgrass)

def crystal():
    cone('#607d8b',0,0,.08,.38,.31,.16,seg=8,smooth=False)
    for x,y,h,r,tx,c in ((0,0,.66,.15,0,'#4fc3f7'),(-.2,-.05,.38,.095,-24,'#29b6f6'),(.2,-.04,.42,.1,22,'#81d4fa')):
        a=math.radians(tx)
        cone(c,x,y,.16+h*.36,r,r*.95,h*.6,rot=(0,a,0),seg=6,smooth=False,rough=.12,emit=.45,bev=0)
        cone(c,x+math.sin(a)*h*.45,y,.16+h*.36+math.cos(a)*h*.45,r*.95,.003,h*.3,rot=(0,a,0),seg=6,smooth=False,rough=.12,emit=.45,bev=0)

obj('o35',crystal)

def bomb(hot):
    def b():
        sph('#e8453c' if hot else '#22252e',0,0,.26,.27,rough=.22,emit=.6 if hot else 0)
        sph('#ffffff',-.1,-.2,.38,.055,.03,.04,emit=.5)
        cyl('#78909c',0,0,.53,.085,.08,metal=.7)
        cyl('#a1887f',.03,0,.63,.022,.15,rot=(0,math.radians(22),0))
        sph('#ffd21f',.07,0,.73,.06,emit=4.0)
    return b

obj('bomb0',bomb(False))
obj('bomb1',bomb(True))

def boom(f):
    def b():
        rng=random.Random(20+f)
        r=.28+f*.2
        if f<3:
            sph('#fff1a0',0,0,.3,.34-f*.08,emit=2.4)
        for i in range(16):
            t=i*2*math.pi/16+rng.uniform(-.2,.2)
            rr=r*rng.uniform(.6,1.1)
            c=(['#ffd23f','#ff9f1c','#ff6b1c','#6b5b5b'])[min(3,f+rng.randint(0,1))]
            sph(c,rr*math.cos(t),rr*math.sin(t),.2,(.24-f*.03)*rng.uniform(.7,1.2),emit=(1.4 if f<3 else 0))
    return b

for f in range(4):
    render(f'boom{f}',192,192,90,3.0,0,boom(f),16)

def icon(name,build,size=96,elev=90,scale=1.0):
    render(name,size,size,elev,scale,0,build,28)

def upright(build,tilt=0):
    def b():
        before=set(bpy.data.objects)
        build()
        root=bpy.data.objects.new('r',None)
        bpy.context.collection.objects.link(root)
        for o in set(bpy.data.objects)-before-{root}:
            o.parent=root
        root.rotation_euler=Euler((0,0,math.radians(tilt)))
    return b

def i_sword(c,glow):
    def b():
        box(c,0,.07,0,.115,.56,.05,.02,metal=.85,rough=.2,emit=glow)
        cone(c,0,.4,0,.081,.002,.14,rot=(-math.pi/2,0,0),seg=4,smooth=False,metal=.85,rough=.2,emit=glow,bev=0)
        box('#ffffff',-.022,.07,.03,.016,.52,.01,0,emit=.7)
        box('#ffc933',0,-.22,0,.36,.075,.09,.025,metal=.8,rough=.28)
        cyl('#6d4c41',0,-.33,0,.042,.17,rot=(math.pi/2,0,0))
        sph('#ffc933',0,-.44,0,.058,metal=.8,rough=.28)
        sph('#e53965',0,-.22,.06,.035,emit=.8)
    return b

icon('i_sword',upright(i_sword('#dfe7ee',0),-18))
icon('i_sword2',upright(i_sword('#ffe27a',.35),-18))

def i_bomb():
    sph('#22252e',0,-.07,0,.31,rough=.2)
    sph('#ffffff',-.11,.05,.29,.055,.045,.02,emit=.6)
    cyl('#90a4ae',.14,.18,0,.09,.12,rot=(math.radians(-90),0,math.radians(-35)),metal=.8)
    cyl('#a1887f',.22,.3,0,.025,.14,rot=(math.radians(-90),0,math.radians(-35)))
    sph('#ffd21f',.27,.37,.02,.075,emit=4.0)

icon('i_bomb',i_bomb)

def i_bow():
    for i in range(17):
        t=-1.25+i*2.5/16
        sph('#9c6532',-.18+.42*math.cos(t),.43*math.sin(t),0,.058)
    box('#f1f5f8',-.047,0,0,.018,.82,.02,0,emit=.5)
    box('#c9a27c',-.02,0,.04,.6,.035,.035,.008)
    cone('#dfe7ee',-.36,0,.04,.07,.002,.14,rot=(0,-math.pi/2,0),metal=.8)
    for s in (-1,1):
        box('#ef5350',.24,s*.05,.04,.14,.05,.012,0,rot=(0,0,s*.55))

icon('i_bow',i_bow)

def i_key():
    for i in range(18):
        t=i*2*math.pi/18
        sph('#ffc933',.17*math.cos(t),.2+.17*math.sin(t),0,.07,metal=.8,rough=.25)
    box('#ffc933',0,-.17,0,.1,.48,.09,.03,metal=.8,rough=.25)
    for y,w in ((-.29,.17),(-.39,.2)):
        box('#ffc933',.09,y,0,w,.07,.08,.02,metal=.8,rough=.25)

icon('i_key',upright(i_key,-14))

def i_gem():
    for z1,z2,r1,r2,y in ((0,0,.0,.27,-.3),):
        pass
    pts=[(0,.45),(.26,.2),(.26,-.2),(0,-.45),(-.26,-.2),(-.26,.2)]
    inner=[(x*.52,y*.6) for x,y in pts]
    v=[(x,y,0) for x,y in pts]+[(x,y,.2) for x,y in inner]
    f=[(i,(i+1)%6,6+(i+1)%6,6+i) for i in range(6)]+[tuple(range(6,12))]
    link(mesh(v,f),'gem',mat('#2ecc50',rough=.15,metal=.35,emit=.22),(0,0,0),(0,0,0),(1,1,1),False)
    box('#e8ffe8',-.07,.08,.205,.04,.24,.008,0,rot=(0,0,-.5),emit=1.2)

icon('i_gem',i_gem)

def i_potion():
    sph('#e8333d',0,-.1,0,.3,.3,.24,rough=.12,emit=.2)
    cyl('#cfe6f2',0,.22,0,.1,.2,rot=(math.pi/2,0,0),rough=.15)
    cyl('#a1704a',0,.37,0,.115,.11,rot=(math.pi/2,0,0))
    sph('#ffffff',-.12,0,.23,.05,.09,.02,emit=.8)

icon('i_potion',i_potion)

def heart3(fill,half=False):
    def b():
        def lobe(sx,c,glow):
            sph(c,sx*.17,.11,0,.22,.22,.16,rough=.2,emit=glow)
            sph(c,sx*.1,-.07,0,.22,.3,.15,rot=(0,0,-sx*math.radians(43)),rough=.2,emit=glow)
        lobe(-1,fill,.25)
        if half:
            lobe(1,'#451016',0)
        else:
            lobe(1,fill,.25)
        if fill!='#451016':
            sph('#ffd0d0',-.2,.17,.17,.065,.05,.02,emit=.9)
    return b

icon('h_full',heart3('#ee2f3c'))
icon('h_empty',heart3('#451016'))
icon('h_half',heart3('#ee2f3c',True))

def arrow():
    box('#a57b5b',0,0,0,.6,.05,.05,.012)
    cone('#eef3f6',.36,0,0,.085,.002,.17,rot=(0,math.pi/2,0),seg=4,smooth=False,metal=.8,rough=.25,bev=0)
    for s in (-1,1):
        box('#ef5350',-.27,s*.058,0,.19,.055,.02,.004,rot=(0,0,-s*.55))

render('arrow',64,64,90,1.0,0,arrow,28)

def orb():
    sph('#e040fb',0,0,0,.24,emit=1.6)
    sph('#ffe3ff',-.05,.05,.2,.1,emit=2.0)
    for i in range(8):
        t=i*math.pi/4
        cone('#b02ccc',.3*math.cos(t),.3*math.sin(t),0,.06,.002,.16,rot=(0,math.pi/2,t),emit=1.6)

render('orb',64,64,90,1.0,0,orb,20)

def blade(c,glow):
    def b():
        u=1/16
        box(c,9.3*u,0,0,9.4*u,2.4*u,.04,.015,metal=.85,rough=.2,emit=glow)
        cone(c,14.9*u,0,0,1.7*u,.002,1.9*u,rot=(0,math.pi/2,0),seg=4,smooth=False,metal=.85,rough=.2,emit=glow,bev=0)
        box('#ffffff',9.4*u,.3*u,.028,9*u,.45*u,.008,0,emit=1.0)
        box('#ffc933',4.4*u,0,0,1.2*u,5.6*u,.09,.02,metal=.8,rough=.28)
        cyl('#6d4c41',2.6*u,0,0,.8*u,2.8*u,rot=(0,math.pi/2,0))
    return b

render('blade',128,128,90,2.0,0,blade('#dfe7ee',.15),28)
render('blade2',128,128,90,2.0,0,blade('#ffd84a',.55),28)

def flame(f):
    def b():
        k=[1.0,1.15,.92,1.08][f]
        sph('#ff7a00',0,0,0,.13,.17*k,.1,emit=1.8)
        cone('#ff7a00',[0,.03,-.02,.01][f],.17*k,0,.09,.003,.22*k,rot=(-math.pi/2,0,0),emit=1.8)
        sph('#ffd21f',0,-.035,.09,.085,.11*k,.06,emit=2.2)
        sph('#fff6c0',0,-.065,.14,.04,.055,.03,emit=2.6)
    return b

for f in range(4):
    render(f'flame{f}',64,64,90,1.0,0,flame(f),12)

def title():
    if ONLY and 'title' not in ONLY:
        return
    reset()
    rng=random.Random(31)
    s=bpy.context.scene
    s.render.film_transparent=False
    s.cycles.samples=64
    s.render.resolution_x=1024
    s.render.resolution_y=896
    w=s.world
    nt=w.node_tree
    nt.nodes.clear()
    out=nt.nodes.new('ShaderNodeOutputWorld')
    bg=nt.nodes.new('ShaderNodeBackground')
    tc=nt.nodes.new('ShaderNodeTexCoord')
    sep=nt.nodes.new('ShaderNodeSeparateXYZ')
    ramp=nt.nodes.new('ShaderNodeValToRGB')
    nt.links.new(tc.outputs['Generated'],sep.inputs[0])
    nt.links.new(sep.outputs['Z'],ramp.inputs['Fac'])
    nt.links.new(ramp.outputs['Color'],bg.inputs['Color'])
    nt.links.new(bg.outputs[0],out.inputs[0])
    els=ramp.color_ramp.elements
    stops=[(0,'#ffc08a'),(.035,'#e8908f'),(.08,'#a86a9c'),(.14,'#5a4690'),(.22,'#2a2a72'),(.36,'#0e1440'),(1,'#080b26')]
    els[0].position=stops[0][0]
    els[0].color=(*lin(stops[0][1]),1)
    els[1].position=stops[-1][0]
    els[1].color=(*lin(stops[-1][1]),1)
    for p,c in stops[1:-1]:
        e=els.new(p)
        e.color=(*lin(c),1)
    cam=bpy.data.cameras.new('t')
    cam.lens=35
    cam.shift_y=.085
    o=bpy.data.objects.new('t',cam)
    bpy.context.collection.objects.link(o)
    o.location=(0,-30,4.2)
    o.rotation_euler=Euler((math.radians(90),0,0))
    s.camera=o
    l=bpy.data.lights.new('m','SUN')
    l.energy=1.6
    l.color=(1,.62,.55)
    lo=bpy.data.objects.new('m',l)
    bpy.context.collection.objects.link(lo)
    lo.rotation_euler=Euler((math.radians(62),math.radians(-55),0))
    box('#101a44',0,40,-.6,400,160,1.0,0,rough=.06,metal=.75)

    def mountain(x,y,h,r,c,snow=False):
        n=40
        v=[(x+rng.uniform(-.4,.4),y,h)]
        for i in range(n):
            t=i*2*math.pi/n
            k=rng.uniform(.8,1.15)
            v.append((x+r*k*math.cos(t)*.55,y+r*k*math.sin(t)*.55,h*rng.uniform(.36,.5)))
        for i in range(n):
            t=i*2*math.pi/n
            k=rng.uniform(.85,1.2)
            v.append((x+r*k*math.cos(t),y+r*k*math.sin(t),-.2))
        top=[(0,1+i,1+(i+1)%n) for i in range(n)]
        low=[(1+i,1+n+i,1+n+(i+1)%n,1+(i+1)%n) for i in range(n)]
        link(mesh(v,top+low),'mt',mat(c,rough=1),(0,0,0),(0,0,0),(1,1,1),False)

    for x,h,r in ((-34,11,17),(-13,8,13),(9,9.5,15),(33,12,18)):
        mountain(x,46,h,r,'#3d3a7e')
    for x,h,r in ((-24,5.5,11),(-3,3.6,9),(24,5,12)):
        mountain(x,28,h,r,'#232458')
    box('#161b3c',9.5,6,.3,11,6,1.0,.4,rough=1)
    stone='#4a4f88'
    roofc='#7d3f78'

    def win(x,y,z):
        box('#ffcf4a',x,y,z,.22,.06,.45,.05,emit=4.5)

    box(stone,9.5,6,2.2,6.6,2.2,3.0,.05,rough=.9)
    for i in range(11):
        box(stone,6.45+i*.61,5.05,3.95,.34,.34,.5,.03,rough=.9)
    for x,h,r,y in ((6.2,5.4,.85,5),(8.7,6.3,.7,6.4),(11.2,7.6,.9,6),(13.0,4.6,.75,4.8)):
        cyl(stone,x,y,h/2+.4,r,h,rough=.9)
        cyl('#2f3566',x,y,h+.45,r*1.15,.28,rough=.9)
        cone(roofc,x,y,h+1.65,r*1.3,.01,2.2,rough=.7)
        sph('#ffd45a',x,y,h+2.82,.11,emit=3.0)
        win(x,y-r-.01,h-.4)
        win(x,y-r-.01,h-2.0)
    for x in (7.4,9.9):
        win(x,4.88,2.7)
    box('#090b1e',9.6,4.87,1.35,1.0,.08,1.4,.4)
    cyl('#090b1e',9.6,4.87,2.05,.5,.08,rot=(math.pi/2,0,0))
    win(9.35,4.8,1.3)

    def pine(x,y,h):
        cyl('#140f22',x,y,h*.1,h*.04,h*.22)
        for k in range(4):
            cone(['#0c1a2e','#102238'][k%2],x,y,h*(.27+k*.19),h*(.27-k*.045),.01,h*.32,seg=11,smooth=False,bev=0,rough=1)

    box('#0b1024',-12.5,-1,.0,10,7,.7,.3,rough=1)
    for _ in range(46):
        x=rng.uniform(-17,-7.8)
        pine(x,rng.uniform(-3.5,2),rng.uniform(1.6,4.2)*(1 if x<-10 else .7))
    for _ in range(16):
        pine(rng.uniform(13.8,19),rng.uniform(1,7),rng.uniform(1.8,3.8))
    box('#0b1024',16,3,.0,7,8,.7,.3,rough=1)
    for _ in range(14):
        pine(rng.uniform(-6,4),rng.uniform(19,22),rng.uniform(1.2,2.6))
    s.render.filepath=os.path.join(OUT,'title.png')
    bpy.ops.render.render(write_still=True)

title()
