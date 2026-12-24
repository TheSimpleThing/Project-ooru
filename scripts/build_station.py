import bpy as b, math as m
from pathlib import Path
from mathutils import Vector, Matrix
root=Path(__file__).resolve().parents[1]
out=root/'art/blender/landmarks'
s=b.context.scene
assert sorted(o.name for o in s.objects)==['Camera','Cube','Light']
b.data.objects.remove(s.objects['Cube'],do_unlink=True)
s.name='Mohanur Railway Station'
s.unit_settings.system='METRIC'
parts={}
group='Offices'
def mesh(c,v,f):
    a,d=parts.setdefault((group,c),([],[]))
    n=len(a)
    a.extend(v)
    d.extend([[i+n for i in face] for face in f])
def box(c,x,y,z,w,d,h,r=0,axis='Y'):
    rot=Matrix.Rotation(r,3,axis)
    mesh(c,[rot@Vector((i*w/2,j*d/2,k*h/2))+Vector((x,y,z)) for k in (-1,1) for j in (-1,1) for i in (-1,1)],[(0,2,3,1),(4,5,7,6),(0,1,5,4),(1,3,7,5),(3,2,6,7),(2,0,4,6)])
cream,blue,red,steel,glass,tile,white,ink,gold,roof='f6dfaf 5084b4 bb5741 657784 294054 d7bf9c fff4da 313642 ffb82c 83aabd'.split()
for i in (-1,1):
    box(cream,i*9.5,4,3.75,14,8,7.5)
group='Crown'
box(cream,0,4,5.45,5,8,4.1)
box(cream,0,2,8.25,8,4,1.5)
box(cream,0,-2,3.6,9,4,.35)
group='Platforms'
for y in (12.5,30.5):
    box(red,0,y,-.44,92,9,.84)
    box(tile,0,y,-.1,92,9,.2)
for y in (19.2,23.8,37.2):
    box(steel,0,y,-.82,124,4.4,.18)
    for j in (-1,1):box(ink,0,y+j*.87,-.57,124,.09,.16)
cam=s.camera
cam.data.type='ORTHO'
def preview(name,pos,target,span):
    cam.location=pos
    cam.rotation_euler=(Vector(target)-cam.location).to_track_quat('-Z','Y').to_euler()
    cam.data.ortho_scale=span
    s.render.engine='BLENDER_WORKBENCH'
    s.display.shading.color_type='TEXTURE'
    s.display.shading.show_cavity=True
    s.render.resolution_x,s.render.resolution_y=960,540
    s.render.filepath=str(root/'art/previews'/name)+'.png'
    b.ops.render.render(write_still=True)
def finish(name):
    mats={}
    for (g,c),(v,f) in parts.items():
        mat=mats.get(c)
        if not mat:
            mat=mats[c]=b.data.materials.new('Station '+c)
            mat.diffuse_color=tuple((i/255)**2.2 for i in bytes.fromhex(c if len(c)==6 else "ffffff"))+(1,)
            mat.use_nodes=True
            bs=mat.node_tree.nodes.get('Principled BSDF')
            bs.inputs['Base Color'].default_value=mat.diffuse_color
            bs.inputs['Roughness'].default_value=.88
        geo=b.data.meshes.new(g)
        geo.from_pydata(v,[],f)
        if len(c)!=6:
            if not mat.node_tree.nodes.get("Image Texture"):
                tex=mat.node_tree.nodes.new('ShaderNodeTexImage')
                tex.image=b.data.images.load(str(out/'signs'/('mhn_'+c+'.png')))
                tex.image.pack()
                tex.extension='EXTEND'
                mat.node_tree.links.new(tex.outputs[0],mat.node_tree.nodes.get('Principled BSDF').inputs[0])
            uv=geo.uv_layers.new()
            for i,loop in enumerate(uv.data):loop.uv=(((.5,-.2),(1.2,.5),(.5,1.2),(-.2,.5)) if c=='diamond' else ((0,0),(1,0),(1,1),(0,1)))[i%4]
        geo.materials.append(mat)
        ob=b.data.objects.new(g+'_'+c,geo)
        s.collection.objects.link(ob)
    print('Triangles',sum(len(p.vertices)-2 for o in s.objects if o.type=='MESH' for p in o.data.polygons))
    preview(name,(24,-46,32),(0,8,2),55)
    b.ops.wm.save_as_mainfile(filepath=str(out/(name+'.blend')))
def sign(kind,x,y,z,w,h,side=1):
    if kind=='diamond':
        mesh(kind,[(x+side*i*w/2,y,z+j*h/2) for i,j in [(0,-1.38),(1.38,0),(0,1.38),(-1.38,0)]],[(0,1,2,3)])
        return
    mesh(kind,[(x+side*i*w/2,y,z+j*h/2) for i,j in [(-1,-1),(1,-1),(1,1),(-1,1)]],[(0,1,2,3)])
def arch(c,x,y,z,r):
    mesh(c,[(x+r*m.cos(i*m.pi/16),y,z+r*m.sin(i*m.pi/16)) for i in range(17)],[range(17)])
group='Apron'
box(tile,0,-7,-.09,100,30,.16)
box(red,0,1.9,-.04,34,12,.08)
group='Offices'
for k in (-1,1):
    group='Plinth'
    box(red,k*9.5,4,.28,14.06,8.06,.56)
    group='Offices'
    box(blue,k*10.25,4,7.55,12.7,8.1,.12)
    box(cream,k*10.25,-.5,2.86,12.7,1.1,.16)
    box(blue,k*10.25,-1,2.86,12.7,.14,.2)
    for i in range(4):
        x=k*(4+i*4.15)
        box(blue,x,4,3.8,.32,8.35,7.6)
        if i==3:continue
        x+=k*2.075
        box(glass,x,-.03,6.44,3.56,.08,.65)
        for j in range(-2,3):box(white,x+j*.71,-.09,6.44,.045,.05,.65)
        for y in [-.07,8.07]:
            box(glass,x,y,1.52,1.62,.12,1.5)
            for j in range(-4,5):box(steel,x+j*.18,y+(.08 if y>0 else -.08),1.52,.035,.04,1.5)
            box(cream,x,y,.77,1.86,.36,.1)
        if i==1:
            box(glass,x,-.04,4.36,1.61,.1,1.6)
            box(blue,x,-.24,5.24,2,.6,.13)
    box(blue,k*2.55,4,1.95,.22,8.3,3.9)
    box(cream,k*3.85,-3.6,1.8,.46,.46,3.6)
    box(red,k*3.85,-3.6,.26,.56,.56,.52)
    box(glass,k*2.48,4,1.65,.08,3,1.35)
    box(tile,k*2.23,4,1,.55,3.3,.14)
group='Crown'
box(blue,0,-2,3.43,9.12,4.1,.13)
box(cream,0,-3.92,4,8.96,.2,.65)
box(blue,0,-3.92,4.34,9,.23,.08)
for x in (-3.85,0,3.85):
    arch(blue,x,-4.04,4.32,.59)
    arch(cream,x,-4.05,4.32,.51)
for k in (-1,1):
    x=k*2
    box(glass,x,-.065,7.04,1.9,.16,1.02)
    arch(glass,x,-.149,7.54,.95)
    box(white,x,-.16,7.49,.045,.035,1.89)
    box(white,x,-.16,7.54,1.9,.035,.045)
    box(blue,k*3.94,-.1,6.4,.23,.25,5.23)
    box(blue,k*2.14,2,9.33,4.43,4.6,.2,k*.16)
    box(cream,k*2,2,9.14,4,4,.32,k*.16)
box(blue,0,-.1,6.63,.2,.25,5.84)
box(ink,0,-.29,5.77,8.25,.3,.91)
sign('strip',0,-.45,5.77,8.18,.85)
sign('board',0,8.04,5.02,3.8,1.9,-1)
group='Track'
for y in (19.2,23.8,37.2):
    for i in range(-85,86):box('978477',i*.72,y,-.7,.25,2.74,.14)
    for k in (-1,1):box('bcc2bc',0,y+k*.87,-.49,124,.118,.05)
    box(steel,0,y,5.6,124,.032,.032)
for x in (-39,-13,13,39):
    for y in (15.6,40):
        box(steel,x,y,3.35,.18,.21,7.1)
    for h in (6.42,6.9):box(steel,x,27.8,h,.12,24.6,.11)
    for i in range(30):box(steel,x,16+i*.81,6.66,.07,.95,.07,(-1)**i*.56,'X')
    for y in (19.2,23.8,37.2):box(ink,x,y,6,.07,.07,.83)
group='Furniture'
for y in (16.55,26.45,34.55):
    box('d47b66',0,y,.008,92,.9,.016)
    box(gold,0,y+(.64 if y==26.45 else -.64),.015,92,.11,.02)
    box(white,0,y+(-.42 if y==26.45 else .42),.01,92,.07,.04)
for y in (12.5,30.5):
    for x in (-34,34):
        for k in (-1,1):
            box(gold,x+k*1.92,y,1.68,.15,.15,3.36)
            box(ink,x+k*1.92,y,.28,.19,.19,.56)
            sign('board',x,y-k*.079,2.4,3.8,1.9,k)
        box(gold,x,y,2.4,3.8,.15,1.9)
    if y>20:
        for k in (-1,1):
            box(gold,6.8+k*1.92,y,1.8,.15,.15,3.6)
            box(ink,6.8+k*1.92,y,.28,.19,.19,.56)
            sign('board',6.8,y-k*.079,2.66,3.8,1.9,k)
        box(gold,6.8,y,2.66,3.8,.15,1.9)
    for x in range(-20,21,8):
        box(steel,x,y,2.1,.24,.24,4.2)
        box(ink,x,y,.28,.94,.94,.56)
        for k in (-1,1):
            box(white,x,y-k*.16,2.25,1.04,.06,1.04,m.pi/4)
            sign('diamond',x,y-k*.2,2.25,1.02,1.02,k)
        if not (y>20 and x==4):
            box(red,x+1.9,y,.52,2.3,.62,.13)
            box(red,x+1.9,y+.26,.84,2.3,.1,.54)
            for j in (1,2.8):box(cream,x+j,y,.25,.18,.54,.5)
        group='Shelter'
        for k in (-1,1):
            box(steel,x,y+k*1.35,3.76,.14,3.02,.14,k*.45,'X')
            digit='1' if y<20 else ('2' if k<0 else '3')
            box(blue,x,y+k*2.9,3.48,.78,.08,.78)
            sign(digit,x,y+k*2.9-.05,3.48,.77,.77)
            sign(digit,x,y+k*2.9+.05,3.48,.77,.77,-1)
        group='Furniture'
    group='Shelter'
    for k in (-1,1):
        box(roof,0,y+k*1.94,4.4,46,3.94,.13,k*.12,'X')
        box(white,0,y+k*3.88,4.6,46,.1,.28)
        for x in range(-23,24):box('abc8cf',x,y+k*1.94,4.47,.045,3.94,.045,k*.12,'X')
    group='Furniture'
group='Grove'
import bmesh
def leaves(x,y,z,r,c):
    bm=bmesh.new()
    bmesh.ops.create_icosphere(bm,subdivisions=2,radius=1)
    bm.verts.index_update()
    mesh(c,[(x+v.co.x*r,y+v.co.y*r,z+v.co.z*r*.79) for v in bm.verts],[[v.index for v in f.verts] for f in bm.faces])
    bm.free()
for side in (-1,1):
    for a,y in [(14,-5),(21,5),(28,2),(39,5)]:
        x=a*side
        box('855538',x,y,1.8,.46,.48,3.6)
        box(red,x,y,.24,2,2,.48)
        box(cream,x,y,.49,2.15,2.15,.1)
        for j,c in enumerate(['577e48','749a4d','8ea956','628e4e']):
            leaves(x+1.35*m.cos(j*1.7),y+1.15*m.sin(j*1.7),3.6+j*.53,2.05,c)
    for i in range(11):
        leaves(side*(i*4.7+1),44+i%3,1,2.8,['67884a','8ca856','587c48'][i%3])
finish('mohanur_station')
b.ops.export_scene.gltf(filepath=str(root/'public/assets/models/landmarks/mohanur_station.glb'),export_cameras=False,export_lights=False,export_yup=True)
