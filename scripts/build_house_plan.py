"""Blender background build from the checkpoint and the shared floor-plan coordinates.

Run Blender with -b art/blender/houses/mohanur_foyer.blend -P scripts/build_house_plan.py
The optional Blender argument -- --blockout builds a temporary review scene only.
"""
import json
import math
import struct
import sys
from pathlib import Path
import bpy
import numpy as np
import bmesh

root = Path(__file__).resolve().parents[1]
source = root / "art/blender/houses/mohanur_foyer.blend"
assert Path(bpy.data.filepath).resolve() == source
plan = json.loads((root / 'src/map/home_plan.json').read_text())
blockout = '--blockout' in sys.argv
scene = bpy.context.scene
assert scene.objects.get('Residence | mango') and scene.objects.get('Foyer deck | cream')
# Extend the front slab to the inner stair edge, keeping the divider opening fixed.
for ob in list(scene.objects):
    family = ob.name.split(' | ')[0]
    extension = (plan['porchPost'][0]-862)*8.9/758
    if family in ('Foyer deck', 'Canopy', 'Veranda lanterns'):
        for v in ob.data.vertices:
            x = v.co.x
            if ob.name == 'Foyer deck | cream' and v.co.z > 3.9:
                # Keep each turned baluster at its original width.
                continue
            if family == 'Veranda lanterns':
                weight = float(x>0)
            elif family == 'Canopy':
                weight = (x+2.47)/5.32
            else:
                weight = max(0,min(1,(x-1.69)/.77))
            v.co.x += weight*extension
        if ob.name == 'Foyer deck | cream':
            bm = bmesh.new()
            bm.from_mesh(ob.data)
            post = [f for f in bm.faces if all(v.co.x>2.3 and v.co.z>3.9 for v in f.verts)]
            for i in range(1,5):
                copy = bmesh.ops.duplicate(bm, geom=post)
                for vert in copy['geom']:
                    if isinstance(vert,bmesh.types.BMVert):
                        vert.co.x += i*extension/4
            bm.to_mesh(ob.data)
            bm.free()
    if family in ('Veranda', 'Foyer front', 'Foyer', 'Sliding grille') or ob.name == 'Residence | mango':
        bpy.data.objects.remove(ob, do_unlink=True)
    elif family == 'Side elevation' and ob.name != 'Side elevation | stone':
        bpy.data.objects.remove(ob, do_unlink=True)
    elif family == 'Limestone terrace' and min(v.co.z for v in ob.data.vertices) < 1:
        # Keep ground-level paving visible when the upper floor is hidden.
        paving = ob.copy()
        paving.data = ob.data.copy()
        paving.name = ob.name.replace('Limestone terrace', 'Paving')
        ob.users_collection[0].objects.link(paving)
        for obj, ground in [(ob,False),(paving,True)]:
            bm = bmesh.new()
            bm.from_mesh(obj.data)
            bmesh.ops.delete(bm, geom=[v for v in bm.verts if (v.co.z < 1) != ground], context='VERTS')
            if ground:
                # Ground pavers rest on the courtyard and need only their upper faces
                # and boundary skirts. Preserve all terrace tile geometry.
                hidden = [f for f in bm.faces if f.normal.z < -.9 or
                          (abs(f.normal.z) < .1 and f.calc_center_median().y > -8.38)]
                bmesh.ops.delete(bm, geom=hidden, context='FACES')
            bm.to_mesh(obj.data)
            bm.free()
    elif ob.name == 'Residence | mint':
        # The striped tower continues above the ceiling, without filling the new foyer.
        for v in ob.data.vertices:
            v.co.z = max(v.co.z, 3.38)
    elif family == 'Terrace' and ob.name == 'Terrace | pink':
        # Leave the bands above ceiling level intact.
        bm = bmesh.new()
        bm.from_mesh(ob.data)
        bmesh.ops.delete(bm, geom=[v for v in bm.verts if v.co.z < 3.32], context='VERTS')
        bm.to_mesh(ob.data)
        bm.free()

# Image coordinates grow towards the street. Fit the shell to the existing slab.
def X(u):
    return (u-238)*8.9/758-4.9

def Y(v):
    return 5.5-(v-363)*7/579

floor = .182
cut = .78
parts = {}
def mesh(col, vertices, faces):
    vs, fs, colors = parts.setdefault((group, col if not col.startswith('#') else 'Paint'), ([], [], []))
    start = len(vs)
    vs.extend(vertices)
    fs.extend([tuple(start+j for j in f) for f in faces])
    if col.startswith('#'):
        tint = tuple((v/255)**2.2 for v in bytes.fromhex(col[1:])) + (1,)
        colors.extend([tint]*len(vertices))

def box(col, a,b,c,d, low,high):
    # Top, bottom and four sides. Coordinate order is left, back, right, front.
    assert a < c and b < d and low < high, (col,a,b,c,d,low,high)
    faces = [(4,5,6,7)]
    if group != 'Textiles':
        faces.extend((j,(j+1)%4,(j+1)%4+4,j+4) for j in range(4))
    if low > .27 and group not in ('Textiles','Wall caps','Partitions'):
        faces.append((3,2,1,0))
    mesh(col, [(X(x),Y(y),z) for z in [low, high] for x,y in [(a,d),(c,d),(c,b),(a,b)]], faces)

def disk(col,x,y,r,low,high,ry=None,n=10,top=1):
    mesh(col, [(X(x+r*k*math.cos(i*math.tau/n)),Y(y-(ry or r)*k*math.sin(i*math.tau/n)),z)
               for z,k in [(low,1),(high,top)] for i in range(n)],
         [tuple(range(n,2*n))] + [(i,(i+1)%n,(i+1)%n+n,i+n) for i in range(n)])

def flush():
    for (family, paint),(verts, faces, colors) in parts.items():
        col = bpy.data.collections.get(family) or bpy.data.collections.new(family)
        if family not in scene.collection.children:
            scene.collection.children.link(col)
        data = bpy.data.meshes.new(family+' | '+paint)
        data.from_pydata(verts, [], faces)
        data.update()
        ob = bpy.data.objects.new(data.name, data)
        col.objects.link(ob)
        data.materials.append(bpy.data.materials[paint])
        if colors:
            layer = data.color_attributes.new(name='Color', type='FLOAT_COLOR', domain='POINT')
            layer.data.foreach_set('color', np.asarray(colors,dtype='float32').ravel())
        elif paint != 'gold':
            layer = data.uv_layers.new()
            for face in data.polygons:
                axis = max(range(3), key=lambda k:abs(face.normal[k]))
                for i in face.loop_indices:
                    p = data.vertices[data.loops[i].vertex_index].co
                    layer.data[i].uv = ((p.x-X(238))/(X(996)-X(238)), (p.y-Y(1179))/(Y(363)-Y(1179))) if paint == 'Mosaic' else (p[1 if axis==0 else 0]/3.2, p[1 if axis==2 else 2]/3.2)
    parts.clear()

mat = bpy.data.materials.new('Paint')
mat.use_nodes = True
nt = mat.node_tree
shader = nt.nodes.get('Principled BSDF')
shader.inputs['Roughness'].default_value = .85
vertex = nt.nodes.new('ShaderNodeVertexColor')
vertex.layer_name = 'Color'
nt.links.new(vertex.outputs[0],shader.inputs[0])

group = 'Floor'
for rect in [(238,363,996,943),(238,943,707,1017),(417,1017,707,1179)]:
    box('cream' if blockout else 'Mosaic',*rect,.102,floor)

for a,b,c,d in plan['walls']:
    outer = a==238 or c==996 or b==363 or d>=995 or a==974 or a==685 and b==921 or d==943
    group = 'Partitions'
    box('mango' if outer else 'cream',a,b,c,d,floor,cut)
    if not blockout:
        box('#915731',a-.42,b-.42,c+.42,d+.42,floor,.254)
        group = 'Wall caps'
        box('#955431' if outer else '#af734e',a-.35,b-.35,c+.35,d+.35,cut,cut+.038)
        group = 'Upper walls'
        box('jade' if b>=1017 else 'mango' if outer else 'cream',a,b,c,d,cut,3.435)

def render_plan(dest, size):
    for ob in scene.objects:
        if ob.type=='MESH':
            ob.hide_render = ob.name.split(' | ')[0] not in ('Floor','Partitions','Wall caps','Furniture','Textiles','Joinery','Sliding grille','Back door','Kitchen','Washrooms','Detail')
    cam = scene.camera
    cam.location = (-.45,.56,25)
    cam.rotation_euler = (0,0,0)
    cam.data.ortho_scale = 10.66
    scene.render.resolution_x = size
    scene.render.resolution_y = size
    scene.render.film_transparent = False
    scene.world.node_tree.nodes.get('Background').inputs[0].default_value=(.82,.85,.78,1)
    scene.render.filepath = dest
    scene.cycles.samples = 5 if blockout else 16
    bpy.ops.render.render(write_still=True)

if blockout:
    group = 'Furniture'
    for rect in plan['fixtures'].values():
        box('wood',*rect,floor,.72)
    flush()
    bpy.ops.wm.save_as_mainfile(filepath='/tmp/plan_review.blend')
    render_plan('/tmp/plan_review.png',640)
    sys.exit(0)

# One shared floor map, with tinted cement tiles and soft contact shadows.
size = 768
rng = np.random.default_rng(731)
v,u = np.mgrid[1179:363:complex(size),238:996:complex(size)]
def within(rect):
    a,b,c,d = rect
    return (u>=a)&(u<=c)&(v>=b)&(v<=d)

tiles = np.zeros((size,size,3)) + [225,194,147]
for rect, tone in [([238,363,600,630],[222,172,129]),([238,675,401,995],[215,182,144]),
                   ([707,657,996,943],[223,203,168]),([417,1017,707,1179],[225,188,145])]:
    tiles[within(rect)] = tone
wet = within([691,363,996,545])
tiles[wet] = [149,194,191]
pitch = np.where(wet,20,37)
variation = rng.normal(0,3,(64,64))[(u//pitch).astype(int),(v//pitch).astype(int)]
tiles += (variation + rng.normal(0,2.1,(size,size)))[:,:,None]
tiles[np.minimum(u%pitch,v%pitch)<1.15] *= .84
tiles[wet & ((u//20+v//20)%2==0)] *= .87
for rect in ([441,1039,684,1154], [405,676,684,994]):
    a,b,c,d = rect
    inset = np.minimum.reduce([u-a,v-b,c-u,d-v])
    tiles[(inset>4)&(inset<7)] = [161,98,63]
    tiles[(inset>9)&(inset<10.5)] = [188,131,82]
for boxes, strength in [(plan['walls'],.26),(plan['fixtures'].values(),.31)]:
    nearest = np.full((size,size),100.)
    for a,b,c,d in boxes:
        dist = np.hypot(np.maximum(0,np.maximum(a-u,u-c)), np.maximum(0,np.maximum(b-v,v-d)))
        np.minimum(dist,nearest,out=nearest)
    tiles *= 1-strength*np.exp(-nearest[:,:,None]/10)
image = bpy.data.images.new('Cement tiles', size,size)
image.pixels.foreach_set(np.dstack([tiles/255,np.ones((size,size))]).astype('float32').ravel())
image.pack()
mat = bpy.data.materials.new('Mosaic')
mat.use_nodes = True
nt = mat.node_tree
tex = nt.nodes.new('ShaderNodeTexImage')
tex.image = image
nt.nodes.get('Principled BSDF').inputs['Roughness'].default_value=.88
tex.location=(-380,320)
nt.links.new(tex.outputs[0],nt.nodes.get('Principled BSDF').inputs[0])

# Front and side eaves close the new bays below the unchanged upper terrace.
# Support the front overhang above the parking bay, clear of the grille.
group='Porch pier'
a,b,c,d = plan['porchPost']
box('jade',a,b,c,d,.13,3.43)
for h in [.22,.49,2.66,3.22]:
    box('sea',a-2,b-2,c+2,d+2,h,h+.077)
group='Upper walls'
box('cream',232,942,550,1025,3.42,3.59)
box('sea',232,1017,550,1026,3.31,3.42)
box('cream',408,1019,577,1189,3.42,3.59)
box('sea',408,1179,577,1189,3.30,3.42)
box('cream',411,1179,579,1228,3.01,3.09)
for u in [435,650]:
    box('#834526',u,1179,u+5,1274,2.71,2.77)

for x in [426,696]:
    box('mint',x-9,1179,x+9,1187,.18,3.4)
    for z in [.32,.48,2.71,2.85]:
        box('sea',x-10,1179,x+10,1188,z,z+.05)
# Grilled windows, coloured glass, sills and chajjas.
def window(x,y,w,side=False,small=False):
    def trim(col,l,r,i,j,z,t):
        rect = [x-j,y+l,x-i,y+r] if side else [x+l,y+i,x+r,y+j]
        box(col,*rect,z,t)
    h = 1.96 if small else 1.0
    top = 2.46
    trim('glass',-w,w,-1,4,h,top)
    trim('cream',-w-5,w+5,0,14,h-.085,h)
    trim('sea',-w-6,w+6,-1,22,top+.035,top+.13)
    for dx in np.linspace(-w,w, max(4,int(w/6))):
        trim('#713f2b',dx-1.2,dx+1.2,4,7,h,top)
    for z in [h,(h+top)/2,top-.05]:
        trim('#623825',-w,w,5,8,z,z+.05)
window(559,1179,92)
window(321,1017,27)
window(852,943,40)
for y,w in [(542,41),(807,26),(927,26)]:window(238,y,w,True)
# Reverse the local depth for the windows facing the garden.
for x,w,s in [(425,41,False),(767,11,True),(914,11,True)]:
    h=1.99 if s else 1.04
    box('glass',x-w,359,x+w,364,h,2.45)
    box('sea',x-w-5,346,x+w+5,363,2.45,2.55)
    for i in np.linspace(x-w,x+w,4 if s else 7):
        box('#7b422b',i-1,356,i+1,359,h,2.45)

# All internal passages stay open. Low jambs mark thresholds in cutaway view.
oak='#834526'
teak='#a35d34'
brass='#e1a344'
linen='#fff0d3'
lagoon='#246367'
black='#203437'
slate='#355053'
group='Joinery'
def frame(a,b,c,d):
    global group
    along_x = c-a>d-b
    def strip(x0,x1,y0,y1):
        return (x0,y0,x1,y1) if along_x else (y0,x0,y1,x1)
    left,right,back,front = (a,c,b,d) if along_x else (b,d,a,c)
    for i in (left,right):
        group='Joinery'
        box(oak,*strip(i-1.6,i+1.6,back-1,front+1),floor,.88)
        box(brass,*strip(i-1.9,i+1.9,back-1.4,front+1.4),.78,.82)
        group='Upper walls'
        box(oak,*strip(i-1.6,i+1.6,back-1,front+1),.88,2.42)
    box('cream',a,b,c,d,2.42,3.43)
    box(oak,*strip(left-2,right+2,back-1,front+1),2.34,2.43)
    group='Joinery'
    box(teak,*strip(left,right,back,back+2),floor,floor+.012)
    box(teak,*strip(left,right,front-2,front),floor,floor+.012)

for rect in [(563,995,685,1017),(396,861,405,939),(396,782,405,852),
             (685,785,729,876),(600,630,694,675),(600,543,609,630),
             (729,541,818,549),(867,541,956,549),(611,363,688,386),(685,1053,707,1156)]:
    frame(*rect)
# Open leaves of the wide double entrance.
for a in [565,680]:
    box(oak,a,941,a+3,995,floor,.85)
    group='Upper walls'
    box(teak,a,941,a+3,995,.85,2.33)
    group='Joinery'

# Grille and rear door have independent transforms for Three.js.
x,front,stop=plan['grille']
group='Joinery'
box('iron',x-1,front-(stop-front),x+3,stop,floor,.207)
group='Upper walls'
box('iron',x-1,front-(stop-front),x+3,stop,2.32,2.4)
group='Sliding grille'
for i in range(11):
    y=front+(stop-front)*i/10
    r=1 if 0<i<10 else 2
    box('iron',x-2,y-r,x+2,y+r,.21,2.32)
for z in [.22,.55,1.17,2.03,2.27]:
    box('iron',x-2.4,front,x+2.4,stop,z,z+.045)
box('iron',x-1,front,x+1,stop,.25,.54)
box('gold',x+2,stop-14,x+6,stop-10,1.06,1.37)
group='Back door'
left,mid,right=plan['backDoor']
box(oak,left,mid-2,right,mid+2,floor,2.38)
for x in [left+5,left+39]:
    for z in [.32,1.32]:
        box(teak,x,mid-3,x+29,mid+3,z,z+.88)
box(brass,left+6,mid-6,left+10,mid+6,1.1,1.18)

group='Furniture'
def fixture(key,col,low,high):
    box(col,*plan['fixtures'][key],low,high)

def bed(key,blue,dark):
    a,b,c,d=plan['fixtures'][key]
    fixture(key,oak,.22,.42)
    box(teak,a,b,a+4,d,floor,.89)
    box(linen,a+4,b+1,c-1,d-1,.42,.59)
    box(blue,a+42,b,c,d,.57,.635)
    box(dark,a+39,b,c-65,d,.59,.648)
    for x in [c-21,c-16,c-7]:
        box(linen,x,b,x+2,d,.635,.641)
    for y in range(b+4,d-22,46):
        box('#fff8e8',a+8,y,a+36,min(y+39,d-4),.59,.708)
        box('#d2b88f',a+12,y,a+13,min(y+39,d-4),.708,.712)
bed('rearBed','#4b9291','#21636b')
bed('singleBed','#dc8752','#ae4d36')
for key,h in [('wardrobe',1.21),('chest',.8),('bookshelf',1.01),('worktop',.78)]:
    a,b,c,d=plan['fixtures'][key]
    fixture(key,oak,floor,h)
    box(teak,a-1,b-1,c+1,d+1,h,h+.05)
    for i in range(3):
        y=b+(d-b)*i/3
        if d-b>c-a:
            box('#be7c4c',a-.9,y+1,c+.9,y+(d-b)/3-1,.26,h-.04)
            box(brass,a-2,y+6,c+2,y+9,h-.2,h-.15)
        else:
            box('#bc7949',a+2,b,c-2,d+1,.25+i*.16,.38+i*.16)
            box(brass,(a+c)/2-3,d+1,(a+c)/2+3,d+2,.3+i*.16,.34+i*.16)
# Cushioned settee and the desk opposite it.
fixture('sofa',lagoon,.22,.47)
for x in [444,494]:
    box('#68a598',x,942,x+49,983,.47,.59)
    box('#4b8c80',x,982,x+49,994,.44,.92)
for x in [436,544]:
    box(lagoon,x,940,x+8,994,.22,.73)
for x,color in [(448,'#e0a945'),(521,'#d8694c')]:
    box(color,x,964,x+17,982,.59,.79)
fixture('desk',teak,.76,.82)
for x in [427,560]:
    box(oak,x,693,x+7,739,floor,.76)
fixture('chair',oak,floor,.52)
box('#cc7648',478,752,516,772,.52,.56)
box(oak,477,771,517,774,.5,.84)
box(black,480,700,516,722,.82,.843)
box(slate,480,700,516,702,.843,1.06)
box('#6b9ea1',482,702,514,703,.86,1.04)
for i in range(4):
    box('#adc3b8',483,705+3*i,513,706+3*i,.843,.846)
for x,y,h in [(433,698,.82),(289,821,.78),(276,564,.85)]:
    for i,color in enumerate([lagoon,linen,'#b9482f']):
        box(color,x+i,y,x+23+i,y+17,h+.033*i,h+.033*(i+1))

group='Kitchen'
for key in ['sink','stove','island']:
    a,b,c,d=plan['fixtures'][key]
    fixture(key,'#356563',floor,.84)
    box(slate,a,b,c,d,.84,.91)
    if key!='stove':
        for i in range(a+1,c-12,32):
            box('#5b9087',i,d,min(i+30,c),d+1,.26,.81)
            box(brass,i+6,d+1,i+15,d+2,.71,.742)
box('#c2c5b4',733,678,815,712,.91,.927)
box('#709497',736,681,770,709,.927,.93)
box(slate,738,683,768,707,.93,.935)
for i in range(8):
    box('#899c96',776+i*5,682,778+i*5,708,.927,.941)
box('#cdd6c9',752,676,755,679,.91,1.15)
box('#cdd6c9',752,677,755,691,1.13,1.16)
box(black,938,690,971,771,.91,.956)
for y in [709,751]:
    disk('#99aca7',954,y,12,.956,.97)
    disk(black,954,y,9,.97,.99)
    disk('#596c67',954,y,5,.99,1)
for x in [757,776,795]:
    disk('#cb7841',x,897,7,.91,1.03)
    disk(brass,x,897,7.4,1.03,1.06)
box('#c18a52',863,680,914,707,.91,.933)
for i in range(3):
    disk(['#cb5328','#84a635','#f2ad3b'][i],877+i*11,693,5,.934,1.006,n=7,top=.67)

group='Washrooms'
fixture('basin','#4f827e',floor,.79)
box('#fff4dc',695,389,736,437,.79,.878)
disk('#7eacb0',715,415,15,.878,.883,16)
box(slate,698,412,707,416,.878,.97)
disk(linen,912,425,17,floor,.53,22,12)
disk('#fffbed',912,425,21,.53,.608,24,12)
disk('#96b5b5',912,425,14,.608,.611,17,12)
box(linen,892,390,933,405,.25,.94)
disk(slate,912,398,3,.94,.958)
box(slate,801,386,804,389,.68,1.7)
box(slate,801,386,804,409,1.7,1.73)
disk('#99b5bc',803,409,8,1.66,1.71)
disk(slate,807,425,5,floor,.193)

group='Textiles'
def rug(x,y,w,h,tone):
    for j,color in enumerate([tone,linen,tone,linen,tone]):
        k=[0,3,5,9,10][j]
        box(color,x+k,y+k,x+w-k,y+h-k,.182+j*.002,.184+j*.002)
    for i in range(6):
        a=x+15+(w-30)*i/5
        disk('#e9af65',a,y+17,3,.192,.196,n=4)
        disk('#e9af65',a,y+h-17,3,.192,.196,n=4)
rug(444,808,109,95,'#a44831')
rug(389,516,118,75,'#2e716f')
rug(482,1067,113,59,'#a64a32')
group='Detail'
for x,y,z,r in [(546,709,.82,8),(322,832,.83,8),(341,564,.85,9),(889,893,.182,15),(473,1132,.182,13)]:
    disk('#ae5030',x,y,r*.74,z,z+r*.014,n=8,top=1.27)
    disk('#df905b',x,y,r,z+r*.012,z+r*.015,n=8)
    for i in range(8):
        a=i*2.4
        def pt(t,w,h):
            return (X(x+r*(t*math.cos(a)-w*math.sin(a))),Y(y+r*(t*math.sin(a)+w*math.cos(a))),z+r*.014+h*r*.01)
        mesh(['#49804a','#85ac4c','#2e6346'][i%3],
             [pt(0,0,0),pt(.58,-.34,.91),pt(.63,0,1.1),pt(.58,.34,.91),pt(1.4,0,.71+i%3*.35)],
             [(0,1,2),(0,2,3),(1,4,2),(2,4,3)])

flush()
for ob in scene.objects:
    if ob.type=='MESH' and ob.name.endswith('.001'):
        ob.name=ob.name.removesuffix('.001')
scene.cycles.samples=12
bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.save_as_mainfile(filepath=str(root/'art/blender/houses/mohanur_parking.blend'))
out=root/'public/assets/models/houses/mohanur_parking.glb'
bpy.ops.export_scene.gltf(filepath=str(out),export_cameras=False,export_lights=False,export_yup=True)

# Blender's Multiply nodes export the shared monochrome maps without the paint tint.
# Store the corresponding linear colour factors and reuse the sampler for each map.
raw=out.read_bytes()
length=struct.unpack_from('<I',raw,12)[0]
doc=json.loads(raw[20:20+length])
textures=[]
for material in doc['materials']:
    props=material['pbrMetallicRoughness']
    texture=props.get('baseColorTexture')
    if texture is None:
        continue
    if material['name']!='Mosaic':
        props['baseColorFactor']=list(bpy.data.materials[material['name']].diffuse_color)
    item=doc['textures'][texture['index']]
    if item not in textures:
        textures.append(item)
    texture['index']=textures.index(item)
doc['textures']=textures
chunk=json.dumps(doc,separators=(',',':')).encode()
chunk+=b' '*(-len(chunk)%4)
out.write_bytes(raw[:8]+struct.pack('<II',len(raw)+len(chunk)-length,len(chunk))+b'JSON'+chunk+raw[20+length:])
print('Triangles:',sum(doc['accessors'][p['indices']]['count']//3 for m in doc['meshes'] for p in m['primitives']))
# Review both modular exports together without baking the vehicle into the house.
from mathutils import Vector
bpy.ops.import_scene.gltf(filepath=str(root/'public/assets/models/vehicles/mini_cooper.glb'))
bay = plan['parking']
for obj in bpy.context.selected_objects:
    if not obj.parent:
        obj.location += Vector((bay['x'],-bay['z'],bay['height']))
for obj in scene.objects:
    if obj.type=='MESH':
        obj.hide_render = obj.name.startswith(('Garden wall','Arched ironwork','Compound trim','Border planting','Coconut palms'))
cam=scene.camera
cam.location=(8,-16,6.1)
cam.rotation_euler=(Vector((2,-3.5,2.1))-cam.location).to_track_quat('-Z','Y').to_euler()
cam.data.ortho_scale=9
scene.render.resolution_x=960
scene.render.resolution_y=640
scene.render.filepath=str(root/'art/previews/mohanur_parking.png')
bpy.ops.render.render(write_still=True)
