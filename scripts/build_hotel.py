"""Build the modular, metre-scale Hotel Kaveri dining props in a clean Blender session."""
import bpy
from math import sin,cos,tau
from mathutils import Vector
from pathlib import Path
root=Path(__file__).resolve().parents[1]
scene=bpy.context.scene
assert sorted(o.name for o in scene.objects)==['Camera','Cube','Light']
bpy.data.objects.remove(scene.objects['Cube'],do_unlink=True)
scene.name='Mohanur · Hotel Kaveri'
scene.unit_settings.system='METRIC'
cam=scene.camera
cam.data.type='ORTHO'
cam.data.ortho_scale=8.8
cam.location=(3,-10,9)
cam.rotation_euler=(Vector((0,0,.63))-cam.location).to_track_quat('-Z','Y').to_euler()
scene.render.engine='BLENDER_WORKBENCH'
scene.display.shading.color_type='VERTEX'
scene.display.shading.show_cavity=True
scene.render.resolution_x,scene.render.resolution_y=1100,770
mat=bpy.data.materials.new('Enamel and brushed steel')
mat.use_nodes=True
bs=mat.node_tree.nodes.get('Principled BSDF')
bs.inputs['Roughness'].default_value=.91
attr=mat.node_tree.nodes.new('ShaderNodeVertexColor')
attr.layer_name='Fabric'
mat.node_tree.links.new(attr.outputs[0],bs.inputs[0])
def rings(col,x,y,levels,n=8):
    a=len(vertices)
    for h,w,d in levels:
        for j in range(n):
            t=(j+.5)*tau/n
            vertices.append((x+w*cos(t),y+d*sin(t),h))
            colors.append(tuple((k/255)**2.2 for k in bytes.fromhex(col))+(1,))
    faces.append(tuple(reversed(range(a,a+n))))
    for k in range(len(levels)-1):
        b=a+k*n
        for j in range(n):
            i=(j+1)%n
            faces.append((b+j,b+i,b+n+i,b+n+j))
    faces.append(tuple(range(len(vertices)-n,len(vertices))))
def box(col,x,y,h,w,d,t):
    rings(col,x,y,[(h-t/2,w*.7071,d*.7071),(h+t/2,w*.7071,d*.7071)],4)
def finish(name,x,y,z=0):
    geo=bpy.data.meshes.new(name)
    geo.from_pydata(vertices,[],faces)
    layer=geo.color_attributes.new(name='Fabric',type='BYTE_COLOR',domain='POINT')
    for a,v in zip(layer.data,colors):a.color=v
    geo.materials.append(mat)
    ob=bpy.data.objects.new(name,geo)
    scene.collection.objects.link(ob)
    ob.location=(x,y,z)
    vertices.clear();faces.clear();colors.clear()
def save(name):
    print('Triangles',sum(len(p.vertices)-2 for o in scene.objects if o.type=='MESH' for p in o.data.polygons))
    scene.render.filepath=str(root/'art/previews'/name)+'.png'
    bpy.ops.render.render(write_still=True)
    bpy.ops.wm.save_as_mainfile(filepath=str(root/'art/blender/props'/(name+'.blend')))
vertices,faces,colors=[],[],[]
steel,iron,white,teal,red,blue='b9c7c3 39434a f9eed6 287e79 bc5036 4c9cba'.split()
for i,h in enumerate([.78,1.08]):
    box(steel,0,0,h-.04,1.2,.76,.08)
    for a in [-1,1]:
        for k in [-1,1]: box(iron,.5*a,.3*k,h/2,.058,.058,h-.06)
    box(white,0,0,h-.006,1.175,.736,.019)
    for a in [-1,1]:
        box(teal,0,.38*a,h-.055,1.21,.012,.036)
        box(iron,.5*a,0,.21,.038,.62,.042)
    rings(steel,.49,.26,[(h,.048,.048),(h+.135,.065,.065)],10)
    rings(iron,.49,.26,[(h+.135,.054,.054),(h+.139,.054,.054)],10)
    finish(['Dining','Standing'][i],-1.8+2.2*i,0)
box(teal,0,0,.44,.44,.45,.08)
for a in [-1,1]:
    for k in [-1,1]:box(iron,.18*a,.18*k,.22,.04,.04,.44)
    box(iron,.18*a,-.18,.65,.04,.04,.5)
box(teal,0,-.18,.8,.44,.055,.2)
box('6ab6a0',0,-.212,.8,.36,.015,.047)
finish('Chair',-1.8,-.69)
box(teal,0,0,.39,.54,.54,.78)
rings(white,0,0,[(.78,.235,.235),(1.02,.235,.235)],16)
rings(blue,0,0,[(1.02,.1,.1),(1.16,.22,.22),(1.52,.22,.22),(1.56,.19,.19)],16)
for h in [1.19,1.45,1.51]:rings('80c4d2',0,0,[(h,.229,.229),(h+.03,.229,.229)],16)
rings(white,0,0,[(1.26,.224,.224),(1.38,.224,.224)],16)
box(white,0,-.275,.91,.067,.18,.062)
box(red,0,-.34,.972,.076,.045,.09)
box(steel,0,-.34,.86,.044,.056,.056)
box(white,0,-.32,.73,.33,.23,.035)
finish('WaterCan',-3,1.25)
box(iron,0,0,.1,1.12,.9,.2)
def round_food(x,y,h,r,col):
    rings(col,x,y,[(h,r,r),(h+.02,r*.96,r*.96)],12)
    rings('dc9141',x,y,[(h+.02,r*.65,r*.65),(h+.022,r*.65,r*.65)],10)
for i in range(3):
    for j in range(2):round_food((i-1)*.36,j*.42-.21,.202,.166,white)
box(steel,.33,-.37,.238,.38,.042,.018)
box(steel,.125,-.37,.24,.125,.132,.015)
finish('DosaTawa',-.7,1.8)
rings(iron,0,0,[(0,.42,.42),(.2,.42,.42)],20)
for i in range(8):
    t=i*tau/8
    round_food(.285*cos(t),.285*sin(t),.201,.1,[white,'f5be6f'][i%2])
round_food(0,0,.201,.146,'e7aa5a')
finish('BarottaTawa',.65,1.8)
for i,name in enumerate(['PlainDosa','MasalaDosa','Barotta','Idli','Poori']):
    rings(steel,0,0,[(0,.23,.18),(.022,.254,.202)],20)
    rings('6e983c',0,0,[(.023,.238,.186),(.025,.238,.186)],16)
    for j,col in enumerate(([white,'c46727'],[white,'c46727'],['a04d26'],[white,'c46727'],['edb629'])[i]):
        y=(j-.45)*.12
        rings(steel,.158,y,[(.025,.042,.042),(.091,.053,.053)],10)
        rings(col,.158,y,[(.092,.045,.045),(.095,.045,.045)],10)
    if i<=1:
        for j in range(2-i):
            y=0 if i else .054-j*.108
            box('da8939',-.046,y,.069,.284,.096,.08)
            box('f4bd65',-.046,y+.01,.111,.287,.063,.01)
            if i:box('efaf18',.098,y,.069,.02,.073,.041)
    elif i==2:
        for j in range(3):round_food(-.04,0,.026+.024*j,.137,'f3c682')
    else:
        for j in range(2 if i==3 else 3):
            x,y=([(-.118,0),(.036,0)] if i==3 else [(-.098,.07),(-.098,-.07),(.029,0)])[j]
            rings(white if i==3 else 'e7a443',x,y,[(.026,.077,.077),(.057,.077,.077),(.087,.05,.05)],12)
    finish(name,-2.3+i*.65,-1.82)
for i,name in enumerate(['Coffee','Tea','Water']):
    rings(steel,0,0,[(0,.078,.078),(.021,.093,.093)],14)
    rings('d9dbcd',0,0,[(.022,.047,.047),(.158,.066,.066)],14)
    rings(['834622','c17b38','82c4d4'][i],0,0,[(.158,.059,.059),(.16,.059,.059)],14)
    finish(name,1.26+i*.32,-1.82)
save('hotel_kaveri')
for ob in scene.objects:
    if ob.type=='MESH':ob.location=(0,0,0)
bpy.ops.export_scene.gltf(filepath=str(root/'public/assets/models/props/hotel_kaveri.glb'),export_format='GLB',export_yup=True,export_cameras=False,export_lights=False,export_vertex_color='ACTIVE')
