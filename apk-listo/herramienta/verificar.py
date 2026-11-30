"""Verificador independiente del APK: DEX (checksums, tablas, bytecode), alineación ZIP y firma v2."""
import struct, zlib, hashlib, zipfile, sys
apk_path = sys.argv[1]
apk = open(apk_path, 'rb').read()
z = zipfile.ZipFile(apk_path)
ok = True
def check(cond, msg):
    global ok
    print(('  ✔ ' if cond else '  ✘ ') + msg); ok &= bool(cond)

# ---------- DEX ----------
print('DEX')
d = z.read('classes.dex')
check(d[:8] == b'dex\n035\x00', 'magic dex 035')
check(struct.unpack('<I', d[8:12])[0] == zlib.adler32(d[12:]) & 0xffffffff, 'checksum adler32')
check(d[12:32] == hashlib.sha1(d[32:]).digest(), 'firma SHA-1')
(fs, hs, endian, _, _, map_off, ns, so, nt, to, np_, po, nf, fo, nm, mo, nc, co, dsz, doff) = struct.unpack('<20I', d[32:112])
check(fs == len(d) and hs == 0x70 and endian == 0x12345678, 'tamaño/cabecera/endian')
check(doff + dsz == fs, 'sección data llega al final')
def uleb(p):
    r = s = 0
    while True:
        b = d[p]; p += 1; r |= (b & 0x7f) << s; s += 7
        if b < 0x80: return r, p
S = []
for i in range(ns):
    off = struct.unpack('<I', d[so + 4 * i:so + 4 * i + 4])[0]
    n, p = uleb(off); s = d[p:p + n].decode(); check(d[p + n] == 0, f'string nul {s!r}') if d[p + n] else None; S.append(s)
check(S == sorted(S, key=lambda x: x.encode('utf-16-be')), f'{ns} strings ordenados')
Ty = [S[struct.unpack('<I', d[to + 4 * i:to + 4 * i + 4])[0]] for i in range(nt)]
check(all(struct.unpack('<I', d[to + 4 * i:to + 4 * i + 4])[0] < struct.unpack('<I', d[to + 4 * i + 4:to + 4 * i + 8])[0] for i in range(nt - 1)), f'{nt} tipos ordenados')
def tl(off):
    if not off: return []
    n = struct.unpack('<I', d[off:off + 4])[0]; check(off % 4 == 0, 'type_list alineada') if off % 4 else None
    return [Ty[x] for x in struct.unpack('<%dH' % n, d[off + 4:off + 4 + 2 * n])]
Pr = []
for i in range(np_):
    sh, ret, par = struct.unpack('<III', d[po + 12 * i:po + 12 * i + 12])
    params = tl(par); Pr.append((S[sh], Ty[ret], params))
    exp = ''.join('L' if t[0] in 'L[' else t for t in [Ty[ret]] + params)
    check(exp == S[sh], f'shorty {S[sh]} = ({",".join(params)}){Ty[ret]}')
Me = []
for i in range(nm):
    c, p, n = struct.unpack('<HHI', d[mo + 8 * i:mo + 8 * i + 8]); Me.append((Ty[c], S[n], Pr[p]))
keys = [struct.unpack('<HHI', d[mo + 8 * i:mo + 8 * i + 8]) for i in range(nm)]
check(all((a[0], a[2], a[1]) < (b[0], b[2], b[1]) for a, b in zip(keys, keys[1:])), f'{nm} métodos ordenados')
Fi = []
for i in range(nf):
    c, t, n = struct.unpack('<HHI', d[fo + 8 * i:fo + 8 * i + 8]); Fi.append((Ty[c], S[n], Ty[t]))
ncls = struct.unpack('<I', d[0x60:0x64])[0]
metodos = []
for ci in range(ncls):
    cls, acc, sup, itf, src, ann, cdo, sv = struct.unpack('<8I', d[co + 32 * ci:co + 32 * ci + 32])
    print(f'  clase {Ty[cls]} extends {Ty[sup]}')
    p = cdo
    sf, p = uleb(p); inf, p = uleb(p); dm, p = uleb(p); vm, p = uleb(p)
    fidx = 0
    for _ in range(inf):
        x, p = uleb(p); fidx += x; a, p = uleb(p); print('  campo', Fi[fidx], hex(a)); check(Fi[fidx][0] == Ty[cls], '    campo de esta clase')
    idx = 0
    for k in range(dm + vm):
        if k == dm: idx = 0
        x, p = uleb(p); idx += x; a, p = uleb(p); c, p = uleb(p); metodos.append((Me[idx], a, c))
        check(Me[idx][0] == Ty[cls], f'    método {Me[idx][1]} pertenece a esta clase')
# opcodes: (nombre, unidades, formato)
OPS = {0x0e: ('return-void', 1, '10x'), 0x12: ('const/4', 1, '11n'), 0x14: ('const', 3, '31i'), 0x1a: ('const-string', 2, '21c'),
       0x22: ('new-instance', 2, '21c'), 0x0c: ('move-result-object', 1, '11x'), 0x0a: ('move-result', 1, '11x'),
       0x38: ('if-eqz', 2, '21t'), 0x54: ('iget-object', 2, '22c'), 0x5b: ('iput-object', 2, '22c'),
       0x6e: ('invoke-virtual', 3, '35c'), 0x6f: ('invoke-super', 3, '35c'), 0x70: ('invoke-direct', 3, '35c'),
       0x71: ('invoke-static', 3, '35c'), 0x72: ('invoke-interface', 3, '35c'), 0x0f: ('return', 1, '11x')}
for (m, a, c) in metodos:
    regs, ins, outs, tries, dbg, n = struct.unpack('<HHHHII', d[c:c + 16])
    check(c % 4 == 0, f'code_item alineado: {m[1]}{m[2][2]}')
    print(f'    {m[0]}->{m[1]} regs={regs} ins={ins} outs={outs}')
    code = d[c + 16:c + 16 + 2 * n]; pc = 0; terminado = False
    nparams = 1 + len(m[2][2])
    check(ins == nparams, f'    ins = this + parámetros ({nparams})')
    while pc < n:
        op = code[2 * pc]; b1 = code[2 * pc + 1]
        if op not in OPS: check(False, f'opcode desconocido {op:#x}'); break
        nombre, u, fmt = OPS[op]; w = struct.unpack('<%dH' % u, code[2 * pc:2 * pc + 2 * u])
        if fmt == '35c':
            cnt = b1 >> 4; regsl = [(w[2] >> (4 * i)) & 0xf for i in range(cnt)]
            mm = Me[w[1]]; ex = (0 if nombre == 'invoke-static' else 1) + len(mm[2][2])
            check(cnt == ex and max(regsl) < regs and cnt <= outs, f'      {nombre} {regsl} {mm[0]}->{mm[1]}({",".join(mm[2][2])}){mm[2][1]}')
        elif fmt == '22c':
            A, B = b1 & 0xf, b1 >> 4; check(A < regs and B < regs, f'      {nombre} v{A}, v{B}, {Fi[w[1]]}')
        elif fmt == '21c':
            ref = S[w[1]] if nombre == 'const-string' else Ty[w[1]]; check(b1 < regs, f'      {nombre} v{b1}, {ref}')
        elif fmt == '21t':
            tgt = pc + struct.unpack('<h', struct.pack('<H', w[1]))[0]; check(0 <= tgt < n, f'      {nombre} v{b1} -> {tgt}')
        elif fmt == '31i':
            check(b1 < regs, f'      {nombre} v{b1}, {w[1] | (w[2] << 16):#x}')
        else:
            print(f'      {nombre} {b1 & 0xf if fmt == "11n" else b1}')
        pc += u
    check(code[-2] in (0x0e, 0x0f), '      termina en return')
    check((code[-2] == 0x0f) == (m[2][1] != 'V'), '      tipo de return correcto')
# map list
cnt = struct.unpack('<I', d[map_off:map_off + 4])[0]
items = [struct.unpack('<HHII', d[map_off + 4 + 12 * i:map_off + 16 + 12 * i]) for i in range(cnt)]
offs = [i[3] for i in items]; check(offs == sorted(offs), f'map_list ordenado ({cnt} secciones)')

# ---------- ZIP ----------
print('ZIP')
for info in z.infolist():
    if info.compress_type == zipfile.ZIP_STORED:
        h = info.header_offset; nl, el = struct.unpack('<HH', apk[h + 26:h + 30])
        check((h + 30 + nl + el) % 4 == 0, f'{info.filename} sin comprimir y alineado a 4')
check(z.getinfo('resources.arsc').compress_type == 0, 'resources.arsc sin comprimir (requerido en Android 11+)')
check(z.testzip() is None, 'CRC de todos los archivos')

# ---------- Firma v2 ----------
print('FIRMA v2')
from cryptography import x509
from cryptography.hazmat.primitives import hashes, serialization
from cryptography.hazmat.primitives.asymmetric import padding
eocd = apk.rfind(b'PK\x05\x06'); cd = struct.unpack('<I', apk[eocd + 16:eocd + 20])[0]
check(apk[cd - 16:cd] == b'APK Sig Block 42', 'bloque de firma justo antes del directorio central')
size = struct.unpack('<Q', apk[cd - 24:cd - 16])[0]; start = cd - size - 8
check(struct.unpack('<Q', apk[start:start + 8])[0] == size, 'tamaños del bloque coinciden')
p = start + 8; val = None
while p < cd - 24:
    ln, idv = struct.unpack('<QI', apk[p:p + 12])
    if idv == 0x7109871a: val = apk[p + 12:p + 8 + ln]
    p += 8 + ln
check(val is not None, 'contiene firma v2 (0x7109871a)')
def rd(b, o): n = struct.unpack('<I', b[o:o + 4])[0]; return b[o + 4:o + 4 + n], o + 4 + n
signers, _ = rd(val, 0); signer, _ = rd(signers, 0)
sd, o = rd(signer, 0); sigs, o = rd(signer, o); pub, o = rd(signer, o)
dg, o2 = rd(sd, 0); certs, o2 = rd(sd, o2)
d1, _ = rd(dg, 0); alg = struct.unpack('<I', d1[:4])[0]; digest, _ = rd(d1, 4)
c1, _ = rd(certs, 0); cert = x509.load_der_x509_certificate(c1)
s1, _ = rd(sigs, 0); salg = struct.unpack('<I', s1[:4])[0]; sig, _ = rd(s1, 4)
key = serialization.load_der_public_key(pub)
try:
    key.verify(sig, sd, padding.PKCS1v15(), hashes.SHA256()); check(True, 'firma RSA-SHA256 válida')
except Exception: check(False, 'firma RSA-SHA256 válida')
check(cert.public_key().public_bytes(serialization.Encoding.DER, serialization.PublicFormat.SubjectPublicKeyInfo) == pub, 'certificado = clave pública')
# recalcular digest del contenido (EOCD con offset del bloque)
eocd_b = bytearray(apk[eocd:]); eocd_b[16:20] = struct.pack('<I', start)
chunks = []
for sec in (apk[:start], apk[cd:eocd], bytes(eocd_b)):
    for i in range(0, len(sec), 1 << 20):
        c = sec[i:i + (1 << 20)]; chunks.append(hashlib.sha256(b'\xa5' + struct.pack('<I', len(c)) + c).digest())
top = hashlib.sha256(b'\x5a' + struct.pack('<I', len(chunks)) + b''.join(chunks)).digest()
check(alg == salg == 0x0103 and top == digest, 'digest del contenido coincide (archivo íntegro)')
print('\nRESULTADO:', 'TODO CORRECTO' if ok else 'HAY ERRORES')
