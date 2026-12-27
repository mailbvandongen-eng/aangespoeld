# Alle oudere modellen door Blender (Bob 27-12: "Haal alles door blender wat beter kan").
# Zwakke modellen zijn vervangen (kisten, stammen, planken, vuur, ruïnes); de rest krijgt schaduw in de hoeken, kleurverschil per plank of deel en rustiger kleuren.
# node tools/uitpakken.mjs /root/data/aang-bron/oud <namen>; tools/blender/maak.sh -o [naam ...]; node tools/gebouwen.mjs --oud
import bpy, sys, os, math, random, json, hashlib
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from mathutils import Vector, Matrix, noise
from mathutils.bvhtree import BVHTree
import gebouwen as G
OUD, UIT = '/root/data/aang-bron/oud/', '/root/data/aang-bron/uit2/'; os.makedirs(UIT, exist_ok=True); MAAT = json.load(open(OUD + 'maten.json'))
for n in MAAT: G.PAD['oud_' + n] = OUD + n + '.glb'
# ---------- hout, steen: zelf gemaakte onderdelen ----------
MATS = {}
def mat(naam, kleur, ruw=0.9):
    m = bpy.data.materials.get(naam) or bpy.data.materials.new(naam); m.use_nodes = True; b = next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED'); b.inputs['Base Color'].default_value = (*kleur, 1); b.inputs['Roughness'].default_value = ruw; return m
SCHORS, KERN, RING, PLANK, IJZER, STEEN = (0.2, 0.115, 0.06), (0.58, 0.36, 0.17), (0.36, 0.19, 0.08), (0.42, 0.225, 0.095), (0.16, 0.17, 0.19), (0.27, 0.27, 0.26)
def maak(naam, verts, vlakken, mats, welke, glad=()):
    me = bpy.data.meshes.new(naam); me.from_pydata(verts, [], vlakken); o = bpy.data.objects.new(naam, me); bpy.context.scene.collection.objects.link(o)
    for m in mats: me.materials.append(m)
    for i, p in enumerate(me.polygons): p.material_index = welke[i]; p.use_smooth = i in glad
    return o
def stam(van, tot, r, zaad=1, n=9):
    """een echte stam: ruwe schors, lichte zaagvlakken met jaarringen"""
    rnd = random.Random(zaad); a, b = Vector(van), Vector(tot); as_ = (b - a).normalized(); u = as_.orthogonal().normalized(); w = as_.cross(u); vs, fs, ms, glad = [], [], [], set(); L = (b - a).length; stappen = 5
    bult = [rnd.uniform(0.9, 1.08) for _ in range(n)]
    for s in range(stappen):
        t = s / (stappen - 1); knik = u * math.sin(t * 3.14) * r * 0.12
        for i in range(n): h = i / n * 6.2832; q = r * bult[i] * rnd.uniform(0.96, 1.04) * (1.06 if s in (0, stappen - 1) else 1); vs.append(a + as_ * L * t + knik + (u * math.cos(h) + w * math.sin(h)) * q)
    for s in range(stappen - 1):
        for i in range(n): fs.append((s * n + i, s * n + (i + 1) % n, (s + 1) * n + (i + 1) % n, (s + 1) * n + i)); ms.append(0); glad.add(len(fs) - 1)
    for kant, basis, uit in ((0, a, -1), (stappen - 1, b, 1)): # zaagvlak: schorsrand, hout, donkere kern
        rand = [kant * n + i for i in range(n)]; vorig = rand
        for f, m in ((0.86, 0), (0.55, 1), (0.44, 2), (0.16, 1)):
            ring = [];
            for i in range(n): ring.append(len(vs)); vs.append(basis + (vs[rand[i]] - basis) * f)
            for i in range(n): q = (vorig[i], vorig[(i + 1) % n], ring[(i + 1) % n], ring[i]); fs.append(q if uit < 0 else q[::-1]); ms.append(m)
            vorig = ring
        fs.append(tuple(vorig[::-1]) if uit > 0 else tuple(vorig)); ms.append(2)
        if uit > 0: fs[-1] = tuple(vorig)
        else: fs[-1] = tuple(vorig[::-1])
    o = maak('stam', [tuple(v) for v in vs], fs, [mat('schors', SCHORS), mat('kern', KERN), mat('ring', RING)], ms, glad); bpy.context.view_layer.objects.active = o
    import bmesh; bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(o.data); bm.free(); return o
def balk(midden, maat, draai=(0, 0, 0), kleur=PLANK, naam='plank', rand=0.12):
    """een plank of balk met afgeschuinde randen"""
    import bmesh; bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1); bmesh.ops.scale(bm, vec=maat, verts=bm.verts); bmesh.ops.bevel(bm, geom=bm.edges[:], offset=min(maat) * rand, segments=1, affect='EDGES')
    M = Matrix.Translation(midden) @ Matrix.Rotation(math.radians(draai[2]), 4, 'Z') @ Matrix.Rotation(math.radians(draai[1]), 4, 'Y') @ Matrix.Rotation(math.radians(draai[0]), 4, 'X'); bm.transform(M); me = bpy.data.meshes.new(naam); bm.to_mesh(me); bm.free(); me.materials.append(mat(naam, kleur)); o = bpy.data.objects.new(naam, me); bpy.context.scene.collection.objects.link(o); return o
# ---------- vervangers ----------
def kist(b, d, h, open_=False, lang=False): # houten scheepskist: planken, lijsten en ijzeren hoeken
    n = 3; dk = 0.035 * max(b, h)
    for zij in (-1, 1):
        for i in range(n): z = h * (i + 0.5) / n; balk((0, zij * (d / 2 - dk / 2), z), (b * 0.98, dk, h / n * 0.96)); balk((zij * (b / 2 - dk / 2), 0, z), (dk, d * 0.98, h / n * 0.96))
        for x in (-1, 1): balk((x * (b / 2 - dk * 1.1), zij * (d / 2 + dk * 0.25), h / 2), (dk * 2.4, dk, h * 1.0), kleur=RING, naam='lijst'); balk((zij * (b / 2 + dk * 0.25), x * (d / 2 - dk * 1.1), h / 2), (dk, dk * 2.4, h * 1.0), kleur=RING, naam='lijst')
        balk((0, zij * (d / 2 + dk * 0.25), h / 2), (math.hypot(b * 0.8, h * 0.78), dk * 0.9, dk * 2.2), (0, math.degrees(math.atan2(h * 0.78, b * 0.8)), 0), kleur=RING, naam='lijst') if not lang else balk((0, zij * (d / 2 + dk * 0.25), h / 2), (dk * 2.4, dk, h), kleur=RING, naam='lijst')
    balk((0, 0, dk / 2), (b * 0.96, d * 0.96, dk), kleur=RING, naam='lijst')
    if not open_:
        m = 4 if d >= b * 0.8 else 3
        for i in range(m): balk((0, -d / 2 + d * (i + 0.5) / m, h - dk * 0.2), (b * 1.02, d / m * 0.95, dk))
        for x in (-1, 1): balk((x * b * 0.36, 0, h + dk * 0.55), (dk * 2.4, d * 0.96, dk * 0.8), kleur=RING, naam='lijst')
    else: # deksel ernaast geleund, stro erin
        balk((0, 0, h * 0.42), (b * 0.9, d * 0.9, h * 0.1), kleur=(0.62, 0.46, 0.18), naam='stro', rand=0.4)
        for i in range(3): balk((b / 2 + dk * 3, -d / 2 + d * (i + 0.5) / 3, h * 0.42), (dk, d / 3 * 0.94, h * 0.95), (0, -18, 0))
def kist_klein(): kist(1, 1, 0.95)
def kist_klein_open(): kist(1, 1, 0.95, True)
def kist_groot(): kist(1, 1.9, 0.95, lang=False)
def kist_groot_open(): kist(1, 1.9, 0.95, True)
def een_stam(): stam((0, -1, 0.17), (0, 1, 0.19), 0.17, 3); stam((0.12, 0.1, 0.22), (0.4, 0.2, 0.34), 0.05, 5, 6)
def grote_stam(): stam((-1.6, 0, 0.3), (1.6, 0, 0.27), 0.3, 7, 11); stam((0.4, -0.15, 0.42), (0.7, -0.5, 0.72), 0.08, 5, 6); stam((-0.6, 0.15, 0.45), (-0.75, 0.42, 0.7), 0.07, 8, 6)
def stapel(): # vijf stammen
    for i, (x, z, k) in enumerate([(-0.44, 0.2, 1), (0, 0.2, 2), (0.44, 0.2, 3), (-0.22, 0.56, 4), (0.22, 0.56, 5)]): stam((x, -1 + 0.05 * (k % 3), z), (x, 1 - 0.06 * (k % 2), z + 0.01), 0.21, k * 3)
def stronk():
    stam((0, 0, -0.12), (0, 0, 0.62), 0.42, 12, 12)
    for i, h in enumerate((0.4, 2.3, 4.1, 5.3)): stam((math.cos(h) * 0.3, math.sin(h) * 0.3, 0.14), (math.cos(h) * 0.72, math.sin(h) * 0.72, -0.08), 0.12, 20 + i, 6)
def planken():
    r = random.Random(3)
    for i in range(7): x = [-0.3, 0, 0.3, -0.16, 0.16, 0.02, -0.05][i]; balk((x, r.uniform(-0.06, 0.06), 0.05 + (0 if i < 3 else 0.095 if i < 5 else 0.19)), (0.27, 1.75 + r.uniform(-0.15, 0.1), 0.08), (0, 0, r.uniform(-4, 4) + (14 if i == 6 else 0)))
def takken(): # een bosje korte stammen: het plaatje voor hout
    for i, (y, z, k) in enumerate([(-0.24, 0.13, 1), (0.05, 0.13, 2), (0.33, 0.13, 3), (-0.1, 0.36, 4), (0.19, 0.37, 5)]): stam((-0.62 + 0.05 * (k % 3), y, z), (0.62 - 0.05 * (k % 2), y, z), 0.135, k + 40, 8)
def stenen():
    r = random.Random(6)
    for i, (x, y, z, s) in enumerate([(0, 0, 0, 2.2), (0.42, 0.12, 0, 1.7), (-0.36, 0.2, 0, 1.6), (0.1, 0.38, 0, 1.5), (0.06, 0.1, 0.24, 1.5)]): G.haal('rock_single_' + 'CDEAB'[i], x, y, z, s, r.uniform(0, 360))
def vuurring():
    for i in range(10): a = i / 10 * 6.283; G.haal('rock_single_' + 'CEDAB'[i % 5], math.cos(a) * 0.62, math.sin(a) * 0.62, -0.02, 1.0 + (i * 7 % 4) * 0.12, i * 47)
    for i in range(5): a = i / 5 * 6.283 + 0.3; stam((math.cos(a) * 0.46, math.sin(a) * 0.46, 0.07), (math.cos(a + 0.35) * 0.06, math.sin(a + 0.35) * 0.06, 0.42), 0.075, 60 + i, 7)
    balk((0, 0, 0.02), (0.8, 0.8, 0.05), kleur=(0.035, 0.03, 0.03), naam='as', rand=0.4)
def vuurhout():
    for i in range(5): a = i / 5 * 6.283; stam((math.cos(a) * 0.5, math.sin(a) * 0.5, -0.05), (math.cos(a + 0.5) * 0.08, math.sin(a + 0.5) * 0.08, 0.16), 0.07, 70 + i, 6)
def werkbank():
    for x in (-0.52, 0.52):
        for y in (-0.3, 0.3): balk((x, y, 0.36), (0.13, 0.13, 0.72), kleur=RING, naam='lijst')
    for y in (-0.3, 0.3): balk((0, y, 0.2), (1.0, 0.07, 0.09), kleur=RING, naam='lijst')
    for i in range(4): balk((0, -0.36 + i * 0.24, 0.76), (1.42, 0.225, 0.1))
    balk((0, 0, 0.24), (0.98, 0.56, 0.04)); G.haal('crate_A_small', -0.25, 0, 0.26, 1.1, 20); stam((0.05, -0.05, 0.33), (0.42, 0.05, 0.33), 0.07, 9, 7)
    balk((0.56, 0.3, 0.88), (0.12, 0.3, 0.14), kleur=IJZER, naam='ijzer'); balk((0.56, 0.52, 0.88), (0.2, 0.06, 0.06), kleur=IJZER, naam='ijzer')
    G.haal('oud_tool-hammer', -0.1, 0.12, 0.86, 2.6, 0); o = [o for o in bpy.data.objects if o.type == 'MESH'][-1]; o.data.transform(Matrix.Translation((-0.35, -0.1, 0.85)) @ Matrix.Rotation(math.radians(60), 4, 'Z') @ Matrix.Rotation(math.radians(90), 4, 'X') @ Matrix.Translation((0.1, 0.12, -0.86)))
    for i in range(3): balk((0.12, 0.05 + i * 0.03, 0.83 + i * 0.03), (0.5, 0.12, 0.03), (0, 0, 8 - i * 9), kleur=KERN, naam='kern')
def erts():
    r = random.Random(2)
    for i, (x, y, z, s) in enumerate([(0, 0, 0, 2.3), (0.36, 0.16, 0, 1.6), (-0.3, 0.22, 0, 1.5)]): G.haal('rock_single_' + 'CED'[i], x, y, z, s, r.uniform(0, 360))
    for i in range(9): a = i * 0.7; G.haal('rock_single_' + 'CE'[i % 2], math.cos(a) * 0.3, math.sin(a) * 0.24 + 0.1, 0.1 + 0.06 * (i % 4), 0.85, i * 60, (0.55, 0.17, 0.04))
NIEUW = {'box': kist_klein, 'box-open': kist_klein_open, 'box-large': kist_groot, 'box-large-open': kist_groot_open, 'log': een_stam, 'log_large': grote_stam, 'log_stack': stapel, 'stump_roundDetailed': stronk, 'resource-planks': planken, 'resource-wood': takken, 'resource-stone': stenen, 'campfire-pit': vuurring, 'campfire_logs': vuurhout, 'workbench': werkbank, 'z_erts': erts}
# ---------- wat blijft: (sterkte schaduw, kleurverschil per deel, tint, verloop onder-boven, mos) ----------
HOUTIG = (0.56, 0.62, 0.55)
def stand(n):
    if n in NIEUW: return dict(sterk=0.45, var=0.24)
    if n.startswith('t_palm') : return dict(sterk=0.55, var=0.14, verloop=0.22, grond=False)
    if n.startswith('t_') or n.startswith('k_los') or n.startswith('k_tree'): return dict(sterk=0.6, var=0.08, verloop=0.38, grond=False)
    if n.startswith('d_'): return dict(sterk=0.5, var=0.3)
    if n.startswith('k_rock'): return dict(sterk=0.3, var=0.1, verloop=0.16)
    if n in ('k_huisA', 'k_huisB', 'k_markt', 'k_put', 'k_smidse', 'k_tent', 'k_mijn'): return dict(sterk=0.36, var=0.06)
    if n in ('b_steiger', 'b_kist'): return dict(sterk=0.5, var=0.28, tint=HOUTIG)
    if n in ('b_schip', 'b_rover', 'boat-row-large', 'o_wrak', 'b_vlag'): return dict(sterk=0.5, var=0.14, tint=(0.7, 0.7, 0.64) if n != 'o_wrak' else (0.55, 0.56, 0.52))
    if n in ('o_ring', 'o_zuil'): return dict(sterk=0.5, var=0.05, tint=(0.66, 0.63, 0.56), mos=0.75, ruw=0.05, fijn=2)
    if n in ('barrel',): return dict(sterk=0.5, var=0.04, tint=(0.55, 0.46, 0.42))
    if n.startswith('f_hek') or n == 'f_poort': return dict(sterk=0.4, var=0.26, tint=HOUTIG)
    if n.startswith('mushroom') or n == 'lily_large': return dict(sterk=0.45, var=0.06, tint=(0.95, 0.62, 0.55) if n == 'mushroom_redGroup' else (0.8, 0.9, 0.7) if n == 'lily_large' else (0.8, 0.68, 0.52))
    if n.startswith('f_'): return dict(sterk=0.42, var=0.1)
    return dict(sterk=0.42, var=0.06)
def delen(me): # losse planken, blokken en kruinen: welk punt hoort bij welk deel?
    plek, ouder = {}, []
    def vind(x):
        while ouder[x] != x: ouder[x] = ouder[ouder[x]]; x = ouder[x]
        return x
    idx = []
    for v in me.vertices:
        k = (round(v.co.x, 4), round(v.co.y, 4), round(v.co.z, 4))
        if k not in plek: plek[k] = len(ouder); ouder.append(plek[k])
        idx.append(plek[k])
    for e in me.edges: a, b = vind(idx[e.vertices[0]]), vind(idx[e.vertices[1]]); ouder[a] = b
    return [vind(i) for i in idx], idx
def bewaar(naam, sterk=0.42, var=0.06, tint=(1, 1, 1), verloop=0, mos=0, grond=True, ruw=0, fijn=0):
    obs = [o for o in bpy.data.objects if o.type == 'MESH']; bpy.context.view_layer.objects.active = obs[0]
    for o in obs: o.select_set(True)
    if len(obs) > 1: bpy.ops.object.join()
    o = bpy.context.view_layer.objects.active; bpy.ops.object.transform_apply(location=True, rotation=True, scale=True); me = o.data; me.name = o.name = naam
    if naam in NIEUW: # precies zo groot en op dezelfde plek als het oude model, zodat alles in het spel blijft kloppen
        lo, hi = MAAT[naam]; oud = (hi[0] - lo[0], hi[2] - lo[2], hi[1] - lo[1]); c = [v.co for v in me.vertices]; a = [min(q[i] for q in c) for i in range(3)]; b = [max(q[i] for q in c) for i in range(3)]; nu = [b[i] - a[i] for i in range(3)]
        s = max(oud[0], oud[1]) / max(nu[0], nu[1]) * (1.3 if naam == 'resource-stone' else 1); me.transform(Matrix.Translation(((lo[0] + hi[0]) / 2, -(lo[2] + hi[2]) / 2, lo[1])) @ Matrix.Diagonal((s, s, s, 1)) @ Matrix.Translation((-(a[0] + b[0]) / 2, -(a[1] + b[1]) / 2, -a[2])))
    if fijn: # oude stenen: verweerd, niet strak
        import bmesh; bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-4); bmesh.ops.bevel(bm, geom=bm.edges[:], offset=0.012, segments=1, affect='EDGES'); bmesh.ops.subdivide_edges(bm, edges=[e for e in bm.edges if e.calc_length() > 0.08], cuts=fijn, use_grid_fill=True); bmesh.ops.triangulate(bm, faces=bm.faces); m = max(MAAT[naam][1])
        for v in bm.verts: v.co += noise.noise_vector(v.co * 9) * ruw * 0.45 * m
        bm.to_mesh(me); bm.free()
    vs = [v.co.copy() for v in me.vertices]; tris = [list(p.vertices) for p in me.polygons]; mx = max(max(abs(q) for q in v) for v in vs); hoog, laag = max(v.z for v in vs), min(v.z for v in vs); groot = max(max(v[i] for v in vs) - min(v[i] for v in vs) for i in range(3))
    if grond: n = len(vs); g = mx * 3; z = max(laag, -0.03 * groot) - 0.002; vs += [Vector((-g, -g, z)), Vector((g, -g, z)), Vector((g, g, z)), Vector((-g, g, z))]; tris.append([n, n + 1, n + 2, n + 3])
    boom = BVHTree.FromPolygons(vs, tris); bereik = groot * 0.5; rnd = random.Random(4); richt = []
    while len(richt) < 64:
        d = Vector((rnd.uniform(-1, 1), rnd.uniform(-1, 1), rnd.uniform(-1, 1)))
        if 0.1 < d.length < 1: richt.append(d.normalized())
    deel, plek = delen(me); info = {}
    for v in me.vertices: i = info.setdefault(deel[v.index], [1e9, -1e9]); i[0] = min(i[0], v.co.z); i[1] = max(i[1], v.co.z)
    kleur = {}
    for d in info: r = random.Random(hashlib.md5(f'{naam}{d}'.encode()).digest()); kleur[d] = (1 - r.random() * var, 1 - r.random() * var * 0.25)
    licht = {}; plekken = []
    for p in me.polygons:
        for li in p.loop_indices:
            vi = me.loops[li].vertex_index; N = Vector(me.corner_normals[li].vector) if p.use_smooth else p.normal; q = me.vertices[vi].co; q = q + (p.center - q) * 0.1 + N * groot * 0.006; som = tel = 0
            for d in richt:
                c = d.dot(N)
                if c <= 0.05: continue
                tel += c; h = boom.ray_cast(q, d, bereik); som += c * (1 if h[0] is None else min(1, h[3] / bereik) ** 1.3)
            k = (plek[vi], round(N.x, 1), round(N.y, 1), round(N.z, 1)); a = licht.setdefault(k, [0, 0]); a[0] += som / max(tel, 1e-6); a[1] += 1; plekken.append((li, k, vi, N.z))
    for a in list(me.color_attributes): me.color_attributes.remove(a)
    kl = me.color_attributes.new('Col', 'BYTE_COLOR', 'CORNER')
    for li, k, vi, nz in plekken:
        v = licht[k][0] / licht[k][1]; v = 1 - sterk * (1 - v); lo, hi = info[deel[vi]]; f = (me.vertices[vi].co.z - lo) / max(1e-6, hi - lo); v *= 1 - verloop * (1 - f) ** 1.3; a, b = kleur[deel[vi]]; c = [v * a * tint[0], v * a * b * tint[1], v * a * b * b * tint[2]]
        if mos and nz > 0.25: m = mos * min(1, (nz - 0.25) * 1.6) * max(0, min(1, 0.55 + noise.noise(me.vertices[vi].co * 7) * 1.3)); c = [c[0] * (1 - m) + 0.26 * v * m, c[1] * (1 - m) + 0.36 * v * m, c[2] * (1 - m) + 0.1 * v * m]
        kl.data[li].color = (*[max(0, min(1, x)) for x in c], 1)
    me.color_attributes.active_color = kl; bpy.ops.object.select_all(action='DESELECT'); o.select_set(True)
    bpy.ops.export_scene.gltf(filepath=UIT + naam + '.glb', use_selection=True, export_animations=False, export_vertex_color='ACTIVE', export_yup=True); print('KLAAR', naam, len(me.polygons))
arg = sys.argv[sys.argv.index('--') + 1:]; arg = [a for a in arg if a != '-o']
for naam in arg or MAAT:
    G.leeg(); MATS.clear(); (NIEUW[naam] if naam in NIEUW else lambda: G.haal('oud_' + naam))(); bewaar(naam, **stand(naam))
