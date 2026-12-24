"""Blender -b --factory-startup -P scripts/build_neighbours.py"""
import bpy,bmesh,random
from math import sin,cos,pi
from mathutils import Vector, Matrix, Euler
from pathlib import Path

root=Path(__file__).resolve().parents[1]
scene=bpy.context.scene
assert not bpy.data.filepath and set(scene.objects.keys())=={'Cube','Camera','Light'}
bpy.data.objects.remove(scene.objects['Cube'],do_unlink=True)
bpy.context.preferences.filepaths.save_version=0
scene.unit_settings.system='METRIC'
rand=random.Random(42)
palette=dict(cream='fff0cd',white='fbf8e9',peach='e99a7e',coral='bb5942',mint='90c6a1',jade='32695b',
 mango='f7c766',gold='ca733b',blue='7096ae',slate='324965',black='202c33',glass='42717e',
 soil='b39478',tile='dfc5a1',grass='96b66d',leaf='5a904b',deep='347356',lime='baca65',
 rose='eb6562',clay='b95936',wood='925137',teak='603625',chrome='b6c9cd',red='853442',
 fur='b56532',tan='e9aa60',yellow='ffdc68',terracotta='d47447')
def linear(h):
    return tuple((int(h[i:i+2],16)/255)**2.2 for i in (0,2,4))+(1,)
paint=bpy.data.materials.new('Painted masonry')
paint.use_nodes=True
nt=paint.node_tree
color=nt.nodes.new('ShaderNodeVertexColor')
color.layer_name='Color'
nt.links.new(color.outputs[0],nt.nodes.get('Principled BSDF').inputs[0])
nt.nodes.get('Principled BSDF').inputs['Roughness'].default_value=.74
verts,faces,colors=[],[],[]
def part(col,x,z,h,size,angle=(0,0,0),kind='box',bev=0):
    bm=bmesh.new()
    if kind=='box':
        bmesh.ops.create_cube(bm,size=1)
    elif kind=='ball':
        bmesh.ops.create_icosphere(bm,subdivisions=1,radius=1)
    elif kind=='tube':
        bmesh.ops.create_cone(bm,cap_ends=True,cap_tris=False,segments=12,radius1=1,radius2=1,depth=1)
    bm.transform(Matrix.Diagonal((*size,1)))
    if bev: bmesh.ops.bevel(bm,geom=list(bm.edges),offset=bev,segments=1,affect='EDGES')
    bm.transform(Matrix.Translation((x,-z,h)) @ Euler(angle).to_matrix().to_4x4())
    bm.verts.index_update()
    start=len(verts)
    verts.extend(tuple(v.co) for v in bm.verts)
    colors.extend([linear(palette[col])]*len(bm.verts))
    faces.extend([start+v.index for v in f.verts] for f in bm.faces)
    bm.free()
def box(c,x,z,h,w,d,t,b=0,a=0):part(c,x,z,h,(w,d,t),(a,0,0),bev=b)
def ball(c,x,z,h,w,d,t,a=0):part(c,x,z,h,(w,d,t),(0,a,0),'ball')
def tube(c,x,z,h,r,t,wheel=False):part(c,x,z,h,(r,r,t),(0,pi/2 if wheel else 0,0),'tube')
def finish(name,x,z=0,h=0):
    mesh=bpy.data.meshes.new(name)
    mesh.from_pydata(verts,[],faces)
    mesh.materials.append(paint)
    layer=mesh.color_attributes.new(name='Color',type='FLOAT_COLOR',domain='POINT')
    layer.data.foreach_set('color',[v for color in colors for v in color])
    ob=bpy.data.objects.new(name,mesh)
    scene.collection.objects.link(ob)
    ob.location=(x,-z,h)
    verts.clear();faces.clear();colors.clear()
    return ob

def pot(x,z,h,s=1):
    tube('clay',x,z,h+.19*s,.225*s,.37*s)
    tube('terracotta',x,z,h+.35*s,.26*s,.09*s)
    for j in range(6):
        a=j*2.4
        xx=x+.18*s*sin(a);zz=z+.16*s*cos(a)
        ball(['leaf','deep','lime'][j%3],xx,zz,h+.53*s,.134*s,.13*s,(.27+.06*cos(a))*s,sin(a)*.72)
        if j%2==0:ball(['rose','cream','mango'][j//2],xx,zz,h+.8*s,.092*s,.089*s,.09*s)

def tree(x,z,s):
    tube('wood',x,z,1.46*s,.145*s,2.9*s)
    for i in range(13):
        a=i*2.4
        ball(['deep','leaf','leaf','lime'][i%4],x+.79*s*sin(a),z+.8*s*cos(a),(2.77+i*.093)*s,.88*s,.8*s,.87*s)

def window(x,z,h,w,accent):
    box('cream',x,z+.035,h,w+.22,.15,1.62,.035)
    box('teak',x,z+.13,h,w,.08,1.42)
    box('glass',x,z+.175,h,w-.12,.04,1.29)
    for i in [-1,0,1]:box('wood',x+i*w/4,z+.205,h,.045,.05,1.35)
    for y in [-.27,.24]:box('black',x,z+.222,h+y,w,.03,.025)
    box(accent,x,z+.22,h+.86,w+.49,.65,.13,.025)
    box('cream',x,z+.15,h-.82,w+.31,.36,.1,.02)

def storey(x,z,y,w,depth,color,accent):
    box(color,x,z-depth/2,y+1.59,w,depth,3.18,.055)
    box(accent,x,z-depth/2,y+.16,w+.1,depth+.09,.32,.035)
    box('cream',x,z-depth/2,y+3.12,w+.43,depth+.46,.24,.035)
    box(accent,x,z-depth/2,y+3.28,w+.54,depth+.56,.12,.022)
    box('tile',x,z-depth/2,y+3.36,w+.12,depth+.12,.08)
    for side in [-1,1]:
        box('cream',x+side*(w/2-.12),z+.02,y+1.64,.21,.15,2.81)
        for i in [-1,1]:
            xx=x+side*(w/2+.025)
            zz=z-depth*.5+1.64*i
            box('cream',xx,zz,y+1.69,.12,1.65,1.59)
            box('glass',xx+side*.07,zz,y+1.69,.07,1.44,1.41)
            box('wood',xx+side*.12,zz,y+1.69,.045,.08,1.41)
            box(accent,xx+side*.13,zz,y+2.55,.49,1.97,.12)
    for i in [-1,1]:window(x+i*w*.305,z,y+1.62,min(1.78,w*.22),accent)
    box('cream',x,z+.05,y+1.39,1.51,.19,2.72,.027)
    box('teak',x,z+.17,y+1.39,1.29,.13,2.52)
    for i in [-1,1]:
        for j in range(3):box('wood',x+i*.286,z+.246,y+.66+.71*j,.5,.04,.61,.017)
    tube('yellow',x+.13,z+.303,y+1.33,.042,.23)

def balustrade(x,z,y,w,accent):
    box('cream',x,z,y+.1,w,.18,.2)
    for j in range(1,int(w/.23)):
        box(accent,x-w/2+j*w/int(w/.23),z,y+.48,.06,.085,.74)
    box(accent,x,z,y+.9,w+.08,.2,.11,.022)
    for i in [-1,1]:box('cream',x+i*w*.5,z,y+.49,.2,.21,1,.02)

def compound(w,accent,door,opening):
    box('grass',0,1.5,.03,w,13.42,.11)
    box('tile',door,4.8,.1,opening,6.85,.08)
    for s in [-1,1]:
        box('cream',s*(w/2-.09),1.5,.61,.18,13.43,1.16)
        box(accent,s*(w/2-.09),1.5,1.23,.23,13.48,.1)
        edge=s*(w/2-.09)
        gate=door+s*opening/2
        span=abs(edge-gate)
        middle=(edge+gate)/2
        box('cream',middle,8.13,.46,span,.19,.87)
        box(accent,middle,8.13,.91,span,.24,.09)
        for xx in [edge,gate]:
            box(accent,xx,8.13,.78,.32,.32,1.5,.025)
            box('cream',xx,8.13,1.55,.4,.42,.12,.025)
            ball('yellow',xx,8.13,1.73,.126,.12,.134)
    box('cream',0,-5.1,.58,w,.2,1.15)
    for i in range(int(opening/.18)):
        xx=door-opening/2+.09+i*.18
        box('black',xx,8.13,.68,.045,.049,1.19)
    for h in [.17,1.15]:box('black',door,8.13,h,opening,.07,.07)

def porch(z,w,accent):
    box('cream',0,z+.82,.25,w,1.67,.3,.04)
    box('tile',0,z+1.84,.179,2.1,.43,.17,.03)
    for s in [-1,1]:
        x=s*(w/2-.22)
        box('cream',x,z+1.45,1.75,.23,.25,2.89,.024)
        for h in [.53,2.89]:box(accent,x,z+1.45,h,.34,.35,.21,.025)
    box(accent,0,z+.78,3.15,w+.29,1.99,.21,.035)

def pitched(z,w,d,h):
    for side in [-1,1]:
        a=side*.37
        box('clay',0,z+side*d*.25,h,w,d*.54,.19,.03,a)
        for i in range(int(w/.24)):
            box('terracotta',-w/2+.12+i*.24,z+side*d*.25,h+.098,.054,d*.54,.057,.014,a)
    box('coral',0,z,h+d*.096+.09,w+.12,.27,.22,.052)

compound(11.4,'coral',0,3.2)
storey(0,2,.18,9,6.6,'peach','coral')
storey(-.46,1.78,3.58,7.87,6.27,'peach','coral')
porch(2,7.74,'coral')
box('cream',0,2.72,3.53,8.2,2.22,.26,.05)
balustrade(0,3.73,3.64,7.94,'coral')
box('cream',-.46,2.18,6.78,8.41,1.64,.24,.04)
for i in range(5):pot(-3.38+1.66*i,3.26,3.67,.74)
for i in [-1,1]:
    tree(i*4.52,5.81,.89)
    for j in range(3):pot(i*(2.06+j*.59),7.39,.1,.89)
finish('Apricot_duplex',-25.45)

compound(9.86,'jade',0,2.34)
storey(0,2.47,.17,7.19,6.46,'mint','jade')
porch(2.46,5.14,'jade')
pitched(-.76,7.98,7.09,4.12)
for side in [-1,1]:
    tree(side*3.42,4.1,1.11)
    tree(side*3.65,-2.38,1.26)
    for i in range(9):
        ball('deep' if i%2 else 'leaf',side*(1.76+i*.316),7.46,.48,.434,.48,.55)
        for j in range(3):
            ball(['rose','cream','mango'][(i+j)%3],side*(1.76+i*.316),7.51+j*.09,.87+rand.random()*.2,.117,.12,.122)
    for i in range(4):
        pot(side*1.58,4.54+i*.716,.11,1)
        pot(side*(2.36+i*.61),6.33,.11,1.13)
    for i in range(5):
        pot(side*(1.8+i*.59),5.41,.11,.85)
finish('Mint_garden',-14.18)

compound(9.67,'gold',1.37,3.4)
storey(0,2.49,.18,7.47,6.34,'mango','gold')
porch(2.5,3.55,'gold')
balustrade(0,2.43,3.58,7.38,'gold')
tube('slate',-2.39,-2.58,4.34,.78,1.53)
for h in [3.74,4.42,5.08]:tube('black',-2.39,-2.58,h,.806,.085)
for i in range(3):pot(1.37+.71*i,1.92,3.58,.88)
tree(-3.36,5.33,.93)
box('terracotta',-.79,5.44,.58,1.33,1.48,1)
box('teak',-.79,6.193,.48,.67,.022,.78)
for s in [-1,1]:part('coral',-.79+s*.36,5.44,1.27,(.96,1.72,.134),(0,s*.53,0))
tube('red',2.41,6.95,.184,.21,.16)
tube('glass',2.41,6.95,.273,.188,.018)
finish('Marigold_house',14)

# Indie dog with separate head and tail pivots.
ball('fur',0,0,.59,.262,.476,.274)
ball('cream',0,.275,.576,.205,.181,.255)
for x in [-.14,.14]:
    for z in [-.248,.239]:
        tube('tan',x,z,.299,.078,.445)
        ball('cream',x,z+.035,.08,.102,.133,.067)
tube('red',0,.32,.818,.226,.108)
finish('Indie',15.38,6.85,.14)
ball('tan',0,.057,.164,.272,.286,.265)
ball('cream',0,.281,.093,.16,.191,.122)
ball('black',0,.446,.136,.081,.069,.059)
ball('rose',0,.352,.005,.062,.074,.097)
for s in [-1,1]:
    ball('fur',s*.224,.015,.292,.101,.134,.227,s*.4)
    ball('black',s*.117,.285,.23,.042,.041,.051)
    ball('cream',s*.111,.316,.249,.013,.012,.015)
finish('Indie_head',15.38,7.16,.957)
ball('tan',0,-.176,.16,.073,.079,.274,0)
ball('cream',0,-.176,.384,.079,.082,.123)
ball('fur',0,-.095,.032,.087,.175,.091)
finish('Indie_tail',15.38,6.5,.79)

compound(11.9,'slate',.84,6.87)
storey(0,1.42,.19,9.78,6.1,'blue','slate')
box('slate',-2.99,1.83,2.18,3.19,.37,4.09,.07)
window(-2.99,2.04,1.98,2.22,'cream')
for j in range(5):box('wood',-4.23+j*.57,2.06,3.58,.19,.13,.83)
box('cream',1.22,2.3,3.39,7.19,2,.24,.042)
for s in [-1,1]:
    box('slate',s*4.79,-1.64,3.89,.18,6.14,.71)
    tree(s*5.15,4.95,.78)
box('slate',0,-4.63,3.89,9.61,.16,.71)
for j in range(6):pot(-4.69+j*.55,3.16,.1,.9)
finish('Monsoon_villa',25.36)

for i,col in enumerate(['white','red']):
    # Sedan and taller crossover with paired upright grilles and split lamps.
    box('black',0,0,.349,1.84,4.39,.308,.11)
    box(col,0,0,.682,1.94,4.46,.764,.181)
    # Taper the pillars and slope the windscreen into the bonnet.
    base=len(verts)
    for h,w,front,rear in [(1.015,.914,1.29,-1.64-i*.38),(1.59+i*.25,.775,.818+i*.25,-1.30-i*.25)]:
        for side,z in [(1,front),(1,rear),(-1,rear),(-1,front)]:
            verts.append((side*w,-z,h))
            colors.append(linear(palette['glass']))
    for k in range(4):
        a,b=base+k,base+(k+1)%4
        faces.append([a,b,b+4,a+4])
    box(col,0,-.24,1.62+i*.25,1.58,2.14+i*.5,.134,.062)
    for s in [-1,1]:
        part('black',s*.852,-.24,1.30+i*.121,(.058,.143,.59+i*.25),(0,-s*.19,0))
        box(col,s*.989,.64,1.14,.251,.214,.156,.061)
        for z in [-1.443,1.45]:
            tube('black',s*.928,z,.35,.35,.203,True)
            tube('chrome',s*1.03,z,.35,.241,.021,True)
            tube('slate',s*1.046,z,.35,.179,.017,True)
            for j in range(5):
                part('chrome',s*1.059,z,.35,(.02,.044,.383),(j*pi/5,0,0))
        box('chrome',s*.212,2.224,.696,.417,.093,.431,.044)
        box('black',s*.212,2.272,.696,.354,.04,.367,.017)
        for j in range(5):box('slate',s*(.08+j*.067),2.299,.696,.021,.012,.313)
        box('black',s*.655,2.198,.803,.461,.104,.208,.047)
        for j in [.55,.75]:box('cream',s*j,2.256,.797,.161,.023,.083,.011)
        box('rose',s*.68,-2.208,.764,.386,.075,.13,.034)
    box('cream',0,2.251,.382,.53,.06,.14)
    box('blue',0,2.221,.978,.093,.061,.071)
    finish(['Pearl_sedan','Garnet_SUV'][i],24.74+i*2.98,5.03,.15)

# Painted property notices with raised ivory lettering, linked across all four lots.
for s in [-1,1]:box('wood',s*.729,0,.819,.09,.082,1.63)
box('teak',0,0,1.405,2.22,.108,1.0,.032)
box('cream',0,.061,1.405,2.14,.025,.93)
box('coral',0,.083,1.58,2.063,.022,.49)
font=bpy.data.fonts.load('/System/Library/Fonts/Supplemental/Arial Bold.ttf')
for text,w,h,height,col in [('UNDER',1.19,.298,1.58,'white'),('DEVELOPMENT',1.988,.21,1.157,'black')]:
    bpy.ops.object.text_add()
    ob=bpy.context.object
    ob.data.body=text
    ob.data.font=font
    ob.data.resolution_u=3
    ob.data.align_x=ob.data.align_y='CENTER'
    bpy.ops.object.convert(target='MESH')
    xmin,ymin=[min(v.co[j] for v in ob.data.vertices) for j in range(2)]
    first=len(verts)
    for v in ob.data.vertices:
        verts.append((w*((v.co.x-xmin)/ob.dimensions.x-.5),-.104,height+h*((v.co.y-ymin)/ob.dimensions.y-.5)))
        colors.append(linear(palette[col]))
    faces.extend([first+j for j in p.vertices] for p in ob.data.polygons)
    bpy.data.objects.remove(ob,do_unlink=True)
sign=finish('Notice_duplex',-28.82,8.46)
for name,x in [('garden',-16.99),('pet',11.37),('villa',21.52)]:
    board=sign.copy()
    board.name='Notice_'+name
    board.location.x=x
    scene.collection.objects.link(board)
bpy.ops.export_scene.gltf(filepath=str(root/'public/assets/models/houses/neighbours.glb'),export_cameras=False,export_lights=False)
print('Triangle count',sum(len(p.vertices)-2 for o in scene.objects if o.type=='MESH' for p in o.data.polygons))
cam=scene.camera
cam.data.type='ORTHO'
scene.render.engine='CYCLES'
scene.cycles.samples=4
scene.render.resolution_x=1024
scene.render.resolution_y=555
scene.world.node_tree.nodes.get('Background').inputs[0].default_value=(.88,.87,.8,1)
light=scene.objects['Light']
light.data.type='SUN'
light.data.energy=2.1
light.rotation_euler=(.51,-.41,-.23)
def view(cx):
    cam.data.ortho_scale=25.1
    cam.location=(cx+4,-27,13)
    cam.rotation_euler=(Vector((cx,-2,2.4))-cam.location).to_track_quat('-Z','Y').to_euler()
view(-19.93)
bpy.ops.wm.save_as_mainfile(filepath=str(root/'art/blender/houses/neighbours.blend'))
for name,cx in [('west',-19.93),('east',19.93)]:
    view(cx)
    scene.render.filepath=str(root/f'art/previews/neighbours_{name}.png')
    bpy.ops.render.render(write_still=True)
