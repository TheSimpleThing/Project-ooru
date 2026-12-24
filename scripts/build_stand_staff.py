"""Build the modular, metre-scale bus stand cast in a clean Blender session."""
import bpy
from math import sin,cos,tau
from mathutils import Vector
from pathlib import Path
root=Path(__file__).resolve().parents[1]
scene=bpy.context.scene
assert sorted(o.name for o in scene.objects)==['Camera','Cube','Light']
bpy.data.objects.remove(scene.objects['Cube'],do_unlink=True)
scene.name='Mohanur · bus stand staff'
scene.unit_settings.system='METRIC'
cam=scene.camera
cam.data.type='ORTHO'
cam.data.ortho_scale=11
cam.location=(2,-12,4)
cam.rotation_euler=(Vector((0,0,.93))-cam.location).to_track_quat('-Z','Y').to_euler()
scene.render.engine='BLENDER_WORKBENCH'
scene.display.shading.color_type='VERTEX'
scene.display.shading.show_cavity=True
scene.render.resolution_x,scene.render.resolution_y=1100,340
mat=bpy.data.materials.new('Hand painted cotton')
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
def finish(name):
    geo=bpy.data.meshes.new(name)
    geo.from_pydata(vertices,[],faces)
    layer=geo.color_attributes.new(name='Fabric',type='BYTE_COLOR',domain='POINT')
    for a,v in zip(layer.data,colors):a.color=v
    geo.materials.append(mat)
    ob=bpy.data.objects.new(name,geo)
    scene.collection.objects.link(ob)
    ob.location.x=index-4.5
def save(name):
    print('Triangles',sum(len(p.vertices)-2 for o in scene.objects if o.type=='MESH' for p in o.data.polygons))
    scene.render.filepath=str(root/'art/previews'/name)+'.png'
    bpy.ops.render.render(write_still=True)
    bpy.ops.wm.save_as_mainfile(filepath=str(root/'art/blender/characters'/(name+'.blend')))
dark,skin,cream,khaki,teal,red,gold='302832 ab6040 ffeeca c89861 248883 c94d49 f5ae39'.split()
for index,(role,shirt) in enumerate(zip(['Driver','Conductor','Vendor','Florist','Proprietor','Cook','Kitchen','Attendant','Cleaner','Auto'],[khaki,khaki,teal,red,cream,cream,teal,'82abc3','589880',khaki])):
    vertices,faces,colors=[],[],[]
    sari=role in ['Florist','Kitchen']
    for side in [-1,1]:
        x=side*.109
        box(dark,x,-.035,.059,.163,.29,.118)
        rings('67504a' if index<2 else '374758',x,0,[(.1,.085,.106),(.91,.116,.131)],6)
        rings(skin,side*.263,-.019,[(.78,.058,.062),(1.27,.071,.078)],6)
        rings(shirt,side*.248,0,[(1.12,.087,.091),(1.34,.083,.105),(1.4,.052,.078)],6)
    rings(shirt,0,0,[(.8,.23,.157),(1.04,.209,.142),(1.35,.253,.16),(1.43,.145,.114)])
    rings(skin,0,0,[(1.38,.085,.08),(1.49,.092,.094),(1.54,.154,.152),(1.73,.153,.154),(1.8,.087,.09)])
    rings(dark,0,.007,[(1.68,.165,.168),(1.77,.148,.157),(1.82,.086,.096)])
    if sari:rings(shirt,0,0,[(.09,.247,.182),(.95,.213,.16)])
    for side in [-1,1]:
        box(dark,side*.061,-.144,1.611,.027,.018,.033)
        box(skin,side*.151,0,1.589,.039,.057,.073)
    if sari:
        rings(gold,0,0,[(.12,.248,.186),(.16,.247,.186)])
        rings(dark,0,.153,[(1.47,.065,.073),(1.57,.108,.11),(1.66,.079,.08)])
        box(gold,0,-.149,1.66,.022,.015,.022)
        for side in [-1,1]:
            box(gold,side*.154,-.029,1.544,.034,.036,.05)
            rings(gold,side*.263,-.019,[(.856,.065,.069),(.879,.065,.069)],6)
    else:
        box(dark,0,-.145,1.537,.119,.026,.029)
        box(cream if role!='Cook' else teal,.11,-.15,1.24,.095,.018,.069)
    if role in ['Conductor','Florist','Kitchen']:
        start=len(vertices)
        box(gold if sari else dark,0,-.158,1.14,.075,.024,.67)
        for k in range(start,len(vertices)):
            x,y,h=vertices[k]
            vertices[k]=(x+.59*(h-1.14),y,h)
    if role=='Conductor':
        box('593831',-.16,-.186,.87,.247,.115,.22)
        box('905733',-.16,-.251,.909,.246,.018,.103)
        box(gold,-.16,-.266,.878,.046,.014,.036)
    if role=='Driver':
        rings('886442',0,0,[(1.736,.176,.185),(1.827,.162,.176)])
        box('664338',0,-.156,1.739,.264,.17,.025)
    if role in ['Vendor','Auto','Proprietor']:
        rings(cream if role!='Auto' else red,-.17,-.148,[(1,.056,.034),(1.38,.067,.068)],6)
    if role in ['Cook','Kitchen']:
        box('93473a',0,-.164,.9,.385,.036,.616)
        box(cream,0,-.184,1.001,.385,.014,.052)
    if role=='Cook':
        rings(cream,0,0,[(1.685,.176,.176),(1.794,.16,.168),(1.868,.19,.198)])
    if role=='Cleaner':
        box('a77242',.28,-.109,.804,.037,.039,1.32)
        box('e4a85c',.28,-.109,.091,.36,.13,.182)
        box(teal,.28,-.109,.188,.372,.139,.05)
    finish(role)
save('stand_staff')
# The editable line-up is spaced for review. Export separate reusable meshes at ground origin.
for ob in scene.objects:
    if ob.type=='MESH':ob.location.x=0
bpy.ops.export_scene.gltf(filepath=str(root/'public/assets/models/characters/stand_staff.glb'),export_format='GLB',export_yup=True,export_cameras=False,export_lights=False,export_vertex_color='ACTIVE')
