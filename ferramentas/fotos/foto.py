# Foto realista de um móvel, a partir das peças exatas do 3D do app (g.json). Uso: python3 foto.py <id> <saida.jpg> <largura> <amostras>
import bpy, json, sys, math, random
from mathutils import Vector
ID, OUT, RW, SPP = sys.argv[1], sys.argv[2], int(sys.argv[3]), int(sys.argv[4])
G = json.load(open(__import__('os').path.join(__import__('os').path.dirname(__import__('os').path.abspath(__file__)), 'g.json')))[ID]; random.seed(7)
bpy.ops.wm.read_factory_settings(use_empty=True); S = bpy.context.scene; C = S.collection
MM = 0.001
def srgb(h): 
    f = lambda c: c/12.92 if c <= .04045 else ((c+.055)/1.055)**2.4
    return tuple(f(((h >> s) & 255)/255) for s in (16, 8, 0)) + (1,)
def mat(nome, cor, rough=.5, metal=0, bump=0, bscale=200, coat=0, trans=0, ior=1.45, sheen=0, alpha=None):
    m = bpy.data.materials.get(nome)
    if m: return m
    m = bpy.data.materials.new(nome); m.use_nodes = True; n = m.node_tree.nodes; b = n['Principled BSDF']; l = m.node_tree.links
    b.inputs['Base Color'].default_value = srgb(cor) if isinstance(cor, int) else cor; b.inputs['Roughness'].default_value = rough; b.inputs['Metallic'].default_value = metal
    b.inputs['Coat Weight'].default_value = coat; b.inputs['Transmission Weight'].default_value = trans; b.inputs['IOR'].default_value = ior; b.inputs['Sheen Weight'].default_value = sheen
    if bump:
        t = n.new('ShaderNodeTexNoise'); t.inputs['Scale'].default_value = bscale; t.inputs['Detail'].default_value = 4; c = n.new('ShaderNodeTexCoord'); l.new(c.outputs['Object'], t.inputs['Vector'])
        p = n.new('ShaderNodeBump'); p.inputs['Strength'].default_value = bump; p.inputs['Distance'].default_value = .002; l.new(t.outputs['Fac'], p.inputs['Height']); l.new(p.outputs['Normal'], b.inputs['Normal'])
    return m
def madeira(nome, claro, escuro, rough=.42, esc=1.0):
    """veio ao longo do X do objeto"""
    m = bpy.data.materials.get(nome)
    if m: return m
    m = bpy.data.materials.new(nome); m.use_nodes = True; nt = m.node_tree; n = nt.nodes; l = nt.links; b = n['Principled BSDF']; b.inputs['Roughness'].default_value = rough
    uv = n.new('ShaderNodeAttribute'); uv.attribute_name = 'veio'
    def ruido(sx, sy, sc, det, dist=0):
        mp = n.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (sx*esc, sy*esc, sy*esc); l.new(uv.outputs['Vector'], mp.inputs['Vector']); t = n.new('ShaderNodeTexNoise'); t.inputs['Scale'].default_value = sc; t.inputs['Detail'].default_value = det; t.inputs['Distortion'].default_value = dist; l.new(mp.outputs['Vector'], t.inputs['Vector']); return t
    larg = ruido(.55, 7, 1.6, 4, .9); fino = ruido(1.6, 60, 2.2, 6); poro = ruido(6, 230, 1.6, 2)
    # anéis: seno do ruído largo, dá o desenho de catedral
    a = n.new('ShaderNodeMath'); a.operation = 'MULTIPLY'; a.inputs[1].default_value = 34; l.new(larg.outputs['Fac'], a.inputs[0]); s = n.new('ShaderNodeMath'); s.operation = 'SINE'; l.new(a.outputs[0], s.inputs[0])
    mr = n.new('ShaderNodeMapRange'); mr.inputs['From Min'].default_value = -1; mr.inputs['From Max'].default_value = 1; l.new(s.outputs[0], mr.inputs['Value'])
    mx = n.new('ShaderNodeMath'); mx.operation = 'MULTIPLY_ADD'; mx.inputs[1].default_value = .38; l.new(mr.outputs[0], mx.inputs[0]); q = n.new('ShaderNodeMath'); q.operation = 'MULTIPLY'; q.inputs[1].default_value = .62; l.new(fino.outputs['Fac'], q.inputs[0]); l.new(q.outputs[0], mx.inputs[2])
    r = n.new('ShaderNodeValToRGB'); r.color_ramp.elements[0].position = .22; r.color_ramp.elements[0].color = srgb(claro); r.color_ramp.elements[1].position = .82; r.color_ramp.elements[1].color = srgb(escuro); l.new(mx.outputs[0], r.inputs['Fac'])
    pr = n.new('ShaderNodeValToRGB'); pr.color_ramp.elements[0].position = .36; pr.color_ramp.elements[0].color = (.62, .55, .5, 1); pr.color_ramp.elements[1].position = .47; pr.color_ramp.elements[1].color = (1, 1, 1, 1); l.new(poro.outputs['Fac'], pr.inputs['Fac'])
    mu = n.new('ShaderNodeMix'); mu.data_type = 'RGBA'; mu.blend_type = 'MULTIPLY'; mu.inputs['Factor'].default_value = .55; l.new(r.outputs['Color'], mu.inputs['A']); l.new(pr.outputs['Color'], mu.inputs['B']); l.new(mu.outputs['Result'], b.inputs['Base Color'])
    bp = n.new('ShaderNodeBump'); bp.inputs['Strength'].default_value = .12; bp.inputs['Distance'].default_value = .001; l.new(poro.outputs['Fac'], bp.inputs['Height']); l.new(bp.outputs['Normal'], b.inputs['Normal']); return m
def obj(nome, me, m, pai=None, liso=False):
    o = bpy.data.objects.new(nome, me); C.objects.link(o); me.materials.clear(); me.materials.append(m)
    if liso: [setattr(p, 'use_smooth', True) for p in me.polygons]
    return o
def caixa(x, y, z, w, h, d, m, bev=.8, seg=3, veio=None, sub=0):
    """x,y,z,w,h,d em mm, no sistema do app (y para cima, z para a frente)"""
    X0, X1, Y0, Y1, Z0, Z1 = x*MM, (x+w)*MM, -(z+d)*MM, -z*MM, y*MM, (y+h)*MM; cx = Vector(((X0+X1)/2, (Y0+Y1)/2, (Z0+Z1)/2)); hx, hy, hz = (X1-X0)/2, (Y1-Y0)/2, (Z1-Z0)/2
    v = [(-hx,-hy,-hz),(hx,-hy,-hz),(hx,hy,-hz),(-hx,hy,-hz),(-hx,-hy,hz),(hx,-hy,hz),(hx,hy,hz),(-hx,hy,hz)]; f = [(3,2,1,0),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)]
    me = bpy.data.meshes.new('cx'); me.from_pydata(v, [], f); me.update()
    dim = [2*hx, 2*hy, 2*hz]; e = {'x': 0, 'y': 2, 'z': 1}[veio] if veio else dim.index(max(dim)); of = Vector((random.uniform(0, 50), random.uniform(0, 50), random.uniform(0, 50)))
    at = me.attributes.new('veio', 'FLOAT_VECTOR', 'POINT'); ou = [i for i in range(3) if i != e]
    for i, p in enumerate(v): at.data[i].vector = Vector((p[e], p[ou[0]], p[ou[1]])) + of
    o = obj('cx', me, m); o.location = cx
    if bev: b = o.modifiers.new('b', 'BEVEL'); b.width = min(bev*MM, min(dim)*.45); b.segments = seg; b.limit_method = 'NONE'; o.modifiers.new('n', 'WEIGHTED_NORMAL'); [setattr(p, 'use_smooth', True) for p in me.polygons]
    return o
def torno(perfil, x, y, z, m, seg=64, liso=True):
    """sólido de revolução; perfil = [(raio, altura)] em mm; centro da base em x,y,z do app"""
    vs, fs = [], []; n = len(perfil)
    for i in range(seg):
        a = 2*math.pi*i/seg; vs += [(r*MM*math.cos(a), r*MM*math.sin(a), h*MM) for r, h in perfil]
    for i in range(seg):
        j = (i+1) % seg; fs += [(i*n+k, j*n+k, j*n+k+1, i*n+k+1) for k in range(n-1)]
    me = bpy.data.meshes.new('t'); me.from_pydata(vs, [], fs); me.update(); o = obj('t', me, m, liso=liso); o.location = (x*MM, -z*MM, y*MM); s = o.modifiers.new('e', 'EDGE_SPLIT'); s.split_angle = math.radians(40); return o
def esfera(x, y, z, r, m, esc=(1, 1, 1), cubo=0):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=48, ring_count=32, radius=r*MM, location=(x*MM, -z*MM, y*MM)); o = bpy.context.object; o.scale = (esc[0], esc[2], esc[1]); o.data.materials.append(m); [setattr(p, 'use_smooth', True) for p in o.data.polygons]; return o
def almofada(x, y, z, w, h, d, m, rot=(0, 0, 0), dobra=.006):
    """almofada: superelipsoide com amassado leve"""
    n = 64; vs, fs = [], []
    for lado in (1, -1):
        for i in range(n+1):
            for j in range(n+1):
                u, v = i/n*2-1, j/n*2-1; e = max(0, (1-abs(u)**2.6)*(1-abs(v)**2.6))**.42; pu = 1-.05*(1-abs(v)**2)*abs(u)**8*-1; vs.append((u*w/2*MM*(1-.06*(1-v*v)), v*h/2*MM*(1-.06*(1-u*u)), lado*d/2*MM*e))
    N = (n+1)**2
    for L in (0, 1):
        for i in range(n):
            for j in range(n):
                a = L*N+i*(n+1)+j; q = (a, a+n+1, a+n+2, a+1); fs.append(q if L == 0 else q[::-1])
    me = bpy.data.meshes.new('al'); me.from_pydata(vs, [], fs); me.update(); o = obj('al', me, m, liso=True); w0 = o.modifiers.new('w', 'WELD'); w0.merge_threshold = .0005
    t = bpy.data.textures.new('c', 'CLOUDS'); t.noise_scale = .16; dm = o.modifiers.new('d', 'DISPLACE'); dm.texture = t; dm.strength = dobra*2; dm.texture_coords = 'GLOBAL'; o.location = (x*MM, -z*MM, y*MM); o.rotation_euler = rot; return o
def luz(pos, alvo, tam, pot, cor=(1, 1, 1), tamy=None):
    d = bpy.data.lights.new('a', 'AREA'); d.energy = pot; d.color = cor; d.size = tam; 
    if tamy: d.shape = 'RECTANGLE'; d.size_y = tamy
    o = bpy.data.objects.new('a', d); C.objects.link(o); o.location = pos; o.rotation_euler = (Vector(alvo)-Vector(pos)).to_track_quat('-Z', 'Y').to_euler(); return o
def sala(cor, larg=7000, piso='madeira', rod=True, zpar=-20):
    p = mat('parede', cor, .9, bump=.12, bscale=90); caixa(-larg/2, 0, zpar-100, larg*1.6, 3200, 100, p, 0)
    if piso == 'madeira':
        ms = [madeira('piso%d' % i, a, b, .38) for i, (a, b) in enumerate([(0xc4b49f, 0xa08c74), (0xbbaa94, 0x96826a), (0xcabca9, 0xab9880)])]; z = zpar
        while z < 3600:
            x = -larg/2 - random.uniform(0, 1200)
            while x < larg: caixa(x, -12, z, 1398, 12, 188, random.choice(ms), .6, 2, 'x'); x += 1400
            z += 190
    if rod: caixa(-larg/2, 0, zpar, larg*1.6, 90, 14, mat('rodape', 0xf3f1ec, .4), 2)
# ---------- cores do móvel ----------
BR = mat('mdfBranco', 0xf1f0ec, .36, bump=.025, bscale=900); PR = mat('mdfPreto', 0x1d1d1f, .42, bump=.03, bscale=900); AL = mat('alum', 0xc4c8cc, .28, 1); INOX = mat('inox', 0xb9bbbd, .24, 1); PRETO = mat('plastico', 0x101113, .35); VID = mat('vidroForno', 0x07080a, .05, coat=1)
MAD = madeira('mdfMadeira', 0xb59a7c, 0x7f6249)
CORES = {15921644: BR, 2763308: PR, 12158290: MAD, 10134445: AL, 12173512: AL, 5592405: INOX}
FEN = mat('mdfFendi', 0xb5a294, .4, bump=.025, bscale=900); CORES[11903636] = FEN
def led(b):   # LED do rasgo: perfil aceso e a luz que ele joga (para baixo, ou para dentro quando está em pé)
    x, y, z, w, h, d = [b[k] for k in 'xyzwhd']; m = mat('ledAceso', 0xffe2b0, .5); s = m.node_tree.nodes['Principled BSDF']; s.inputs['Emission Color'].default_value = (1, .78, .48, 1); s.inputs['Emission Strength'].default_value = 9
    caixa(x, y, z, w, h, d, m, 0); pe = h > w; c = ((x+w/2)*MM, -(z+d/2)*MM, (y+h/2)*MM); a = (c[0]+(-1 if x > 1650 else 1), c[1], c[2]) if pe else (c[0], c[1], c[2]-1); p = ((c[0]+(-.006 if x > 1650 else .006)), c[1], c[2]) if pe else (c[0], c[1], c[2]-.006)
    o = luz(p, a, .02, 5.5*max(w, h)/1000, (1, .78, .5), max(w, h)*MM*.96); o.data.size = .02
    o.rotation_euler = (0, math.pi/2*(1 if x > 1650 else -1), 0) if pe else (0, 0, 0)
    if pe: o.data.size, o.data.size_y = max(w, h)*MM*.96, .02
    else: o.data.size, o.data.size_y = max(w, h)*MM*.96, .02
def vidro(b):   # porta de vidro com moldura fina de alumínio
    x, y, z, w, h, d = [b[k] for k in 'xyzwhd']; al = mat('moldVidro', 0x6d665e, .3, .9); f = 20
    for q in ((x, y, f, h), (x+w-f, y, f, h), (x+f, y, w-2*f, f), (x+f, y+h-f, w-2*f, f)): caixa(q[0], q[1], z, q[2], q[3], d, al, .8)
    m = mat('vidroPorta', 0xffffff, .03); s = m.node_tree.nodes['Principled BSDF']; s.inputs['Alpha'].default_value = .035; caixa(x+f, y+f, z+7, w-2*f, h-2*f, 4, m, 0)
def rodizio(b):
    x, y, z, r = b['x'], b['y'], b['z'], b['r']; bor = mat('borracha', 0x2a2b2d, .55); o = torno([(0, -11), (r-3, -11), (r, -8), (r, 8), (r-3, 11), (0, 11)], x, y, z, bor); o.rotation_euler = (0, math.pi/2, 0)
    e = torno([(0, -13), (9, -13), (9, 13), (0, 13)], x, y, z, INOX); e.rotation_euler = (0, math.pi/2, 0)
    for s in (-15, 12): caixa(x+s, y-6, z-12, 3, r+18, 24, INOX, 1)
    caixa(x-15, y+r+9, z-14, 30, 4, 28, INOX, 1)
def forno(b):   # forno de bancada nas medidas exatas do app
    x, y, z, w, h, d = [b[k] for k in 'xyzwhd']; corpo = mat('corpoForno', 0x25272a, .32, .6); caixa(x, y+12, z, w, h-12, d-14, corpo, 6, 4); [torno([(0, 0), (14, 0), (12, 13), (0, 13)], x+a, y, z+c, PRETO) for a in (40, w-40) for c in (40, d-60)]
    F = z+d-14; pw = w*.76; caixa(x+3, y+14, F, w-6, h-18, 9, INOX, 2)
    caixa(x+14, y+30, F+7, pw-10, h-52, 7, mat('moldura', 0x17181a, .3, coat=.6), 3); caixa(x+44, y+58, F+13.2, pw-70, h-128, 1.6, VID, 1)
    c = torno([(0, 0), (7, 0), (7, pw-90), (0, pw-90)], x+54, y+h-42, F+36, INOX); c.rotation_euler = (0, math.pi/2, 0); [caixa(x+k, y+h-47, F+13, 9, 10, 22, INOX, 2) for k in (72, pw-60)]
    px = x+14+pw+(w-pw-14)/2-3
    for k in range(3):
        o = torno([(0, 0), (23, 0), (22, 4), (19, 5), (18, 20), (16, 22), (0, 22)], px, y+h-75-k*92, F+9, PRETO); o.rotation_euler = (math.pi/2, 0, 0); caixa(px-1.4, y+h-75-k*92+4, F+30.5, 2.8, 13, 1, mat('risco', 0xffffff, .4), 0)
def perfil(b):  # perfil puxador de alumínio: aba de cima, rebaixo para os dedos e pé
    x, y, z, w, h, d = [b[k] for k in 'xyzwhd']; caixa(x, y, z, w, h, d*.32, AL, .4); caixa(x, y+h-3, z, w, 3, d, AL, .8); caixa(x, y+h-9, z+d-2.5, w, 9, 2.5, AL, .6); caixa(x, y, z, w, 3, d, AL, .6)

import os
PAREDE = {'aereoCoz': 1500, 'aereoQuarto': 1500, 'aereoLivre': 1500, 'aereoGav': 1450, 'aereoMeia': 1480, 'aereoNicho': 1150, 'nichoCubo': 1150, 'nichoDuplo': 1150, 'criadoFlut': 250, 'cabeceiraGav': 1000, 'toalheiro': 700, 'penteadeira': 570, 'escrivaninha': 570, 'kitCubo': 1120}
DY = PAREDE.get(ID, 0); BX = [dict(b) for b in G['bx']]
if ID == 'kitCubo':   # 3 caixas soltas: cada uma no seu lugar da parede
    for b in BX: k = min(2, int((b['x']+1)//300)); b['x'] += (0, 130, 260)[k]; b['y'] += (0, 150, 20)[k]
VERT = {'lat', 'fundo', 'foFun', 'foLat', 'div', 'dcol', 'porta'}
def puxador(x, y, z):
    o = torno([(0, 0), (6, 0), (5, 12), (11, 16), (13, 21), (12, 25), (0, 27)], x, y, z, mat('puxador', 0x8f9499, .25, 1)); o.rotation_euler = (math.pi/2, 0, 0)
for b in BX:
    b['y'] += DY
    if b.get('roda'): rodizio(b); continue
    if b.get('tubo') or b.get('pistao') or 'h' not in b: continue
    c = b.get('c')
    if b.get('luz'): led(b); continue
    if b.get('cod') == 'vidro': vidro(b); continue
    if c == 3093568: forno(b); continue
    if c == 1119256: continue
    if c == 10134445: perfil(b); continue
    m = CORES[c]; q = [f for f in b.get('furos') or [] if f.get('ret')]; po = b.get('porta')
    if q:
        q = q[0]; X, Y = b['x']+q['x'], b['y']+q['y']; caixa(b['x'], b['y'], b['z'], b['w'], q['y'], b['d'], m, 0); caixa(b['x'], Y+q['h'], b['z'], b['w'], b['h']-q['y']-q['h'], b['d'], m, 0); caixa(b['x'], Y, b['z'], q['x'], q['h'], b['d'], m, 0); caixa(X+q['w'], Y, b['z'], b['w']-q['x']-q['w'], q['h'], b['d'], m, 0); continue
    caixa(b['x'], b['y'], b['z'], b['w'], b['h'], b['d'], m, .8, 3, 'y' if b.get('cod') in VERT else None)
    if po or b.get('cod') in ('frente', 'bauF', 'bauT'): caixa(b['x']-1.4, b['y']-1.4, b['z']-.2 if b.get('cod') != 'bauF' else b['z']+b['d']-3, b['w']+2.8, b['h']+2.8, .9, mat('fresta', 0x2e2e30, .9), 0)
    if po and po.get('perf'): perfil(dict(x=b['x'], y=b['y']+b['h'], z=b['z'], w=b['w'], h=po['perf'], d=b['d']))
    elif G['pux'] == 'botao' and po: puxador(b['x']+(b['w']-40 if po['lado'] == 'esq' else 40), b['y']+b['h']/2, b['z']+b['d'])
    elif G['pux'] == 'botao' and b.get('cod') == 'frente': puxador(b['x']+b['w']/2, b['y']+b['h']-30, b['z']+b['d'])
SOL = [b for b in BX if 'h' in b and b.get('w', 0) > 0 and not b.get('luz') and b.get('cod') != 'vidro']
L = max(b['x']+b['w'] for b in SOL); X0 = min(b['x'] for b in SOL); T = max(b['y']+b['h'] for b in SOL); P = max(b['z']+b['d'] for b in SOL); A = T
def nichos():
    """vãos abertos: fechados dos 4 lados na vista de frente"""
    junta = lambda l: [v for i, v in enumerate(l) if i == 0 or v-l[i-1] > 6]
    F = [b for b in SOL if b['z']+b['d'] > 120 and b.get('c') != 3093568]; xs = sorted({round(v, 1) for b in F for v in (b['x'], b['x']+b['w'])}); ys = sorted({round(v, 1) for b in F for v in (b['y'], b['y']+b['h'])})
    xs, ys = junta(xs), junta(ys); nx, ny = len(xs)-1, len(ys)-1; ch = [[any(b['x'] <= (xs[i]+xs[i+1])/2 <= b['x']+b['w'] and b['y'] <= (ys[j]+ys[j+1])/2 <= b['y']+b['h'] for b in F) for j in range(ny)] for i in range(nx)]; vis = set(); out = []
    for i in range(nx):
        for j in range(ny):
            if ch[i][j] or (i, j) in vis: continue
            pil, reg, abre = [(i, j)], [], False; vis.add((i, j))
            while pil:
                a, e = pil.pop(); reg.append((a, e))
                for u, v in ((a+1, e), (a-1, e), (a, e+1), (a, e-1)):
                    if not (0 <= u < nx and 0 <= v < ny): abre = True; continue
                    if not ch[u][v] and (u, v) not in vis: vis.add((u, v)); pil.append((u, v))
            x0, x1, y0, y1 = xs[min(r[0] for r in reg)], xs[max(r[0] for r in reg)+1], ys[min(r[1] for r in reg)], ys[max(r[1] for r in reg)+1]
            if not abre and x1-x0 > 100 and y1-y0 > 100: out.append((x0, x1, y0, y1))
    return sorted(out, key=lambda r: (-r[2], r[0]))
# ---------- objetos de cena (não fazem parte do móvel) ----------
CER = mat('ceramica', 0xefeae0, .22, coat=.5); CERV = mat('ceramicaVerde', 0x6f8571, .3, coat=.4); VERDE = mat('folha', 0x3f6b35, .5, sheen=.2); TERRA = mat('terra', 0x3a2a1e, .95, bump=.6, bscale=60); GR = mat('graos', 0x2f1a10, .45)
def xicara(x, y, z, m, e=1, asa=1):
    torno([(0, 0), (22*e, 0), (24*e, 3), (34*e, 40*e), (38*e, 72*e), (36*e, 73*e), (32*e, 40*e), (20*e, 7), (0, 6)], x, y, z, m)
    bpy.ops.mesh.primitive_torus_add(major_radius=17*e*MM, minor_radius=4*e*MM, location=((x+asa*40*e)*MM, -z*MM, (y+42*e)*MM), rotation=(math.pi/2, 0, 0), major_segments=40, minor_segments=16); o = bpy.context.object; o.data.materials.append(m); [setattr(p, 'use_smooth', True) for p in o.data.polygons]
def planta(x, y, z, e=1, vaso=CER, n=26, alt=230):
    torno([(0, 0), (42*e, 0), (58*e, 95*e), (60*e, 100*e), (54*e, 100*e), (50*e, 88*e), (0, 88*e)], x, y, z, vaso); torno([(0, 0), (51*e, 0)], x, y+87*e, z, TERRA)
    for i in range(n):
        a = i*2.4; inc = .25+.75*(i/n); cp = alt*e*random.uniform(.75, 1.1); lg = 44*e; vs, fs = [], []; k = 14
        for j in range(k+1):
            t = j/k; r = cp*(math.sin(inc*t*1.5)/1.5/max(inc, .01))*inc*1.3; hh = cp*(t*(1-.45*inc*t)); wd = lg*math.sin(math.pi*min(1, max(.02, (t-.25)/.75)))**.8 if t > .27 else 2*e
            for s in (-1, 0, 1): vs.append(((r*math.cos(a)-s*wd/2*math.sin(a))*MM, (r*math.sin(a)+s*wd/2*math.cos(a))*MM, (hh+(5*e if s else 0)*(t > .27))*MM))
        for j in range(k): fs += [(j*3, j*3+1, j*3+4, j*3+3), (j*3+1, j*3+2, j*3+5, j*3+4)]
        me = bpy.data.meshes.new('f'); me.from_pydata(vs, [], fs); me.update(); o = obj('f', me, VERDE, liso=True); o.location = (x*MM, -z*MM, (y+86*e)*MM); s = o.modifiers.new('s', 'SUBSURF'); s.levels = s.render_levels = 1
def pote(x, y, z, r, h, cont, tampa):
    torno([(0, 0), (r, 0), (r, h), (r-2.5, h), (r-2.5, 3), (0, 3)], x, y, z, mat('vidro', 0xffffff, .02, trans=1)); torno([(0, 4), (r-4, 4), (r-4, h*.7), (0, h*.72)], x, y, z, cont); torno([(0, 0), (r+1, 0), (r+1, 14), (r-1, 16), (0, 16)], x, y+h, z, tampa)
def tec(n, c): return mat(n, c, .95, bump=.35, bscale=600, sheen=.4)
def cama(x0=340, bw=920, cor=0xf0c75e, brinca=True, cb=None):
    cb = cb or madeira('cama', 0xd6c4a8, 0xb39c7c)
    caixa(x0, 290, 52, bw, 190, 1880, tec('lencol', 0xf4f1ea), 45, 8)
    ed = caixa(x0-26, 330, 640, bw+52, 185, 1305, tec('edredom', cor), 60, 10); ed.data.materials
    s = ed.modifiers.new('s', 'SUBSURF'); s.subdivision_type = 'SIMPLE'; s.levels = s.render_levels = 5; t = bpy.data.textures.new('cl', 'CLOUDS'); t.noise_scale = .23; q = ed.modifiers.new('d', 'DISPLACE'); q.texture = t; q.strength = .035; q.texture_coords = 'GLOBAL'
    dob = caixa(x0-24, 492, 560, bw+48, 42, 230, tec('dobra', 0xf7f4ee), 20, 8); 
    almofada(x0+bw/2, 600, 205, 660, 430, 170, tec('trav', 0xfbf9f4), (math.radians(62), 0, 0)); almofada(x0+270, 612, 375, 360, 360, 130, tec('alm1', 0x5f93a3), (math.radians(68), 0, math.radians(6)))
    if not brinca: return
    u = mat('urso', 0xa9794e, .95, bump=1, bscale=260, sheen=.6); uc = mat('urso2', 0xdcc09a, .95, bump=.8, bscale=260, sheen=.6); ux, uy, uz = x0+640, 520, 430; ol = mat('olho', 0x0b0b0b, .1, coat=1)
    esfera(ux, uy+85, uz, 88, u, (1, 1.05, .9)); esfera(ux, uy+80, uz+28, 62, uc, (1, 1.05, .9)); esfera(ux, uy+225, uz+5, 74, u, (1.05, .95, .95)); esfera(ux, uy+208, uz+62, 32, uc, (1.15, .85, .8)); esfera(ux, uy+219, uz+88, 10, ol, (1.2, .8, .8))
    for s in (-1, 1): esfera(ux+s*56, uy+285, uz, 27, u, (1, 1, .6)); esfera(ux+s*55, uy+284, uz+11, 16, uc, (1, 1, .5)); esfera(ux+s*27, uy+240, uz+68, 7, ol); esfera(ux+s*92, uy+112, uz+28, 34, u, (.85, 1.6, .9)); esfera(ux+s*58, uy+26, uz+82, 40, u, (.9, .85, 1.5)); esfera(ux+s*58, uy+28, uz+136, 26, uc, (1, 1, .45))

PAPEL = mat('papel', 0xf2ecdf, .9); LIV = [0x9c4a3a, 0x33505e, 0xd9b25f, 0xe6dfd0, 0x5b7460, 0x2f3338, 0xb9805c, 0x8a9fa8]; TAM = madeira('tampa', 0xae8c68, 0x755539)
CESTO = mat('cesto', 0xa58a67, .9, bump=1, bscale=90); PANO = mat('pano', 0xe9e2d4, .95, bump=.4, bscale=500, sheen=.3)
def livros(x, y, z, larg, hm):
    x1 = x+larg
    while x < x1-16:
        e = random.uniform(16, 36); h = random.uniform(.72, 1)*min(hm, 245); p = random.uniform(130, 165); c = random.choice(LIV); m = mat('liv%x' % c, c, .55)
        if x+e > x1: break
        caixa(x, y, z-p/2, e, h, p, m, 1.5); caixa(x+2, y+h-3, z-p/2+4, e-4, 4, p-6, PAPEL, 0); x += e+.8
def deitados(x, y, z, larg, n=3):
    for i in range(n): e = random.uniform(20, 32); c = random.choice(LIV); o = caixa(x+random.uniform(0, 8), y, z-75, larg-10, e, 150, mat('liv%x' % c, c, .55), 1.5); y += e+.6
    return y
def cesto(x, y, z, w, h, d): caixa(x, y, z-d/2, w, h, d, CESTO, 22, 6); caixa(x-4, y+h-14, z-d/2-4, w+8, 18, d+8, CESTO, 9, 5); almofada(x+w/2, y+h, z, w*.93, d*.9, 60, PANO)
def vaso(x, y, z, h, r, m, tipo=0):
    pf = [[(0, 0), (.6, 0), (1, .35), (.85, .7), (.35, .88), (.42, 1), (.36, 1), (.3, .88), (.3, .7), (0, .7)], [(0, 0), (.75, 0), (1, .15), (1, .5), (.6, .8), (.62, 1), (.55, 1), (.5, .8), (0, .8)], [(0, 0), (.5, 0), (.9, .3), (1, .6), (.8, 1), (.74, 1), (.9, .6), (0, .5)]][tipo]
    n = 40; pts = []   # suaviza o perfil
    for i in range(len(pf)-1):
        p0, p1, p2, p3 = pf[max(0, i-1)], pf[i], pf[i+1], pf[min(len(pf)-1, i+2)]
        for k in range(8): t = k/8; pts.append(tuple(max(0, .5*((2*p1[c])+(-p0[c]+p2[c])*t+(2*p0[c]-5*p1[c]+4*p2[c]-p3[c])*t*t+(-p0[c]+3*p1[c]-3*p2[c]+p3[c])*t**3)) for c in (0, 1)))
    torno([(a*r, b*h) for a, b in pts+[pf[-1]]], x, y, z, m)
def ramos(x, y, z, h):
    m = mat('ramo', 0xb79a6c, .9)
    for i in range(11):
        a = i*2.4; cv = bpy.data.curves.new('r', 'CURVE'); cv.dimensions = '3D'; cv.bevel_depth = .0011; sp = cv.splines.new('POLY'); sp.points.add(12); ab = random.uniform(.12, .38)
        for k in range(13): t = k/12; sp.points[k].co = ((x+h*ab*t**1.6*math.cos(a))*MM, (-z+h*ab*t**1.6*math.sin(a))*MM, (y+h*t*(1-.1*ab))*MM, 1)
        o = bpy.data.objects.new('r', cv); C.objects.link(o); cv.materials.append(m)
        for k in range(8, 13): p = sp.points[k].co; esfera(p[0]/MM+random.uniform(-5, 5), p[2]/MM, -p[1]/MM, random.uniform(5, 9), mat('pluma', 0xe3d3b4, 1, sheen=.5), (1, 1.6, 1))
def quadro(x, y, z, w, h, cor, incl=.1):
    a = caixa(x, y, z, w, h, 14, mat('moldQ', 0x2a2724, .4), 1.5); b = caixa(x+10, y+10, z+13, w-20, h-20, 2, PAPEL, 0); e = caixa(x+w*.27, y+h*.25, z+14.6, w*.46, h*.5, 1.2, mat('arte%x' % cor, cor, .9), 0)
    if incl:
        for o in (a, b, e): dz = o.location.z-y*MM; o.location.y += math.sin(incl)*dz; o.rotation_euler = (-incl, 0, 0)
def toalhas(x0, x1, y, y1, z, prof):
    cs = [0xf0ece3, 0x7fa39b, 0xd8c3a5, 0xf0ece3, 0x56767c]; yy = y+1; n = int(min(4, (y1-y-40)//58))
    for i in range(n): m = mat('toa%d' % (i % 5), cs[(i+int(y)) % 5], 1, bump=1, bscale=420, sheen=.6); w = x1-x0-50; caixa(x0+25, yy, z-prof*.42, w, 27, prof*.8, m, 13, 6); caixa(x0+26, yy+27, z-prof*.42, w-2, 27, prof*.8, m, 13, 6); yy += 56
def loft(sec, m, x, y, z, ry=0):
    """seções fechadas ao longo do comprimento: (pos, meia largura, base, topo)"""
    vs, fs = [], []; n = 28
    for (s, hw, b, t) in sec:
        for i in range(n):
            a = 2*math.pi*i/n; ca, sa = math.cos(a), math.sin(a); pw = lambda v: math.copysign(abs(v)**.62, v); vs.append((pw(ca)*hw*MM, -s*MM, ((b+t)/2+pw(sa)*(t-b)/2)*MM))
    for k in range(len(sec)-1):
        for i in range(n): j = (i+1) % n; fs.append((k*n+i, k*n+j, (k+1)*n+j, (k+1)*n+i))
    fs += [tuple(range(n))[::-1], tuple(range((len(sec)-1)*n, len(sec)*n))]
    me = bpy.data.meshes.new('l'); me.from_pydata(vs, [], fs); me.update(); o = obj('l', me, m, liso=True); o.location = (x*MM, -z*MM, y*MM); o.rotation_euler = (0, 0, ry); u = o.modifiers.new('s', 'SUBSURF'); u.levels = u.render_levels = 2; return o
def sapatos(x, y, z, cor):
    m = mat('sap%x' % cor, cor, .7, bump=.3, bscale=500); s = mat('sola', 0xf2f0ea, .6)
    for k in (-1, 1):
        X = x+k*52; loft([(-128, 24, 0, 22), (-118, 32, 0, 24), (-40, 33, 0, 22), (40, 41, 0, 22), (95, 38, 0, 22), (128, 22, 2, 20)], s, X, y, z)
        loft([(-124, 22, 16, 84), (-112, 30, 16, 92), (-60, 31, 16, 84), (-10, 34, 16, 74), (40, 38, 16, 58), (90, 35, 16, 46), (122, 18, 16, 32)], m, X, y, z); esfera(X, y+80, z-72, 24, mat('dentro', 0x26221f, .9), (.95, .3, 1.7))
        for q in range(4): o = caixa(X-15, y+72-q*6.2, z-14+q*17, 30, 3, 5, s, 1.4)
def recheia(tipo):
    ordem = {'sala': ['livros', 'planta', 'cesto', 'vaso', 'deitados', 'quadro', 'livros', 'potes'], 'coz': ['xicaras', 'potes', 'pratos', 'planta'], 'banho': ['toalhas'], 'sap': ['sapatos', 'cesto', 'sapatos', 'sapatos'], 'quarto': ['livros', 'planta', 'deitados', 'cesto', 'vaso']}[tipo]; k = 0
    for (x0, x1, y0, y1) in nichos():
        w, h = x1-x0, y1-y0; ap = [b for b in SOL if abs(b['y']+b['h']-y0) < 7 and b['x'] < (x0+x1)/2 < b['x']+b['w']]; y0 = max([b['y']+b['h'] for b in ap] or [y0]); D = max([b['z']+b['d'] for b in ap] or [P])-15; ini = len(bpy.data.objects); z = 15+D*.52
        if any(b.get('c') == 3093568 and x0 <= b['x'] <= x1 and y0 <= b['y'] <= y1 for b in SOL): continue
        x = x0+w*.07; first = True
        while x < x1-90:
            t = ordem[k % len(ordem)]; k += 1; r = x1-x-w*.05
            if t == 'toalhas': toalhas(x0, x1, y0, y1, z, D); break
            if t == 'sapatos':
                if r < 190: break
                sapatos(x+105, y0, 15+D-150, random.choice([0x36485a, 0x8f5d3e, 0xc9c2b4, 0x5e6f5a])); x += 240
            elif t == 'cesto':
                q = min(320, r) if w < 520 else 300
                if q < 170 or h < 200 or r < q: continue_ok = k < 60; x += 0 if continue_ok else 999; continue
                cesto(x, y0, z, q-10, min(190, h*.5), min(D-50, 260)); x += q+50
            elif t == 'livros':
                q = min(r, random.uniform(130, 240)); 
                if h < 190: 
                    deitados(x, y0, z, min(r, 200), 2); x += 260
                else: livros(x, y0, z, q, h-35); x += q+45
            elif t == 'deitados':
                q = min(r, 215); yy = deitados(x, y0, z, q, 3 if h > 190 else 2)
                if y1-yy > 130: vaso(x+q/2, yy, z, min(95, y1-yy-30), 38, CERV, 2)
                x += q+55
            elif t == 'planta':
                if h < 235 or r < 130: x += 0 if k < 60 else 999; continue
                e = min(1, (h-30)/330); planta(x+75*e+20, y0, z, e, random.choice([CER, CERV]), 20, 215); x += 220*e
            elif t == 'vaso' and r < 150: x += 40
            elif t == 'vaso': q = min(h-40, random.uniform(150, 230)); vaso(x+60, y0, z, q, min(62, q*.42), random.choice([CER, CERV, mat('cerT', 0xb0694a, .5)]), random.randrange(2)); x += 175
            elif t == 'quadro':
                if h < 200 or r < 170: x += 0 if k < 60 else 999; continue
                q = min(210, h-50); quadro(x, y0, 40, q*.78, q, random.choice([0xc77a55, 0x3f6470, 0xd3a94f])); x += q*.78+60
            elif t == 'potes': q = min(h-60, 170); torno([(0, 0), (48, 0), (50, 4), (50, q), (0, q)], x+55, y0, z, random.choice([CER, CERV])); torno([(0, 0), (52, 0), (52, 13), (9, 18), (11, 30), (0, 32)], x+55, y0+q, z, TAM) if q+40 < h else 0; x += 150
            elif t == 'xicaras':
                for i in range(int(min(3, r//125))): xicara(x+45+i*125, y0, z, random.choice([CER, CERV]))
                x += 125*min(3, r//125)+30
            elif t == 'pratos': [torno([(0, 0), (40, 0), (88, 13), (90, 16), (86, 16), (40, 4), (0, 4)], x+95, y0+i*9, z, CER) for i in range(6)]; x += 230
            if random.random() < .35 and x-x0 > w*.55: break
        if len(bpy.data.objects) == ini and tipo in ('sala', 'quarto'): livros(x0+w*.1, y0, z, w*.55, h-35)
def luminaria(x, y, z, e=1):
    torno([(0, 0), (55*e, 0), (58*e, 8), (14*e, 22), (10*e, 150*e), (0, 150*e)], x, y, z, CER); torno([(95*e, 0), (62*e, 140*e), (60*e, 140*e), (93*e, 0)], x, y+135*e, z, mat('cupula', 0xfaf1df, .9)); d = bpy.data.lights.new('l', 'POINT'); d.energy = 4; d.color = (1, .78, .5); d.shadow_soft_size = .04; o = bpy.data.objects.new('l', d); C.objects.link(o); o.location = (x*MM, -z*MM, (y+205*e)*MM)
def tapete(x, z, w, d, cor=0xd9d0c0): caixa(x, 0, z, w, 14, d, mat('tapete', cor, 1, bump=1, bscale=220, sheen=.5), 6)
def sofa(x, z, w, cor=0x55707a):
    m = mat('sofa', cor, .95, bump=.5, bscale=700, sheen=.4); caixa(x, 90, z, w, 200, 880, m, 40, 8); caixa(x+60, 240, z, w-120, 560, 230, m, 70, 10)
    for k in (0, 1): caixa(x+(w-190)*k, 90, z, 190, 500, 880, m, 60, 10); caixa(x+195+k*(w-390)/2, 285, z+200, (w-390)/2-6, 170, 690, m, 50, 10); 
    for a, c in ((x+330, 0xd9a441), (x+w-340, 0xe8e0d0), (x+w-560, 0xb0694a)): almofada(a, 610, z+320, 430, 420, 150, tec('als%x' % c, c), (math.radians(72), 0, random.uniform(-.12, .12)))
    [torno([(0, 0), (14, 0), (22, 90), (0, 90)], a, 0, b, TAM) for a in (x+80, x+w-80) for b in (z+80, z+800)]
def azulejo(y0, y1, cor, x0=-2200, x1=3600, w=200, h=75, zp=0):
    m = mat('azul', cor, .16, coat=.6); m2 = mat('azul2', tuple(v*1.18 for v in srgb(cor)[:3])+(1,), .2, coat=.6); caixa(x0, y0, zp-2, x1-x0, ((y1-y0)//h)*h, 4, mat('rejunte', 0xcfcac0, .9), 0); j = 0; y = y0+1
    while y+h <= y1+1:
        x = x0-(w/2 if j % 2 else 0)
        while x < x1: caixa(x+1.5, y, zp+1, w-3, h-3, 7, random.choice([m, m, m2]), 1.6, 2); x += w
        y += h; j += 1
def bancada(y=900):
    pd = mat('pedra', 0xd8d4cb, .25, bump=.05, bscale=40, coat=.3); caixa(-2500, y-30, 0, 6500, 30, 600, pd, 2); caixa(-2500, 0, 0, 6500, y-31, 560, mat('embaixo', 0x3b4a46, .5), 1)
    [caixa(-2500+i*600, 120, 558, 594, y-170, 18, mat('embaixo2', 0x43544f, .45), 1.5) for i in range(11)]
def chaleira(x, y, z):
    m = mat('esmalte', 0xb4532f, .2, coat=.8); vaso(x, y, z, 150, 92, m, 1); torno([(0, 0), (55, 0), (50, 12), (10, 18), (13, 34), (0, 36)], x, y+140, z, m)
    bpy.ops.mesh.primitive_torus_add(major_radius=.075, minor_radius=.007, location=(x*MM, -z*MM, (y+165)*MM), rotation=(math.pi/2, 0, 0), major_segments=48, minor_segments=14); bpy.context.object.data.materials.append(PRETO); o = torno([(17, 0), (11, 95), (8, 95), (14, 0)], x-78, y+70, z, m); o.rotation_euler = (0, -.85, 0)
def espelho(x, y, r): o = torno([(0, 0), (r, 0), (r, 8), (0, 8)], x, y, 4, mat('espelho', 0xffffff, .02, 1), 128); o.rotation_euler = (math.pi/2, 0, 0); o = torno([(r, 0), (r+12, 0), (r+12, 18), (r, 18), (r, 0)], x, y, 4, mat('latao', 0xb08d4f, .3, 1), 128); o.rotation_euler = (math.pi/2, 0, 0)
def banqueta(x, z, h=440): 
    m = TAM; torno([(0, 0), (165, 0), (180, 14), (180, 40), (165, 58), (0, 62)], x, h-60, z, tec('assento', 0xc98f6b)); [setattr(torno([(0, 0), (11, 0), (17, h-55), (0, h-55)], x+a*150, 0, z+b*150, m), 'rotation_euler', (b*-.09, a*-.09, 0)) for a in (-1, 1) for b in (-1, 1)]
def cadeira(x, z, m):
    caixa(x, 430, z, 420, 28, 410, m, 12, 5); [caixa(x+a, 0, z+b, 30, 430 if b else 432, 30, m, 6, 4) for a in (12, 378) for b in (10, 370)]; [caixa(x+a, 450, z+375, 30, 400, 26, m, 8, 4) for a in (12, 378)]; caixa(x+10, 700, z+372, 400, 150, 22, m, 9, 4)
if ID == 'forno':
    sala(0x8fa08c, zpar=-420); T = A
    tb = madeira('tabua', 0xae8c68, 0x755539); o = torno([(0, 0), (150, 0), (153, 3), (153, 17), (150, 20), (0, 20)], 250, T, 330, tb)
    at = o.data.attributes.new('veio', 'FLOAT_VECTOR', 'POINT'); [setattr(at.data[i], 'vector', v.co.copy()) for i, v in enumerate(o.data.vertices)]
    torno([(0, 0), (45, 0), (50, 6), (105, 55), (118, 82), (114, 83), (100, 55), (46, 10), (0, 9)], 250, T+20, 330, CER)
    lim = mat('limao', 0xe3c12f, .42, bump=.25, bscale=160); [esfera(250+a, T+75+h, 330+c, 33, lim, (1.12, 1, 1)) for a, h, c in ((-42, 0, 10), (30, 2, 38), (25, 0, -36), (-20, 34, -8), (24, 36, 6))]
    planta(650, T, 260, 1.15)
    LUZ = 1; cam = (1.95, -3.05, 1.42); alvo = (.43, -.30, .57); lente = 60
if ID == 'cafe':
    sala(0xcfc3b4, zpar=-20); T = A; ap = mat('maquina', 0x1c1d1f, .3, coat=.6)
    # cafeteira de espresso
    caixa(90, T, 40, 250, 40, 260, ap, 10, 5); caixa(90, T+38, 40, 250, 270, 105, ap, 12, 5); caixa(90, T+225, 40, 250, 100, 235, INOX, 14, 5); caixa(105, T+40, 150, 220, 5, 140, INOX, 1)
    torno([(0, 0), (30, 0), (32, 30), (32, 45), (0, 45)], 215, T+182, 205, INOX); c = torno([(0, 0), (11, 0), (14, 90), (10, 118), (0, 120)], 215, T+198, 235, PRETO); c.rotation_euler = (math.pi/2, 0, 0)
    for k in (150, 215, 280): o = torno([(0, 0), (13, 0), (12, 9), (0, 9)], k, T+278, 275, PRETO); o.rotation_euler = (math.pi/2, 0, 0)
    xicara(215, T+46, 215, CER, .85); planta(700, T, 150, .95, CERV, 22, 210)
    pote(440, T, 170, 48, 135, GR, MAD2 if 'MAD2' in globals() else INOX); pote(552, T, 150, 40, 105, mat('acucar', 0xf4efe6, .9, bump=.4, bscale=300), INOX)
    yb, yc = 122, 508
    for i, mm in enumerate((CER, CERV, CER)): xicara(150+i*125, yc, 200, mm, 1.05)
    [torno([(0, 0), (40, 0), (88, 13), (90, 16), (86, 16), (40, 4), (0, 4)], 600, yc+i*9, 190, CER) for i in range(7)]
    for i, (hh, cc) in enumerate(((210, CER), (170, CERV))): torno([(0, 0), (52, 0), (55, 4), (55, hh), (0, hh)], 110+i*140, yb, 190, cc); torno([(0, 0), (57, 0), (57, 14), (10, 20), (12, 34), (0, 36)], 110+i*140, yb+hh, 190, madeira('tampa', 0xae8c68, 0x755539))
    pal = mat('cesto', 0xb08a5a, .85, bump=.9, bscale=70); caixa(450, yb, 60, 280, 190, 250, pal, 22, 6); caixa(446, yb+178, 56, 288, 18, 258, mat('cesto2', 0x9b7648, .85, bump=.9, bscale=70), 9, 5); almofada(590, yb+194, 185, 262, 232, 60, mat('pano', 0xe9e2d4, .95, bump=.4, bscale=500, sheen=.3))
    LUZ = 1; cam = (1.62, -2.75, 1.30); alvo = (.42, -.16, .59); lente = 55
if ID == 'aereoQuarto':
    sala(0x7fa0ab, zpar=0)
    cama(); cb = None
    # criado simples e luminária
    caixa(1390, 0, 20, 360, 440, 330, mat('mesinha', 0xf1f0ec, .4), 3); caixa(1408, 235, 338, 324, 185, 14, mat('mesinha2', 0xe9e6df, .4), 2); esfera(1570, 328, 362, 13, INOX)
    torno([(0, 0), (55, 0), (58, 8), (14, 22), (10, 150), (0, 150)], 1570, 440, 180, CER); torno([(95, 0), (62, 140), (60, 140), (93, 0)], 1570, 575, 180, mat('cupula', 0xfaf1df, .9)); d = bpy.data.lights.new('l', 'POINT'); d.energy = 5; d.color = (1, .78, .5); d.shadow_soft_size = .04; o = bpy.data.objects.new('l', d); C.objects.link(o); o.location = (1.57, -.18, .645)
    # bandeirinhas na parede, entre o aéreo e a cama
    cs = [0xf0c75e, 0x5f93a3, 0xe08a6d, 0xf7f4ee, 0x8fae8b]
    for i in range(9):
        u0 = i/8*2-1; X = 800+u0*620; Y = 1330-95*(1-u0*u0); me = bpy.data.meshes.new('b'); me.from_pydata([(-.05, 0, 0), (.05, 0, 0), (0, 0, -.115)], [], [(0, 1, 2)]); me.update(); o = obj('b', me, mat('band%d' % (i % 5), cs[i % 5], .9)); o.location = (X*MM, -.006, Y*MM); o.rotation_euler = (0, -2*95*u0/620, 0); m1 = o.modifiers.new('s', 'SOLIDIFY'); m1.thickness = .002
    cv = bpy.data.curves.new('fio', 'CURVE'); cv.dimensions = '3D'; cv.bevel_depth = .0016; sp = cv.splines.new('POLY'); sp.points.add(40)
    for k in range(41): u0 = k/40*2.2-1.1; sp.points[k].co = ((800+u0*620)*MM, -.007, (1331-95*(1-u0*u0))*MM, 1)
    o = bpy.data.objects.new('fio', cv); C.objects.link(o); cv.materials.append(mat('fio', 0xe9e4da, .8))
    tp = mat('tapete', 0xe8e2d6, 1, bump=1, bscale=220, sheen=.5); caixa(-750, 0, 700, 900, 16, 1500, tp, 7)
    LUZ = 1; cam = (2.25, -4.0, 1.42); alvo = (.80, -.3, 1.22); lente = 55

cam = globals().get('cam'); DIR = (.44, -1, .30); extraT = 0; folga = 1.0; chaoY = 0
if ID in ('forno', 'cafe', 'aereoQuarto'): pass
elif ID == 'ilha2':
    sala(0x8fa08c, zpar=-420); planta(1080, T, 260, 1.1); chaleira(420, T, 300); extraT = 230; [vaso(700+i*0, T, 300, 90, 75, CER, 2) for i in range(1)]
elif ID == 'pia':
    sala(0x9aa79d); azulejo(850, 1700, 0x4d7265); pd = mat('pedra', 0xd8d4cb, .25, bump=.05, bscale=40, coat=.3); X, Y = 380, 90   # tampo com a cuba: 4 faixas em volta do recorte
    caixa(-15, T, 0, X+15, 30, 600, pd, 1.5); caixa(X+440, T, 0, L+15-X-440, 30, 600, pd, 1.5); caixa(X, T, 0, 440, 30, Y+20, pd, 1.5); caixa(X, T, 490, 440, 30, 110, pd, 1.5)
    caixa(X, T-150, Y+20, 440, 4, 380, INOX, 1); [caixa(*q, INOX, 1) for q in ((X-3, T-150, Y+20, 4, 176, 380), (X+439, T-150, Y+20, 4, 176, 380), (X, T-150, Y+17, 440, 176, 4), (X, T-150, 489, 440, 176, 4))]
    torno([(0, 0), (24, 0), (24, 8), (13, 12), (13, 250), (0, 250)], X+220, T+30, 62, INOX); caixa(X+209, T+268, 50, 22, 18, 190, INOX, 8, 5); torno([(0, 0), (10, 0), (10, 40), (0, 40)], X+220, T+235, 228, INOX)
    planta(130, T+30, 200, .9); [vaso(1050, T+30, 180, 170, 40, CERV, 1)]; extraT = 300; A = T = T+30; folga = .97
elif ID == 'temperos':
    sala(0x9aa79d); azulejo(850, 1800, 0x4d7265); [pote(62+i*62 if i < 3 else 0, T, 150+(i % 2)*120, 27, 82+12*(i % 2), mat('esp%d' % i, c, .9, bump=.6, bscale=200), INOX) for i, c in enumerate((0xb5482a, 0xd0a02f, 0x5e6b35))]; torno([(0, 0), (30, 0), (32, 20), (18, 70), (24, 120), (28, 150), (10, 175), (0, 178)], 125, T, 420, TAM); planta(420, 0, 180, 2.1, mat('cestoP', 0xa58a67, .9, bump=1, bscale=90)); extraT = 200
elif ID in ('aereoCoz', 'aereoLivre', 'aereoGav', 'aereoMeia'):
    cz, pr = {'aereoCoz': (0x4d7265, 0x9aa79d), 'aereoLivre': (0xb98d72, 0xc9b6a2), 'aereoGav': (0x54727f, 0x93a5ab), 'aereoMeia': (0x8a8f6a, 0xb3b39c)}[ID]; sala(pr); bancada(); azulejo(900, 1500 if ID != 'aereoGav' else 1450, cz); y = 900
    chaleira(L*.25, y, 330); planta(L*.86, y, 260, .95); caixa(L*.55, y, 30, 230, 330, 20, TAM, 8, 4); [torno([(0, 0), (30, 0), (30, 110+i*25), (0, 110+i*25)], L*.52+i*0+i*70, y, 190, CER) for i in range(2)]
    DIR = (.40, -1, .02); chaoY = 900; recheia('coz')
elif ID in ('buffet', 'balcao'):
    sala(0xa8846b if ID == 'buffet' else 0x6f8790); recheia('sala'); luminaria(L*.13, T, 200, 1.25); vaso(L*.80, T, 200, 230, 80, CERV, 0); ramos(L*.80, T+200, 200, 360); yy = deitados(L*.40, T, 220, 260, 3); vaso(L*.40+125, yy, 220, 70, 55, CER, 2); quadro(L*.36, T+190, 0, 430, 330, 0x3f6470, 0); extraT = 500; tapete(-300, 560, L+500, 1300)
elif ID == 'rack':
    sala(0x6b7f86); recheia('sala'); caixa(300, T+60, 170, 1200, 690, 34, PRETO, 4); caixa(306, T+66, 203.5, 1188, 678, 1.5, mat('tela', 0x050608, .08, coat=1), 0); [caixa(a, T, 100, 26, 64, 190, PRETO, 4) for a in (520, 1254)]; planta(-330, 0, 250, 3, CER, 30, 260); extraT = 760; vaso(1640, T, 200, 200, 60, CER, 1); tapete(-200, 560, 2200, 1300)
elif ID == 'estanteSala':
    sala(0x9b9185); caixa(-4000, 2520, -200, 11000, 60, 6000, mat('teto', 0xf5f4f0, .95), 0); V = nichos(); LOU = mat('louca', 0xf4f1ea, .18, coat=.6); TACA = mat('taca', 0xffffff, .02); TACA.node_tree.nodes['Principled BSDF'].inputs['Alpha'].default_value = .32
    taca = lambda x, y, z: torno([(0, 0), (34, 0), (34, 3), (5, 8), (4, 85), (20, 98), (38, 125), (40, 155), (34, 190), (32, 190), (37, 155), (35, 127), (0, 100)], x, y, z, TACA)
    for i, (x0, x1, y0, y1) in enumerate(V):
        w, h = x1-x0, y1-y0; z = 230
        if w > 1500:   # vão da TV, com a TV presa na parede do fundo
            caixa(x0+w/2-615, y0+85, 45, 1230, 710, 40, PRETO, 4); caixa(x0+w/2-609, y0+91, 84.5, 1218, 698, 1.5, mat('tela', 0x050608, .1, coat=1), 0); caixa(x0+w/2-420, y0, 250, 840, 58, 85, PRETO, 10, 5)
        elif x1 < 900 and h > 300:   # café
            ap = mat('maquina', 0x1c1d1f, .3, coat=.6); q = x0+70; caixa(q, y0, 90, 230, 36, 270, ap, 10, 5); caixa(q, y0+34, 90, 230, 260, 110, ap, 12, 5); caixa(q, y0+215, 90, 230, 95, 240, INOX, 14, 5); torno([(0, 0), (28, 0), (30, 40), (0, 40)], q+115, y0+176, 265, INOX); xicara(q+115, y0+40, 270, CER, .8)
            pote(x0+390, y0, 230, 46, 130, GR, INOX); pote(x0+500, y0, 210, 40, 100, mat('acucar', 0xf4efe6, .9, bump=.4, bscale=300), INOX); xicara(x0+455, y0, 340, CERV, .95); planta(x0+690, y0, 220, .85, CER, 22, 210)
        elif h < 260 and x0 < 2400:   # aparelhos
            k = sum(1 for v in V if abs(v[2]-y0) < 5 and v[0] < x0)
            if x0 < 1000: caixa(x0+70, y0+8, 120, 330, 52, 230, PRETO, 5); caixa(x0+90, y0+30, 350.5, 40, 5, 1, mat('lcd', 0x7fc4ff, .3), 0)
            elif x0 < 1500: caixa(x0+40, y0+6, 100, 420, 95, 260, mat('receiver', 0x2a2b2e, .35, .5), 5); [setattr(torno([(0, 0), (24, 0), (22, 16), (0, 16)], x0+a, y0+55, 360, INOX), 'rotation_euler', (math.pi/2, 0, 0)) for a in (90, 410)]
            else: deitados(x0+60, y0, 250, 240, 3); vaso(x0+390, y0, 240, 120, 45, CERV, 2)
        elif x0 > 2400:   # cristaleira
            j = i % 5
            if j in (0, 3): [taca(x0+75+a*95, y0, 170+(a % 2)*110) for a in range(8)]
            elif j == 1: [torno([(0, 0), (40, 0), (88, 13), (90, 16), (86, 16), (40, 4), (0, 4)], x0+150, y0+a*9, z, LOU) for a in range(9)]; [xicara(x0+330+a*120, y0, z, LOU) for a in range(4)]
            elif j == 2: vaso(x0+150, y0, z, h-75, 75, CERV, 0); [torno([(0, 0), (40, 0), (95, 60), (92, 60), (38, 5), (0, 5)], x0+400, y0+a*16, z, LOU) for a in range(4)]; [taca(x0+580+a*90, y0, 200+(a % 2)*90) for a in range(3)]
            else: vaso(x0+170, y0, z, h-90, 85, LOU, 1); [torno([(0, 0), (40, 0), (88, 13), (90, 16), (86, 16), (40, 4), (0, 4)], x0+430, y0+a*9, z, CERV) for a in range(7)]; vaso(x0+660, y0, z, h-80, 60, CER, 2)
        elif x0 < 1500: livros(x0+60, y0, z, 300, 330); vaso(x0+520, y0, z, 300, 95, CER, 0); ramos(x0+520, y0+270, z, 280)
        else: quadro(x0+70, y0, 60, 330, 430, 0x3f6470); yy = deitados(x0+450, y0, z, 240, 3); vaso(x0+570, yy, z, 190, 65, CERV, 1)
    tapete(300, 900, 2700, 1500); DIR = (.20, -1, .03); folga = 1.12
elif ID.startswith('roupeiro'):
    sala({'2': 0x8b9c94, '4': 0x7f95a3, '6': 0xa8917c}[ID[-1]]); caixa(-4000, 2520, -200, 11000, 60, 6000, mat('teto', 0xf5f4f0, .95), 0); tapete(L*.1, 760, L+300, 1200); banqueta(L+430, 560); planta(-560, 0, 230, 2.9, CER, 30, 260); DIR = (.36, -1, .06); LUZTETO = 1
elif ID in ('sapateira', 'armarioP'):
    sala(0xa7806a if ID == 'sapateira' else 0x7d918a)
    if ID == 'sapateira': vaso(140, T, 180, 220, 75, CERV, 0); ramos(140, T+190, 180, 330); torno([(0, 0), (85, 0), (100, 22), (96, 24), (82, 6), (0, 6)], 560, T, 190, TAM); espelho(400, 1560, 270); extraT = 560; sapatos(1010, 0, 330, 0x36485a)
    else: planta(1230, 0, 220, 2.6, CER, 30, 260); cesto(-420, 0, 260, 330, 300, 300); DIR = (.4, -1, .10)
    tapete(-200, 620, L+500, 1000)
elif ID in ('gaveteiro', 'criado', 'criadoFlut'):
    sala({'gaveteiro': 0xa7806a, 'criado': 0x6f8790, 'criadoFlut': 0x8a9a80}[ID]); recheia('quarto')
    if ID == 'gaveteiro': luminaria(120, T, 200, 1); planta(330, T, 220, .85, CERV); extraT = 290; cesto(620, 0, 260, 340, 320, 320); espelho(225, 1330, 210)
    else: cama(-1060, 960, {'criado': 0xc98f6b, 'criadoFlut': 0x5f7f86}[ID], False); luminaria(140, T, 170, 1); yy = deitados(230, T, 210, 180, 2); xicara(320, yy, 210, CER, .8); extraT = 280; DIR = (.30, -1, .30)
elif ID in ('bau', 'bauGav'):
    sala(0x7f95a3 if ID == 'bau' else 0xa8846b); almofada(330, T+45+150, 170, 460, 430, 150, tec('a1', 0xd9a441), (math.radians(70), 0, .06)); almofada(640, T+180, 190, 420, 400, 140, tec('a2', 0xe8e0d0), (math.radians(68), 0, -.08)); caixa(930, T, 60, 330, 34, 300, tec('mt', 0x5b7460), 14, 6); caixa(932, T+34, 62, 326, 34, 296, tec('mt2', 0xe8e0d0), 14, 6); planta(L+470, 0, 200, 2.6, CER, 30, 260); tapete(-250, 560, L+500, 1200); extraT = 330
elif ID in ('estante', 'estanteP', 'estanteAlt', 'colmeia', 'escada', 'livre'):
    sala({'estante': 0x54727f, 'estanteP': 0x7d8a72, 'estanteAlt': 0xa7745c, 'colmeia': 0xb08d5a, 'escada': 0x6f8790, 'livre': 0x8fa08c}[ID]); recheia('sala'); planta(L+430 if ID != 'escada' else -360, 0, 220, 2.5, CER, 30, 260); tapete(-250, 520, L+500, 1200); DIR = (.36, -1, .10) if T > 1300 else DIR
    if ID == 'colmeia': vaso(250, T, 170, 230, 75, CERV, 0); ramos(250, T+200, 170, 330); quadro(600, T, 30, 330, 430, 0x3f6470); extraT = 440
elif ID in ('aereoNicho', 'nichoDuplo', 'nichoCubo', 'kitCubo'):
    sala({'aereoNicho': 0xa7806a, 'nichoDuplo': 0x7d8a72, 'nichoCubo': 0xb08d5a, 'kitCubo': 0x54727f}[ID]); recheia('sala'); sofa(L/2-1050, 40, 2100, {'aereoNicho': 0x55707a, 'nichoDuplo': 0xcfc4b2, 'nichoCubo': 0x4a5a58, 'kitCubo': 0xc4a98a}[ID]); DIR = (.36, -1, .03); chaoY = 640; folga = 1.02
elif ID == 'cabeceiraGav':
    sala(0x6f8790); recheia('quarto'); cama(L/2-690, 1380, 0xc98f6b, False, madeira('camaE', 0x9a7a5a, 0x6b4e36)); almofada(L/2-330, 600, 215, 640, 430, 170, tec('trav', 0xfbf9f4), (math.radians(62), 0, 0)); luminaria(L*.06+20, T, 150, .8) if False else None; DIR = (.36, -1, .12); chaoY = 480
elif ID == 'toalheiro':
    sala(0xa9b8b4, rod=False); azulejo(0, 2600, 0x5b8088, w=150, h=150); recheia('banho'); planta(-330, 0, 230, 2.6, CER, 28, 260); vaso(175, T, 150, 170, 60, CER, 0); cesto(L+140, 0, 260, 340, 420, 320); extraT = 180; DIR = (.4, -1, .04)
elif ID == 'penteadeira':
    sala(0xb58a78); espelho(450, 1270, 330); banqueta(450, 520); [vaso(130+i*85, T, 130, 80+30*(i % 2), 27, m, 1) for i, m in enumerate((CER, mat('perf', 0xd9a88f, .1, trans=.6), CERV))]; luminaria(790, T, 170, .9); chaoY = 0; extraT = 880; tapete(-100, 350, 1200, 1000)
elif ID == 'escrivaninha':
    sala(0x7d918a); recheia('sala'); ALM = mat('note', 0xb4b7ba, .3, .9); yd = max(b['y']+b['h'] for b in SOL if b['d'] > 420 and b['h'] < 60 and b['y'] < 900); caixa(380, yd, 200, 330, 14, 230, ALM, 4); o = caixa(380, yd+14, 196, 330, 215, 7, ALM, 3); caixa(388, yd+22, 203.5, 314, 198, 1, mat('telaN', 0x24435a, .1, coat=1), 0); caixa(402, yd+14, 262, 286, 1.2, 95, PRETO, .4); xicara(810, yd, 330, CERV, .9); luminaria(170, yd, 150, .85) if False else None; cadeira(340, 620, TAM); tapete(-150, 420, 1400, 1200); chaoY = 0; DIR = (.55, -1, .22)
elif ID == 'gavVolante':
    sala(0x54727f); recheia('sala'); md = mat('mesaC', 0xe9e6df, .4); caixa(-900, 755, -10, 1760, 28, 640, md, 2, 3, 'x'); [caixa(a, 0, b, 40, 755, 40, PRETO, 2) for a in (-890, 808) for b in (0, 580)]; planta(400, 783, 180, .8); caixa(-420, 783, 200, 330, 14, 230, INOX, 4); caixa(-420, 797, 196, 330, 215, 7, INOX, 3); caixa(-412, 805, 203.5, 314, 198, 1, mat('telaN', 0x24435a, .1, coat=1), 0); yy = deitados(80, 783, 260, 200, 3); extraT = 350; DIR = (.42, -1, .22)
elif ID == 'bancoSap':
    sala(0xa7806a); recheia('sap'); almofada(200, T+190, 160, 420, 400, 150, tec('a1', 0xd9a441), (math.radians(70), 0, .06)); almofada(500, T+175, 180, 380, 360, 130, tec('a2', 0x3f6470), (math.radians(68), 0, -.05)); planta(L+470, 0, 190, 2.4, CER, 28, 260); espelho(L*.72, 1330, 260); tapete(-150, 480, L+300, 900); extraT = 380

# ---------- luz e câmera ----------
from bpy_extras.object_utils import world_to_camera_view as W2C
w = bpy.data.worlds.new('w'); S.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.93, .96, 1, 1); w.node_tree.nodes['Background'].inputs[1].default_value = .24 if ID != 'cafe' else .3
cx = (X0+L)/2*MM; cy = (DY+T)/2*MM; g = max(1, (L-X0)*MM/1.5, (T-DY)*MM/1.5)
def fit(dirv, lente, mx=.80, my=.84):
    c = bpy.data.cameras.new('c'); c.lens = lente; c.sensor_width = 36; co = bpy.data.objects.new('c', c); C.objects.link(co); S.camera = co; S.render.resolution_x = RW; S.render.resolution_y = RW*3//4
    y0, y1 = (DY if not chaoY else max(chaoY, DY-430)), T+extraT; pts = [Vector((x*MM, -z*MM, y*MM)) for x in (X0, L) for z in (0, P) for y in (y0, T)]+[Vector((x*MM, -z*MM, y1*MM)) for x in ((X0*.8+L*.2), (X0*.2+L*.8)) for z in (P*.3, P*.6)]
    tg = Vector((cx, -P*MM/2, (y0+y1)/2*MM)); d = Vector(dirv).normalized(); r = 1.5
    for _ in range(80):
        co.location = tg+d*r; co.rotation_euler = (-d).to_track_quat('-Z', 'Y').to_euler(); bpy.context.view_layer.update(); q = [W2C(S, co, p) for p in pts]; ax, bx_, ay, by_ = min(p.x for p in q), max(p.x for p in q), min(p.y for p in q), max(p.y for p in q)
        rt = co.matrix_world.to_quaternion(); k = r*36/lente/1000*1000/36*36/36; vw = r*36/lente; tg += rt @ Vector((((ax+bx_)/2-.5)*vw, ((ay+by_)/2-.5)*vw*.75, 0)); e = max((bx_-ax)/mx, (by_-ay)/my)/folga; r *= e**.7
        if abs(e-1) < .004 and abs((ax+bx_)/2-.5) < .004 and abs((ay+by_)/2-.5) < .004: break
    return co, c
if cam:
    c = bpy.data.cameras.new('c'); c.lens = lente; c.sensor_width = 36; co = bpy.data.objects.new('c', c); C.objects.link(co); co.location = cam; co.rotation_euler = (Vector(alvo)-Vector(cam)).to_track_quat('-Z', 'Y').to_euler(); S.camera = co
else: co, c = fit(DIR, 50)
at = Vector((cx, -.2, cy)); tt = ID.startswith('roupeiro') or ID == 'estanteSala'
luz(at+Vector((-2.4*g, -1.75*g, min(1.45*g, 2.2-cy) if tt else 1.35*g)), at, .7*g, 165*g*g, (1, .94, .85), 1.1*g); luz(at+Vector((2.8*g, -3.4*g, .9 if tt else 1.7*g)), at, 2.6*g, 15*g*g, (.88, .94, 1)); luz((cx, -1.7*g, 2.4 if tt else at.z+2.1*g), (cx, -.2, 0), 2*g, 17*g*g, (1, .98, .95))
c.dof.use_dof = True; c.dof.focus_distance = max(.5, (Vector((cx, -P*MM, cy))-co.location).length); c.dof.aperture_fstop = 8
S.render.engine = 'CYCLES'; S.cycles.samples = SPP; S.cycles.use_denoising = True; S.cycles.denoiser = 'OPENIMAGEDENOISE'; S.cycles.max_bounces = 8; S.cycles.device = 'CPU'; S.cycles.use_adaptive_sampling = True; S.cycles.adaptive_threshold = .02
S.view_settings.view_transform = 'AgX'; S.view_settings.look = 'AgX - Medium High Contrast'; S.view_settings.exposure = .45 if ID != 'estanteSala' else .05
S.render.resolution_x = RW; S.render.resolution_y = RW*3//4; S.render.image_settings.file_format = 'JPEG'; S.render.image_settings.quality = 90; S.render.filepath = OUT
bpy.ops.render.render(write_still=True)
