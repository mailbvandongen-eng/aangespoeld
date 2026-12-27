# Nieuwe gebouwen (Bob 27-12), samengesteld in Blender uit KayKit Medieval Hexagon Pack en Kenney Pirate Kit (beide CC0).
# Alles in één stijl: dezelfde kleuren, en de schaduw in hoekjes en onder daken ligt vast in de punten (kleurlaag 'Col').
# tools/blender/maak.sh   → /root/data/aang-bron/uit/*.glb, daarna node tools/gebouwen.mjs
import bpy, sys, math, os, random
from mathutils import Vector, Matrix
from mathutils.bvhtree import BVHTree
K = '/root/data/aang-bron/hexpack/addons/kaykit_medieval_hexagon_pack/Assets/gltf/'
P = '/root/aang-dl/kenney/pirate-kit/Models/GLB format/'
UIT = '/root/data/aang-bron/uit/'
PAD = {}
for m, _, fs in os.walk(K):
    for f in fs:
        if f.endswith('.gltf'): PAD[f[:-5]] = os.path.join(m, f)
for f in os.listdir(P):
    if f.endswith('.glb'): PAD['p_' + f[:-4]] = P + f

def leeg():
    bpy.ops.wm.read_factory_settings(use_empty=True)
def haal(naam, x=0, y=0, z=0, s=1, draai=0, tint=None, sz=None):
    """zet een model neer; x = rechts, y = naar voren (de kijker toe), z = omhoog, draai in graden"""
    voor = set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=PAD[naam]); nieuw = [o for o in bpy.data.objects if o not in voor]
    M = Matrix.Translation((x, -y, z)) @ Matrix.Rotation(math.radians(draai), 4, 'Z') @ Matrix.Diagonal((s, s, sz or s, 1))
    uit = []
    for o in nieuw:
        if o.type != 'MESH': continue
        W = M @ o.matrix_world; o.parent = None; o.data = o.data.copy(); o.data.transform(W); o.matrix_world = Matrix.Identity(4); uit.append(o)
        if tint:
            for i, mt in enumerate(o.data.materials):
                mt = mt.copy(); o.data.materials[i] = mt; b = next(n for n in mt.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
                for l in list(b.inputs['Base Color'].links): mt.node_tree.links.remove(l)
                b.inputs['Base Color'].default_value = (*tint, 1)
    for o in nieuw:
        if o.type != 'MESH': bpy.data.objects.remove(o)
    return uit
def weg(objs, test):
    """losse delen weghalen waarvan het midden aan test(x, y, z) voldoet"""
    import bmesh
    for o in objs:
        bm = bmesh.new(); bm.from_mesh(o.data); gezien = set(); dood = []
        for v in bm.verts:
            if v in gezien: continue
            st, deel = [v], []; gezien.add(v)
            while st:
                a = st.pop(); deel.append(a)
                for e in a.link_edges:
                    b = e.other_vert(a)
                    if b not in gezien: gezien.add(b); st.append(b)
            c = sum((d.co for d in deel), Vector()) / len(deel)
            if test(c.x, -c.y, c.z): dood += deel
        bmesh.ops.delete(bm, geom=dood, context='VERTS'); bm.to_mesh(o.data); bm.free()
def bewaar(naam, grond=True, sterk=0.34):
    obs = [o for o in bpy.data.objects if o.type == 'MESH']; bpy.context.view_layer.objects.active = obs[0]
    for o in obs: o.select_set(True)
    if len(obs) > 1: bpy.ops.object.join()
    o = bpy.context.view_layer.objects.active; me = o.data; me.name = naam; o.name = naam
    # schaduw in de hoeken: per hoekpunt kijken hoeveel lucht het ziet
    vs = [v.co.copy() for v in me.vertices]; tris = [list(p.vertices) for p in me.polygons]; mx = max(max(abs(c) for c in v) for v in vs); hoog = max(v.z for v in vs)
    if grond: n = len(vs); g = mx * 3; vs += [Vector((-g, -g, -0.002)), Vector((g, -g, -0.002)), Vector((g, g, -0.002)), Vector((-g, g, -0.002))]; tris.append([n, n + 1, n + 2, n + 3])
    boom = BVHTree.FromPolygons(vs, tris); bereik = max(mx, hoog) * 0.55; rnd = random.Random(4); richt = []
    while len(richt) < 72:
        d = Vector((rnd.uniform(-1, 1), rnd.uniform(-1, 1), rnd.uniform(-1, 1)))
        if 0.1 < d.length < 1: richt.append(d.normalized())
    for a in list(me.color_attributes): me.color_attributes.remove(a)
    kl = me.color_attributes.new('Col', 'BYTE_COLOR', 'CORNER'); eps = mx * 0.006
    for p in me.polygons:
        mid = p.center
        for li in p.loop_indices:
            q = me.vertices[me.loops[li].vertex_index].co; q = q + (mid - q) * 0.08 + p.normal * eps; som = tel = 0
            for d in richt:
                c = d.dot(p.normal)
                if c <= 0.05: continue
                tel += c; h = boom.ray_cast(q, d, bereik)
                if h[0] is None: som += c
                else: som += c * min(1, h[3] / bereik) ** 1.5
            v = som / tel; v = 1 - sterk * (1 - v) ** 1.2; kl.data[li].color = (v * 1.0, v * 0.985 + 0.0, v * 0.97, 1)
    me.color_attributes.active_color = kl
    bpy.ops.object.select_all(action='DESELECT'); o.select_set(True)
    bpy.ops.export_scene.gltf(filepath=UIT + naam + '.glb', use_selection=True, export_animations=False, export_vertex_color='ACTIVE', export_yup=True)
    print('KLAAR', naam, len(me.polygons), 'vlakken, maat', [round(max(v.co[i] for v in me.vertices) - min(v.co[i] for v in me.vertices), 2) for i in range(3)])

KLEI = (0.62, 0.24, 0.11); KLEI2 = (0.45, 0.16, 0.08)
def hal1():  # een groot houten huis met een vleugel en een vlag
    haal('building_home_B_blue', 0.0, 0, 0, 1.15); haal('building_home_A_blue', 0.72, -0.02, 0, 0.95, -90); haal('flag_blue', -0.55, 0.42, 0, 1.5); haal('barrel', 0.45, 0.62, 0, 1); haal('crate_A_big', 0.72, 0.6, 0, 1, 20); haal('crate_A_small', 0.74, 0.58, 0.16, 1, 50); haal('sack', 0.28, 0.66, 0, 1, 10)
def hal2():  # de burcht
    haal('building_barracks_blue', 0, 0, 0, 1.15); haal('flag_blue', -0.42, 0.78, 0, 1.5); haal('flag_blue', 0.42, 0.78, 0, 1.5); haal('barrel', 0.72, 0.68, 0, 1); haal('crate_A_big', -0.78, 0.62, 0, 1, 15)
def hal3():  # het kasteel
    haal('building_castle_blue', 0, 0, 0, 1)
def toren1(): haal('building_tower_A_blue', 0, 0, 0, 1)
def toren2(): haal('building_tower_B_blue', 0, 0, 0, 1)
def toren3():  # hoger: een extra verdieping eronder, dikker
    haal('building_tower_base_blue', 0, 0, 0, 1.22, 0, None, 0.95); haal('building_tower_B_blue', 0, 0, 0.72, 1)
def steenhuis(): haal('building_home_B_red', 0, 0, 0, 1); haal('barrel', 0.42, 0.45, 0, 1); haal('crate_long_C', -0.48, 0.45, 0, 0.9, 90)
def post():  # een afdak met spullen: hier verzamelen ze wat ze vinden
    haal('tent', 0, -0.05, 0, 1.55); haal('pallet', 0.0, 0.0, 0, 1.3); haal('crate_A_big', -0.12, -0.05, 0.05, 1.2, 12); haal('crate_B_big', 0.16, 0.0, 0.05, 1.1, -20); haal('crate_A_small', -0.1, -0.06, 0.27, 1.1, 40)
    haal('barrel', 0.5, 0.18, 0, 1.2); haal('barrel', 0.52, -0.04, 0, 1.2); haal('wheelbarrow', -0.52, 0.32, 0, 1.3, 25); haal('flag_blue', 0.46, 0.42, 0, 1.7)
def schep():
    o = haal('p_tool-shovel', 0, 0, 0, 0.3)[0]; z = max(v.co.z for v in o.data.vertices); o.data.transform(Matrix.Translation((-0.22, -0.12, 0.0)) @ Matrix.Rotation(math.radians(-12), 4, 'X'))
def kleiput():  # een kuil met natte klei en brokken eromheen
    haal('building_dirt', 0, 0, 0, 0.9, 0, KLEI2); r = random.Random(8)
    for i in range(11): a = i / 11 * 6.283; s = r.uniform(0.7, 1.25); haal('rock_single_' + 'ABCDE'[i % 5], math.cos(a) * r.uniform(0.5, 0.78), math.sin(a) * r.uniform(0.5, 0.72), 0, s, r.uniform(0, 360), KLEI if i % 2 else KLEI2)
    haal('wheelbarrow', 0.3, 0.2, 0.1, 1.2, 200); schep()
def klei():
    haal('resource_stone', 0, 0, 0, 1, 0, KLEI)
def steiger_toren(): haal('building_tower_base_red', 0, 0, 0, 0.8, 0, None, 0.9); haal('tent', 0, 0, 0.97, 1.3); haal('flag_red', 0.36, 0.3, 0.95, 2)
def muur(): haal('fence_wood_straight', 1, 0, 0, 1)
def poort(): haal('fence_wood_straight_gate', 1, 0, 0, 1)
def wolk(): haal('cloud_big', 0, 0, 0, 1)
def schip2(): haal('p_ship-medium', 0, 0, 0, 1)
def ertsbron():  # rotsen met ijzererts
    r = random.Random(5)
    for i in range(8): a = i / 8 * 6.283; haal('rock_single_' + 'CAEDB'[i % 5], math.cos(a) * r.uniform(0.25, 0.6), math.sin(a) * r.uniform(0.25, 0.55), 0, r.uniform(1.3, 2.4), r.uniform(0, 360), (0.30, 0.17, 0.12) if i % 3 == 0 else None)
    haal('building_dirt', 0, 0, -0.02, 0.8, 0, (0.24, 0.17, 0.13)); haal('wheelbarrow', 0.62, 0.42, 0, 1.2, 200)
def steenbron():
    r = random.Random(9)
    for i in range(9): a = i / 9 * 6.283; haal('rock_single_' + 'ECADB'[i % 5], math.cos(a) * r.uniform(0.2, 0.6), math.sin(a) * r.uniform(0.2, 0.55), 0, r.uniform(1.4, 2.6), r.uniform(0, 360))
    haal('resource_stone', 0.6, 0.5, 0, 1.2, 30); haal('wheelbarrow', -0.6, 0.55, 0, 1.2, 150)
def vlag():  # de paal zoals hij is, het doek blauw
    weg(haal('p_flag'), lambda x, y, z: x > 0.35); weg(haal('p_flag', 0, 0, 0, 1, 0, (0.05, 0.28, 0.72)), lambda x, y, z: x <= 0.35)
PAD['bananenboom'] = '/root/data/aang-bron/fruit/d0WJSiuOz6o.glb'; PAD['banaan'] = '/root/data/aang-bron/fruit/ruOFtE0B6Z.glb'
def fruit(): haal('bananenboom')  # Banana Tree, Poly by Google (CC-BY 3.0)
def banaan(): haal('banaan')
PAD['regenton'] = '/root/data/aang-bron/oud/z_ton.glb'
def regenton():  # de houten ton met regenwater erin
    haal('regenton'); bpy.ops.mesh.primitive_cylinder_add(vertices=12, radius=0.27, depth=0.03, location=(0, 0, 0.665)); o = bpy.context.object; m = bpy.data.materials.new('water'); m.use_nodes = True; b = next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED'); b.inputs['Base Color'].default_value = (0.05, 0.36, 0.52, 1); o.data.materials.append(m)
def steenhoop():  # de stapel steen naast het kamp
    r = random.Random(11)
    for i, (x, y, z, s) in enumerate([(0, 0, 0, 1.5), (0.27, 0.05, 0, 1.2), (-0.25, 0.08, 0, 1.25), (0.08, 0.24, 0, 1.15), (-0.1, -0.2, 0, 1.1), (0.2, -0.17, 0, 1.0), (0.05, 0.04, 0.2, 1.2), (-0.16, 0.0, 0.14, 0.9)]): haal('rock_single_' + 'CEDCA'[i % 5], x, y, z, s, r.uniform(0, 360))
PAD['schildpad'] = '/root/data/aang-bron/zee/fklSEvGm1Q8.glb'  # Turtle, Poly by Google (CC-BY 3.0)
def schildpad():
    haal('schildpad', 0, 0, 0, 0.0021)
    for m in bpy.data.materials:
        b = next((n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED'), None) if m.node_tree else None
        if b and not b.inputs['Base Color'].links: b.inputs['Base Color'].default_value = {'Brown': (0.20, 0.15, 0.05, 1), 'WhiteShell': (0.55, 0.48, 0.28, 1), 'GreenSkin': (0.17, 0.27, 0.10, 1)}.get(m.name.split('.')[0], (0.16, 0.2, 0.09, 1))
def rum(): haal('p_crate-bottles')
def net():  # een visnet met kurken, in een hoop op het strand
    from mathutils import noise
    import bmesh; bm = bmesh.new(); bmesh.ops.create_grid(bm, x_segments=13, y_segments=11, size=1)
    for v in bm.verts: r = v.co.length; v.co.x *= 0.95; v.co.y *= 0.72; v.co.z = 0.05 + 0.34 * max(0, 1 - r * 0.85) + noise.noise(v.co * 2.6) * 0.16 * max(0, 1.1 - r); v.co += noise.noise_vector(v.co * 3) * 0.12; v.co.z = max(0.03, v.co.z)
    me = bpy.data.meshes.new('net'); bm.to_mesh(me); bm.free(); o = bpy.data.objects.new('net', me); bpy.context.scene.collection.objects.link(o); bpy.context.view_layer.objects.active = o
    m = bpy.data.materials.new('touw'); m.use_nodes = True; next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED').inputs['Base Color'].default_value = (0.42, 0.33, 0.19, 1); me.materials.append(m)
    w = o.modifiers.new('w', 'WIREFRAME'); w.thickness = 0.034; w.use_even_offset = False; bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.ops.object.modifier_apply(modifier='w')
    k = bpy.data.materials.new('kurk'); k.use_nodes = True; next(n for n in k.node_tree.nodes if n.type == 'BSDF_PRINCIPLED').inputs['Base Color'].default_value = (0.72, 0.2, 0.07, 1)
    for i in range(9): a = i / 9 * 6.283; bpy.ops.mesh.primitive_uv_sphere_add(segments=8, ring_count=6, radius=0.075, location=(math.cos(a) * 0.86, math.sin(a) * 0.66, 0.08)); bpy.context.object.data.materials.append(k)
ALLES = dict(a_schildpad=schildpad, a_rum=rum, a_net=net, **{'resource-stone-large': steenhoop}, d_regenton=regenton, o_fruit=fruit, z_banaan=banaan, k_wolk=wolk, b_schip2=schip2, o_ertsbron=ertsbron, o_steenbron=steenbron, b_vlagblauw=vlag, k_toren=toren1, k_hal1=hal1, k_hal2=hal2, k_hal3=hal3, k_toren2=toren2, k_toren3=toren3, k_steenhuis=steenhuis, k_post=post, o_kleiput=kleiput, z_klei=klei, r_toren=steiger_toren, r_muur=muur, r_poort=poort)
if __name__ == '__main__':
    arg = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
    for naam in arg or ALLES: leeg(); ALLES[naam](); bewaar(naam)
