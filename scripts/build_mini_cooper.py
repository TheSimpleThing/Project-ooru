"""Run Blender -b --factory-startup -P scripts/build_mini_cooper.py"""
import bpy
from math import sin, cos, pi
from mathutils import Vector
from pathlib import Path
root = Path(__file__).resolve().parents[1]
scene = bpy.context.scene
assert not bpy.data.filepath and set(scene.objects.keys()) == {'Camera','Cube','Light'}
bpy.data.objects.remove(scene.objects['Cube'], do_unlink=True)
scene.unit_settings.system='METRIC'
bpy.context.preferences.filepaths.save_version=0

def paint(name, color, metal=0, rough=.48):
    m=bpy.data.materials.new(name)
    m.use_nodes=True
    shader=m.node_tree.nodes.get('Principled BSDF')
    m.diffuse_color=shader.inputs['Base Color'].default_value=(*color,1)
    shader.inputs['Metallic'].default_value=metal
    shader.inputs['Roughness'].default_value=rough
    return m

blue=paint('Midnight blue',(.007,.032,.128),.26,.32)
white=paint('Ivory',(.94,.89,.77))
trim=paint('Graphite',(.022,.027,.034))
black=paint('Rubber',(.009,.012,.017))
glass=paint('Smoked glass',(.048,.12,.16),.22,.23)
chrome=paint('Brushed silver',(.53,.61,.64),.52,.29)
red=paint('Ruby',(.68,.025,.01))
amber=paint('Amber',(.96,.36,.025))
lamp=paint('Headlamp',(.98,.86,.55))
cars=[]
def part(o,name,m,r=0):
    o.name=name
    o.data.materials.append(m)
    if r:
        bevel=o.modifiers.new('Soft edges','BEVEL')
        bevel.width=r
        bevel.segments=2 if r>.015 else 1
        o.modifiers.new('Normals','WEIGHTED_NORMAL')
    cars.append(o)
    return o

def box(name,m,p,size,r=0,rot=(0,0,0)):
    bpy.ops.mesh.primitive_cube_add(size=1,location=p)
    o=bpy.context.object
    o.dimensions=size
    bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
    o.rotation_euler=rot
    return part(o,name,m,r)

def disk(name,m,p,r,d,side=False,bevel=.005):
    bpy.ops.mesh.primitive_cylinder_add(vertices=20,radius=r,depth=d,location=p,
        rotation=(0,pi/2,0) if side else (pi/2,0,0))
    return part(bpy.context.object,name,m,bevel)

def shell(name,m,rows):
    # Rounded horizontal sections, from sill to roof. Front faces -Y.
    verts=[]
    faces=[]
    for h,w,front,rear,r in rows:
        for i,(sx,sy) in enumerate([(1,1),(-1,1),(-1,-1),(1,-1)]):
            for k in range(6):
                a=(i+k/5)*pi/2
                verts.append((sx*(w-r)+r*cos(a),(rear if sy>0 else front)-sy*r+r*sin(a),h))
    for j in range(len(rows)-1):
        for i in range(24):
            a=j*24+i
            b=j*24+(i+1)%24
            faces.append((a,b,b+24,a+24))
    faces.extend([tuple(reversed(range(24))),tuple(range(len(verts)-24,len(verts)))])
    mesh=bpy.data.meshes.new(name)
    mesh.from_pydata(verts,[],faces)
    o=bpy.data.objects.new(name,mesh)
    scene.collection.objects.link(o)
    return part(o,name,m)

shell('Lower valance',trim,[(.15,.73,-1.69,1.65,.24),(.23,.82,-1.77,1.74,.26),(.39,.83,-1.75,1.73,.25)])
shell('Cooper body',blue,[(.25,.81,-1.74,1.72,.22),(.37,.834,-1.76,1.75,.23),(.68,.835,-1.735,1.74,.23),(.8,.81,-1.64,1.73,.26),(.91,.78,-.94,1.69,.19)])
shell('Beltline',chrome,[(.897,.789,-.983,1.704,.18),(.927,.787,-.93,1.697,.18)])
shell('Wraparound windows',glass,[(.927,.778,-.92,1.69,.185),(1.36,.682,-.55,1.55,.24)])
shell('Roof seal',black,[(1.336,.704,-.589,1.58,.25),(1.38,.713,-.604,1.61,.25)])
shell('Contrast roof',white,[(1.376,.73,-.62,1.63,.26),(1.425,.715,-.59,1.61,.26),(1.466,.59,-.47,1.46,.24)])
for s in (-1,1):
    for y,a,width in [(-.56,-.69,.09),(.59,0,.09),(1.38,.28,.14)]:
        box('Window pillar',black,(s*.725,y,1.138),(.035,width,.45/cos(a)),.012,(a,-s*.217,0))
    box('Door seam',trim,(s*.834,.59,.572),(.005,.009,.62))
    box('Handle',chrome,(s*.833,.43,.768),(.035,.167,.034),.015)
    box('Mirror stalk',trim,(s*.84,-.547,.965),(.17,.06,.053),.02)
    box('Mirror cap',white,(s*.925,-.55,1.018),(.18,.135,.126),.053)
    box('Mirror',glass,(s*.925,-.482,1.018),(.14,.01,.086),.004)
    box('Side indicator',amber,(s*.836,-.77,.69),(.022,.105,.04),.01)
    for y in (-1.158,1.156):
        disk('Arch',trim,(s*.81,y,.351),.368,.105,True,.02)
        disk('Tyre',black,(s*.836,y,.318),.318,.16,True,.034)
        disk('Alloy rim',chrome,(s*.91,y,.318),.215,.026,True)
        disk('Brake',trim,(s*.924,y,.318),.185,.012,True)
        for i in range(8):
            a=i*pi/4
            box('Spoke',chrome,(s*.935,y+.117*sin(a),.318+.117*cos(a)),(.018,.041,.152),0,(-a,0,0))
        disk('Hub',chrome,(s*.944,y,.318),.069,.025,True)
        disk('Hub centre',black,(s*.959,y,.318),.038,.009,True,0)
    for m,y,r in [(chrome,-1.655,.164),(trim,-1.69,.144),(lamp,-1.705,.118),(white,-1.718,.086)]:
        disk('Round headlight',m,(s*.578,y,.677),r,.065).rotation_euler.x=1.26
    disk('Fog lamp',chrome,(s*.592,-1.739,.345),.073,.036)
    disk('Fog lens',white,(s*.592,-1.762,.345),.052,.016)
    box('Rear bezel',chrome,(s*.622,1.713,.65),(.19,.089,.332),.042)
    box('Tail light',red,(s*.622,1.747,.65),(.154,.052,.291),.025)
    box('Reverse lamp',white,(s*.622,1.777,.645),(.116,.014,.035),.006)
box('Grille surround',chrome,(0,-1.731,.54),(.884,.09,.398),.044)
box('Intake',black,(0,-1.747,.54),(.84,.084,.351),.04)
for i in range(5):
    box('Grille slat',chrome,(0,-1.792,.432+i*.056),(.754,.009,.013))
font=bpy.data.fonts.load('/System/Library/Fonts/Supplemental/Arial Bold.ttf')
for s in (-1,1):
    h=.415 if s<0 else .556
    y=-1.808 if s<0 else 1.775
    box('Plate frame',trim,(0,y,h),(.57,.036,.142),.012)
    box('Registration',white,(0,y+s*.02,h),(.545,.009,.118),.004)
    bpy.ops.object.text_add(location=(0,y+s*.026,h),rotation=(pi/2,0,pi if s>0 else 0))
    o=bpy.context.object
    o.data.body='TN28JA2150'
    o.data.font=font
    o.data.align_x=o.data.align_y='CENTER'
    o.data.resolution_u=4
    bpy.context.view_layer.update()
    o.scale=(.499/o.dimensions.x,.082/o.dimensions.y,1)
    bpy.ops.object.convert(target='MESH')
    part(bpy.context.object,'TN28JA2150',black)
    y=-1.655 if s<0 else 1.735
    box('Wings',chrome,(0,y,.784),(.202,.035,.026),.009)
    disk('Badge',trim,(0,y+s*.021,.784),.043,.023)
    disk('Centre',chrome,(0,y+s*.035,.784),.023,.01)
bpy.ops.object.select_all(action='DESELECT')
for o in cars: o.select_set(True)
bpy.context.view_layer.objects.active=cars[0]
bpy.ops.object.convert(target='MESH')
bpy.ops.object.join()
o=bpy.context.object
o.name='Mini Cooper | TN28JA2150'
print('Triangles',sum(len(p.vertices)-2 for p in o.data.polygons))
bpy.ops.export_scene.gltf(filepath=str(root/'public/assets/models/vehicles/mini_cooper.glb'),use_selection=True,export_yup=True)
cam=scene.camera
cam.data.type='ORTHO'
cam.data.ortho_scale=5.25
cam.location=(4,-7,3.3)
cam.rotation_euler=(Vector((0,0,.68))-cam.location).to_track_quat('-Z','Y').to_euler()
scene.render.engine='CYCLES'
scene.cycles.samples=5
scene.render.resolution_x=850
scene.render.resolution_y=560
scene.world.node_tree.nodes.get('Background').inputs[0].default_value=(.85,.88,.94,1)
scene.world.node_tree.nodes.get('Background').inputs[1].default_value=.85
light=scene.objects['Light']
light.location=(-3,-4,6)
light.data.energy=1450
light.data.shadow_soft_size=3
scene.render.filepath=str(root/'art/previews/mini_cooper.png')
bpy.ops.wm.save_as_mainfile(filepath=str(root/'art/blender/vehicles/mini_cooper.blend'))
bpy.ops.render.render(write_still=True)
