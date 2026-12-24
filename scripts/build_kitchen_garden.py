"""Blender -b --factory-startup -P scripts/build_kitchen_garden.py"""
from pathlib import Path
from math import sin, cos, pi
import bpy, bmesh
from mathutils import Matrix, Vector

root = Path(__file__).resolve().parents[1]
scene = bpy.context.scene
assert not bpy.data.filepath and set(scene.objects.keys()) == {'Camera','Cube','Light'}
bpy.data.objects.remove(scene.objects['Cube'],do_unlink=True)
scene.unit_settings.system='METRIC'
bpy.context.preferences.filepaths.save_version=0
materials={}
def paint(name,hexcode):
    m=bpy.data.materials.new(name)
    m.use_nodes=True
    rgb=[(int(hexcode[i:i+2],16)/255)**2.2 for i in (0,2,4)]
    m.diffuse_color=m.node_tree.nodes['Principled BSDF'].inputs[0].default_value=(*rgb,1)
    materials[name]=m

for k,col in dict(clay='bb6341',rim='dc8050',soil='84533a',loam='9e6846',leaf='639541',
                  lime='9dbc4e',dark='366f40',mint='45a864',tomato='e04927',carrot='ed802a',
                  cabbage='b7d878',onion='bf617b',potato='daa556',flower='ffe4a6',wood='bd894a').items():
    paint(k,col)
bm=bmesh.new()
used=[]
def shape(color,p,size,tilt=0,angle=0,box=False):
    if color not in used: used.append(color)
    transform=Matrix.Translation(p) @ Matrix.Rotation(angle,4,'Z') @ Matrix.Rotation(tilt,4,'Y') @ Matrix.Diagonal((*size,1))
    old=set(bm.faces)
    if box:
        vs=bmesh.ops.create_cube(bm,size=1,matrix=transform)['verts']
        edges=set(e for v in vs for e in v.link_edges)
        bmesh.ops.bevel(bm,geom=list(edges),offset=.012,segments=1,affect='EDGES')
    else:
        bmesh.ops.create_icosphere(bm,subdivisions=1,radius=1,matrix=transform)
    for f in bm.faces:
        if f not in old:
            f.material_index=used.index(color)


def finish(name,x,y,h=0):
    mesh=bpy.data.meshes.new(name)
    for m in used: mesh.materials.append(materials[m])
    bm.to_mesh(mesh)
    obj=bpy.data.objects.new(name,mesh)
    obj.location=(x,y,h)
    scene.collection.objects.link(obj)
    used.clear()
    bm.clear()
    return obj

def leaf(a,z,r=.085,w=.07,l=.14,tilt=1,color='leaf'):
    shape(color,(r*cos(a),r*sin(a),z),(w,w*.72,l),tilt,a)

for x in [-.76,.76]: shape('clay',(x,0,.11),(.08,.98,.22),box=True)
for s in (-1,1):
    for i in range(4): shape('rim' if i%2 else 'clay',(-.54+i*.36,s*.45,.11),(.355,.08,.22),box=True)
shape('soil',(0,0,.08),(1.45,.83,.16),box=True)
for i in range(6):
    shape('loam',(-.6+.24*i,0,.159),(.18,.81,.044),box=True)
finish('bed',0,0)
names=['sapling','carrot','cabbage','potato','curry','tomato','onion','beans','coriander','pudina']
for i,name in enumerate(names):
    x,y=(i%5-2)*.8,1+i//5*.85
    if name=='sapling':
        for j in range(3): leaf(j*2.1,.105,.05,.046,.1,.75,'lime' if j else 'leaf')
    elif name in ('carrot','onion'):
        for j in range(7):
            leaf(j*2.4,.2,.06,.021 if name=='onion' else .04,.19,.15+j*.09,'dark' if j%2 else 'leaf')
    elif name=='cabbage':
        for j in range(10): leaf(j*2.4,.115,.12,.115,.16,.77,'lime' if j%2 else 'leaf')
    else:
        h=dict(curry=.77,tomato=.59,beans=.74,coriander=.33,pudina=.37,potato=.36)[name]
        shape('dark',(0,0,h/2),(.026,.026,h*.58))
        if name=='beans':shape('wood',(0,.047,.385),(.036,.04,.77),box=True)
        for j in range(12):
            a=j*2.4
            z=h*(.25+.065*j)
            if name=='curry':
                for k in range(3): leaf(a,z+.03*k,.05+k*.063,.04,.067,1.2,'dark' if j%2 else 'leaf')
            elif name=='coriander':
                leaf(a,z,.076,.022,.123,1.15)
                for k in [-.28,0,.28]:leaf(a+k,z+.056,.158,.046,.061,.87,'lime')
            else: leaf(a,z,.105,.079,.147,1.12,'mint' if name=='pudina' else 'dark' if j%2 else 'leaf')
    finish(name,x,y)
    if name=='sapling': continue
    if name in ('carrot','onion','cabbage'):
        r=dict(carrot=.09,onion=.114,cabbage=.2)[name]
        shape(name,(0,0,r*.62),(r,r,r*1.1))
    elif name=='potato':
        for j in range(3): leaf(j*2.1,.034,.15,.086,.102,1.2,'potato')
    elif name in ('beans','tomato'):
        for j in range(6):
            a=j*2.4
            leaf(a,.22+.064*j,.174,.033 if name=='beans' else .085,.148 if name=='beans' else .087,.18,'lime' if name=='beans' else 'tomato')
    else:
        for j in range(4):
            a=j*1.57
            leaf(a,h,.06,.047,.075,.92,'flower' if name=='coriander' else 'lime')
    finish(name+'_yield',x,y)

bm.free()
bpy.ops.export_scene.gltf(filepath=str(root/'public/assets/models/vegetation/kitchen_garden.glb'),export_cameras=False,export_lights=False)
print('Garden library triangles:',sum(len(p.vertices)-2 for o in scene.objects if o.type=='MESH' for p in o.data.polygons))
cam=scene.camera
cam.data.type='ORTHO'
cam.data.ortho_scale=4.3
cam.location=(.5,-5,5)
cam.rotation_euler=(Vector((0,1,.21))-cam.location).to_track_quat('-Z','Y').to_euler()
scene.render.engine='CYCLES'
scene.cycles.samples=5
scene.render.resolution_x=880
scene.render.resolution_y=570
scene.world.node_tree.nodes.get('Background').inputs[0].default_value=(.89,.87,.72,1)
light=scene.objects['Light']
light.location=(-2,-2,5)
light.data.energy=720
light.data.shadow_soft_size=2
scene.render.filepath=str(root/'art/previews/kitchen_garden.png')
bpy.ops.wm.save_as_mainfile(filepath=str(root/'art/blender/vegetation/kitchen_garden.blend'))
bpy.ops.render.render(write_still=True)
