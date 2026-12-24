"""Run in Blender --background --factory-startup. Plan coordinates are metres, down is south on the sketch."""
import bpy as b, math as m
from mathutils import Vector
from pathlib import Path
root=Path(__file__).resolve().parents[1]
out=root/'art/blender/landmarks'
scene=b.context.scene
assert sorted(o.name for o in scene.objects)==['Camera','Cube','Light']
b.data.objects.remove(scene.objects['Cube'],do_unlink=True)
scene.name='Perunthalaivar Kamarajar Bus Stand'
scene.unit_settings.system='METRIC'
scene.render.engine='BLENDER_WORKBENCH'
scene.display.shading.color_type='MATERIAL'
scene.display.shading.show_cavity=True
scene.render.resolution_x,scene.render.resolution_y=1000,740
cam=scene.camera
cam.data.type='ORTHO'
cam.data.clip_end=300
cam.data.ortho_scale=103
cam.location=(70,-65,76)
cam.rotation_euler=(-cam.location).to_track_quat('-Z','Y').to_euler()
atlas=b.data.images.load(str(out/'signs/bus_signs.png'))
atlas_width,atlas_height=atlas.size
if atlas_width != 2048 or atlas_height not in (1024,2048):
    raise ValueError('Expected a 2048 x 1024 or legacy 2048 x 2048 bus sign atlas')
atlas.pack()
parts={}
def frame(name,x=0,z=0,a=0):
    global group,X,Z,c,s
    group,X,Z,c,s=name,x,z,m.cos(a),m.sin(a)
def point(x,z,h):
    return (X+x*c+z*s,-Z+x*s-z*c,h)
def mesh(col,verts,faces):
    v,f=parts.setdefault((group,col),([],[]))
    n=len(v)
    v.extend(point(*p) for p in verts)
    f.extend(tuple(n+i for i in face) for face in faces)
def box(col,x,z,h,w,d,t,tilt=0):
    u,v=m.cos(tilt),m.sin(tilt)
    mesh(col,[(x+i*u-k*v,z-j,h+k*u+i*v) for k in (-t/2,t/2) for j in (-d/2,d/2) for i in (-w/2,w/2)],
        [(0,2,3,1),(4,5,7,6),(0,1,5,4),(1,3,7,5),(3,2,6,7),(2,0,4,6)])
def finish(name):
    mats={}
    for (g,col),(v,f) in parts.items():
        if col not in mats:
            mat=mats[col]=b.data.materials.new('Depot '+col)
            mat.diffuse_color=tuple((i/255)**2.2 for i in bytes.fromhex(col if col!='Signs' else 'ffffff'))+(1,)
            mat.use_nodes=True
            bs=mat.node_tree.nodes.get('Principled BSDF')
            bs.inputs['Base Color'].default_value=mat.diffuse_color
            bs.inputs['Roughness'].default_value=.85
        geo=b.data.meshes.new(g)
        geo.from_pydata(v,[],f)
        if col=='Signs':
            tex=mat.node_tree.nodes.new('ShaderNodeTexImage')
            tex.image=atlas
            mat.node_tree.links.new(tex.outputs[0],bs.inputs[0])
            uv=geo.uv_layers.new()
            for loop,coord in zip(uv.data,uvs[g]):loop.uv=coord
        geo.materials.append(mats[col])
        ob=b.data.objects.new(g+'_'+col,geo)
        scene.collection.objects.link(ob)
    print('Triangles',sum(len(p.vertices)-2 for o in scene.objects if o.type=='MESH' for p in o.data.polygons))
    scene.render.filepath=str(root/'art/previews'/name)+'.png'
    b.ops.render.render(write_still=True)
    b.ops.wm.save_as_mainfile(filepath=str(out/(name+'.blend')))
cream,roof,iron,glass,blue,clay,teal,gold,ink,pink,stone='faebcf b5c6c9 484951 293e4b 235887 b95941 428c88 f4ae32 292a31 d77590 d5bfa4'.split()
frame('Forecourt')
# Apron and two open throats, meeting SH95 and MDR547.
outline=[(-11,-30),(-5,-59),(6,-54),(5,-30),(10,-19),(28,12),(29,18),(-10,31),(-15,42),(-27,46),(-21,32),(-30,32)]
mesh(stone,[(x,z,0) for x,z in outline],[list(reversed(range(len(outline))))])
west=m.atan2(1,.30)
east=-m.atan2(1,.46)
frame('Arcade',-16,0,west)
box(cream,0,-2,2.12,64,4,4.24)
box(roof,0,-.25,5.75,64.4,8.4,.17)
box('b9a58c',0,-.2,.1,64.6,8.5,.2)
frame('Market',17,-2,east)
box(cream,0,-2,1.9,30,4,3.8)
fleet=[(-3.9,-17,-.292),(-8.7,-1,-.292),(-13.5,15,-.292),(6,-.2,-1.89),(8,6,-1.89),(10,12.2,-1.89)]
for i,(x,z,a) in enumerate(fleet):
    frame('Bus'+str(i+1),x,z,a)
    box([pink,gold,pink,teal,clay,blue][i],0,0,1.48,2.55,11.1,1.95)
    box(glass,0,0,2.4,2.59,11.14,1.25)
    box(cream,0,0,3.1,2.64,11.2,.19)

uvs={}
def paint(col,x,z,h,w,t):
    mesh(col,[(x+u*w,z,h+v*t) for u,v in [(-.5,-.5),(.5,-.5),(.5,.5),(-.5,.5)]],[(0,1,2,3)])
def sign(i,x,z,h,w,t):
    mesh('Signs',[(x+u*w,z,h+v*t) for u,v in [(-.5,-.5),(.5,-.5),(.5,.5),(-.5,.5)]],[(0,1,2,3)])
    # Canvas rows start at the top. Blender UVs start at the bottom.
    a,top,W,H=(0,0,2048,256) if i<0 else (i%4*512,256+i//4*128,512,128)
    y=atlas_height-top-H
    uvs.setdefault(group,[]).extend(((a+5+u*(W-10))/atlas_width,(y+5+v*(H-10))/atlas_height) for u,v in [(0,0),(1,0),(1,1),(0,1)])
def wheel(x,z,h,r,w):
    n=10
    mesh(ink,[(x+k,z+r*m.sin(i*m.tau/n),h+r*m.cos(i*m.tau/n)) for k in [-w/2,w/2] for i in range(n)],
        [range(n-1,-1,-1),range(n,2*n)]+[(i,(i+1)%n,n+(i+1)%n,n+i) for i in range(n)])
    box(roof,x,z,h,w+.025,r*.83,r*.83)
def bulb(col,x,z,h,r,t):
    n=7
    mesh(col,[(x+r*k*m.sin(i*m.tau/n),z+r*k*m.cos(i*m.tau/n),h+y*t) for k,y in [(.63,-.45),(1,0),(.65,.38)] for i in range(n)]+[(x,z,h+.53*t)],
        [range(n-1,-1,-1)]+[(a+i,a+(i+1)%n,a+n+(i+1)%n,a+n+i) for a in [0,n] for i in range(n)]+[(14+i,14+(i+1)%n,21) for i in range(n)])
lamp='fffcec'
frame('Concourse',-16,0,west)
box('a4917f',0,1.69,.211,63.94,3.37,.018)
box(cream,0,3.87,5.27,64.4,.18,1.12)
box(blue,0,3.99,5.27,19,.12,1.34)
sign(-1,0,4.06,5.27,18.95,1.33)
box(iron,0,3.64,4.28,64,.10,.09)
for i in range(129):
    x=i*.5-32
    mesh('92aaaf',[(x+u,-.25+v,5.84+h) for v in [-4.18,4.18] for u,h in [(-.04,0),(0,.058),(.04,0)]],[(0,3,4,1),(1,4,5,2)])
    if abs(x)>9.6:paint(roof,x,3.99,5.26,.035,1.06)
    if i<128:box(iron,x+.25,3.64,4.52,.68,.055,.052,(-1)**i*.77)
for i in range(11):
    x=32-i*6.4
    box(iron,x,3.42,2.48,.17,.19,4.68)
    box(stone,x,3.42,.46,.46,.46,.55)
    box(iron,x,1.66,4.55,.12,4.1,.23)
    box(lamp,x,3.61,4.23,1.18,.15,.105)
    box([teal,clay,blue][i%3],x,3.53,1.91,.39,.035,.56)
    for k in range(3):paint(cream,x,3.58,2.08-.1*k,.31,.038)
    if i==10:break
    x-=3.2
    sign(i,x,.13,3.48,3.15,.74)
    box(iron,x,.05,3.48,3.3,.13,.83)
    box(glass,x,.03,1.54,5.94,.12,2.71)
    if i in (5,6):
        sign(14,x,.15,2.64,2.44,.53)
        for u in [-1,1]:
            box(teal,x,1.14, .68 if u==1 else 1.03,4,.54 if u==1 else .11,.12 if u==1 else .5)
            for j in (-1,1):box(iron,x+1.6*j,1.12,.43,.14,.42,.47)
        continue
    color=[blue,clay,teal,pink][i%4]
    box(color,x-1.53,.14,1.52,2.58,.16,2.64)
    for j in range(12):paint(iron,x-1.53,.24,.32+j*.21,2.56,.023)
    sign(15+i%5,x+1.38,.26,2.58,3.06,.59)
    box(color,x+1.58,.4,.66,2.34,.7,.9)
    box(cream,x+1.58,.4,1.14,2.53,.78,.1)
    for j in range(3):
        box(stone,x+1.65,.19,1.26+j*.32,2.22,.22,.056)
        for k in range(6):box([gold,pink,teal,cream,clay][(k+j+i)%5],x+.76+k*.35,.2,1.41+j*.32,.25,.18,.23)
    box(stone,x,4.56,.085,3,.87,.17)
frame('Bazaar',17,-2,east)
box(stone,0,-1,.1,30.4,6.5,.2)
box(cream,0,-2,3.87,30.4,4.4,.18)
for i in range(4):
    x=i*7.5-11.25
    col=[clay,teal,gold,blue][i]
    box(glass,x,.035,1.46,6.91,.13,2.58)
    box(col,x,.24,3.29,7.34,.23,.86)
    sign(10+i,x,.37,3.29,4.4,.83)
    box(col,x,1.04,2.74,7.46,2.12,.13)
    for j in range(15):
        box(cream if j%2 else col,x-3.5+.5*j,2.1,2.61,.5,.11,.25)
    for k in [-1,1]:box(iron,x+k*3.39,1.91,1.42,.08,.08,2.56)
    if i==3:
        for k in [-1,1]:
            box(blue,x+k*1.7,.14,1.33,2.1,.19,2.25)
            box(cream,x+k*1.7,.25,1.74,.44,.05,.49)
        continue
    box(col,x+.65,.77,.69,4.7,1.24,1)
    box(cream,x+.65,.77,1.22,4.88,1.34,.11)
    box(lamp,x,1.34,2.6,1.4,.1,.07)
    if i<2:
        for j in range(8):
            for k in range(2):
                bulb(([pink,gold,cream] if not i else ['839f48',gold,clay])[j%3],x-1.33+j*.56,.55+.53*k,1.39,.27,.4)
            if not i:box([gold,pink,cream][j%3],x-2.99+.31*j,1.58,2.14,.14,.14,.96)
    else:
        for j in range(4):box(roof,x+j*.61,.92,1.47,.44,.44,.43)
for i,(x,z,a) in enumerate(fleet):
    frame('Fleet',x,z,a)
    box(roof,0,-5.59,2.59,.052,.07,.77)
    box(iron,0,-5.59,2.91,2.54,.07,.13)
    box(gold,0,-5.61,.73,.56,.05,.16)
    for j in range(4):paint(iron,0,5.608,.91+j*.13,1.28,.07)
    box(iron,0,0,.51,2.25,10.9,.29)
    box(gold,0,0,1.58,2.6,11.18,.13)
    box(cream,0,0,1.72,2.6,11.18,.1)
    box(roof,0,-.5,3.25,1.52,2.12,.15)
    box(iron,0,3.3,3.22,1.24,.69,.09)
    box(ink,0,5.61,.65,2.57,.16,.21)
    box(gold,0,5.71,.61,.61,.05,.15)
    sign(20+i%4,0,5.59,2.79,1.88,.42)
    for k in [-1,1]:
        for y in [-3.52,3.52]:wheel(1.21*k,y,.49,.49,.29)
        for j in range(11):box(iron,1.3*k,j*1.04-5.2,2.4,.04,.085,1.24)
        box(roof,k*1.31,0,2.55,.03,11.1,.045)
        box(iron,k*1.45,5.46,2.51,.2,.17,.44)
        box(cream,k*.97,5.59,1.07,.41,.11,.24)
        box(clay,k*.97,-5.59,1.07,.29,.11,.32)
    box(iron,-1.31,4.65,1.62,.05,.91,2.13)
    box(glass,-1.34,4.65,1.76,.04,.73,1.61)
    frame('Shadows',x,z,a)
    box('a4917f',0,0,.013,2.93,11.29,.018)
frame('Boundary',9,23.9,.32)
box(cream,0,0,.49,40,.36,.98)
box(clay,0,0,1.01,40.1,.43,.13)
for i in range(9):box(cream,i*5-20,0,.57,.58,.58,1.14)
for x,z,a in [(-5,25,-1.84),(0,23.5,-1.8),(17,18,-1.88),(22,15,-2.2),(24,10,-1.94)]:
    frame('Autos',x,z,a)
    box(gold,0,0,.57,1.37,2.45,.7)
    box(ink,0,-.98,1.19,1.4,.55,.99)
    box(iron,0,-.27,1.66,1.48,1.99,.21)
    box(ink,0,-.24,1.79,1.29,1.77,.13)
    box(glass,0,.77,1.22,1.26,.22,.68)
    box(gold,0,.94,1.04,1.32,.12,.18)
    box(cream,0,1.25,.66,.32,.09,.23)
    box(clay,0,-1.24,.41,1.32,.12,.12)
    box(ink,0,-1.24,.71,.72,.1,.24)
    box(iron,0,-.38,.95,1.29,.6,.12)
    wheel(0,1.06,.24,.24,.21)
    for k in [-1,1]:
        wheel(.64*k,-.82,.24,.24,.2)
        box(ink,.65*k,.67,1.21,.085,.14,.84)
        box(clay,.55*k,-1.26,.74,.14,.07,.21)
frame('Verge',12,20)
box(stone,0,0,.19,3.3,3.3,.38)
box('845c44',0,0,2.45,.55,.58,4.9)
for k in [-1,1]:box('845c44',k*.8,0,3.99,.32,.37,3,k*-.66)
for j in range(9):
    bulb(['75964c','91aa52','598255'][j%3],2.17*m.cos(j*2.4),2.07*m.sin(j*2.4),5.25+j%4*.39,2.09,3.04)
bulb('91aa52',0,0,7,2.7,2.76)
frame('Passengers',-16,0,west)
for j,x in enumerate([-28,-21,-19.9,-13,-6,-5,2,7,13,14,21,27]):
    z=2.37+.36*(j%2)
    col=[pink,teal,blue,clay,gold][j%5]
    box(ink,x,z,.57,.26,.24,.72)
    box(col,x,z,1.18,.44,.33,.61)
    box(col if j%2 else cream,x,z,.69,.4,.33,.67)
    bulb('965938',x,z,1.64,.176,.42)
    bulb(ink,x,z,1.77,.186,.23)
    for k in [-1,1]:box('965938',x+k*.26,z,1.1,.1,.16,.57)
for j,x in enumerate([-26,-24,-9,-8,6,8,24,26]):
    frame('Scooters',-16+x*m.cos(west)+3.24*m.sin(west),-x*m.sin(west)+3.24*m.cos(west),west-.49)
    for k in [-1,1]:wheel(0,k*.61,.44,.24,.15)
    box([clay,teal,blue][j%3],0,-.25,.72,.49,1.08,.46)
    box(ink,0,-.26,.98,.44,.98,.14)
    box(iron,0,.54,.9,.27,.24,.72)
    box(ink,0,.54,1.25,.77,.12,.1)
    box(cream,0,.68,1.19,.28,.14,.18)
finish('mohanur_bus_stand')
b.ops.export_scene.gltf(filepath=str(root/'public/assets/models/landmarks/mohanur_bus_stand.glb'),export_format='GLB',export_yup=True,export_cameras=False,export_lights=False)
