#!/usr/bin/env python3
"""Arma un APK de Android sin el SDK: DEX + manifiesto binario + resources.arsc,
lo alinea y lo firma con APK Signature Scheme v2.
Uso: build_apk.py <carpeta_www> <icono.png> <salida.apk> <keystore_dir>"""
import struct, zlib, hashlib, sys, os, io, zipfile, datetime

PKG = 'com.razas.perros'
CLS = 'Lcom/razas/perros/MainActivity;'
ACT = 'com.razas.perros.MainActivity'
LABEL = 'Razas de Perros'
URL = 'file:///android_asset/www/index.html'

# ============================ DEX ============================
def uleb(n):
    out = bytearray()
    while True:
        b = n & 0x7f; n >>= 7
        if n: out.append(b | 0x80)
        else: out.append(b); return bytes(out)

def build_dex():
    CHR = CLS[:-1] + '$Chrome;'
    T = dict(Activity='Landroid/app/Activity;', Context='Landroid/content/Context;', Bundle='Landroid/os/Bundle;',
             View='Landroid/view/View;', Window='Landroid/view/Window;', WebSettings='Landroid/webkit/WebSettings;',
             WebView='Landroid/webkit/WebView;', Main=CLS, String='Ljava/lang/String;', V='V', Z='Z', I='I',
             WCC='Landroid/webkit/WebChromeClient;', FCP='Landroid/webkit/WebChromeClient$FileChooserParams;',
             VC='Landroid/webkit/ValueCallback;', Intent='Landroid/content/Intent;', UriA='[Landroid/net/Uri;',
             Object='Ljava/lang/Object;', Chrome=CHR)
    P = dict(V=('V', 'V', []), VBundle=('VL', 'V', ['Bundle']), VContext=('VL', 'V', ['Context']),
             VView=('VL', 'V', ['View']), VString=('VL', 'V', ['String']), VZ=('VZ', 'V', ['Z']),
             VI=('VI', 'V', ['I']), Z=('Z', 'Z', []), ZI=('ZI', 'Z', ['I']),
             WS=('L', 'WebSettings', []), Win=('L', 'Window', []),
             VMain=('VL', 'V', ['Main']), ZShow=('ZLLL', 'Z', ['WebView', 'VC', 'FCP']), Intent0=('L', 'Intent', []),
             VIntentI=('VLI', 'V', ['Intent', 'I']), UriIIntent=('LIL', 'UriA', ['I', 'Intent']),
             VObject=('VL', 'V', ['Object']), VIIIntent=('VIIL', 'V', ['I', 'I', 'Intent']), VWCC=('VL', 'V', ['WCC']))
    M = dict(
        act_init=('Activity', '<init>', 'V'), act_back=('Activity', 'onBackPressed', 'V'),
        act_create=('Activity', 'onCreate', 'VBundle'), act_setcv=('Activity', 'setContentView', 'VView'),
        act_reqwf=('Activity', 'requestWindowFeature', 'ZI'), act_getwin=('Activity', 'getWindow', 'Win'),
        act_safr=('Activity', 'startActivityForResult', 'VIntentI'),
        win_sbc=('Window', 'setStatusBarColor', 'VI'),
        ws_dom=('WebSettings', 'setDomStorageEnabled', 'VZ'), ws_js=('WebSettings', 'setJavaScriptEnabled', 'VZ'),
        wv_init=('WebView', '<init>', 'VContext'), wv_canback=('WebView', 'canGoBack', 'Z'),
        wv_settings=('WebView', 'getSettings', 'WS'), wv_goback=('WebView', 'goBack', 'V'),
        wv_load=('WebView', 'loadUrl', 'VString'), wv_setwcc=('WebView', 'setWebChromeClient', 'VWCC'),
        wcc_init=('WCC', '<init>', 'V'), fcp_intent=('FCP', 'createIntent', 'Intent0'),
        fcp_parse=('FCP', 'parseResult', 'UriIIntent'), vc_recv=('VC', 'onReceiveValue', 'VObject'),
        main_init=('Main', '<init>', 'V'), main_back=('Main', 'onBackPressed', 'V'), main_create=('Main', 'onCreate', 'VBundle'),
        main_result=('Main', 'onActivityResult', 'VIIIntent'),
        chr_init=('Chrome', '<init>', 'VMain'), chr_show=('Chrome', 'onShowFileChooser', 'ZShow'))
    F = dict(web=('Main', 'web', 'WebView'), cb=('Main', 'cb', 'VC'), a=('Chrome', 'a', 'Main'))

    strings = set(T.values()) | {p[0] for p in P.values()} | {m[1] for m in M.values()} | {f[1] for f in F.values()} | {URL}
    strings = sorted(strings, key=lambda s: s.encode('utf-16-be'))
    sidx = {s: i for i, s in enumerate(strings)}
    types = sorted(set(T.values()), key=lambda s: sidx[s])
    tidx = {s: i for i, s in enumerate(types)}
    t = lambda k: tidx[T[k]]
    protos = sorted(P.keys(), key=lambda k: (t(P[k][1]), [t(x) for x in P[k][2]]))
    pidx = {k: i for i, k in enumerate(protos)}
    methods = sorted(M.keys(), key=lambda k: (t(M[k][0]), sidx[M[k][1]], pidx[M[k][2]]))
    midx = {k: i for i, k in enumerate(methods)}
    fields = sorted(F.keys(), key=lambda k: (t(F[k][0]), sidx[F[k][1]], t(F[k][2])))
    fidx = {k: i for i, k in enumerate(fields)}
    m = lambda k: struct.pack('<H', midx[k])
    f = lambda k: struct.pack('<H', fidx[k])

    # ----- bytecode -----
    c_init = (1, 1, 1, b'\x70\x10' + m('act_init') + b'\x00\x00' + b'\x0e\x00')
    color = 0xFF2B1D14
    code = b''.join([   # onCreate: v0 v1 v2, p0=v3 p1=v4
        b'\x6f\x20' + m('act_create') + b'\x43\x00',            # super.onCreate
        b'\x12\x12',                                            # const/4 v2, 1
        b'\x6e\x20' + m('act_reqwf') + b'\x23\x00',             # requestWindowFeature(1)
        b'\x6e\x10' + m('act_getwin') + b'\x03\x00', b'\x0c\x01',
        b'\x14\x00' + struct.pack('<I', color),
        b'\x6e\x20' + m('win_sbc') + b'\x01\x00',               # setStatusBarColor
        b'\x22\x00' + struct.pack('<H', t('WebView')),          # v0 = new WebView(this)
        b'\x70\x20' + m('wv_init') + b'\x30\x00',
        b'\x5b\x30' + f('web'),                                 # this.web = v0
        b'\x22\x01' + struct.pack('<H', t('Chrome')),           # v1 = new Chrome(this)
        b'\x70\x20' + m('chr_init') + b'\x31\x00',
        b'\x6e\x20' + m('wv_setwcc') + b'\x10\x00',             # v0.setWebChromeClient(v1)
        b'\x6e\x10' + m('wv_settings') + b'\x00\x00', b'\x0c\x01',
        b'\x6e\x20' + m('ws_js') + b'\x21\x00',
        b'\x6e\x20' + m('ws_dom') + b'\x21\x00',
        b'\x6e\x20' + m('act_setcv') + b'\x03\x00',
        b'\x1a\x01' + struct.pack('<H', sidx[URL]),
        b'\x6e\x20' + m('wv_load') + b'\x10\x00',
        b'\x0e\x00',
    ])
    c_create = (5, 2, 2, code)
    code = b''.join([   # onBackPressed: v0 v1, p0=v2
        b'\x54\x20' + f('web'), b'\x6e\x10' + m('wv_canback') + b'\x00\x00', b'\x0a\x01',
        b'\x38\x01\x06\x00', b'\x6e\x10' + m('wv_goback') + b'\x00\x00', b'\x0e\x00',
        b'\x6f\x10' + m('act_back') + b'\x02\x00', b'\x0e\x00',
    ])
    c_back = (3, 1, 1, code)
    code = b''.join([   # onActivityResult(req, res, data): v0 v1, p0=v2 p1=v3 p2=v4 p3=v5
        b'\x54\x20' + f('cb'),                                  # 0: v0 = this.cb
        b'\x38\x00\x0c\x00',                                    # 2: if-eqz v0 -> 14
        b'\x71\x20' + m('fcp_parse') + b'\x54\x00',             # 4: parseResult(res, data)
        b'\x0c\x01',                                            # 7: move-result-object v1
        b'\x72\x20' + m('vc_recv') + b'\x10\x00',               # 8: v0.onReceiveValue(v1)
        b'\x12\x01',                                            # 11: const/4 v1, 0
        b'\x5b\x21' + f('cb'),                                  # 12: this.cb = null
        b'\x0e\x00',                                            # 14
    ])
    c_result = (6, 4, 2, code)
    c_chr_init = (2, 2, 1, b'\x70\x10' + m('wcc_init') + b'\x00\x00' + b'\x5b\x01' + f('a') + b'\x0e\x00')
    code = b''.join([   # onShowFileChooser(wv, cb, params): v0 v1, p0=v2 p1=v3 p2=v4 p3=v5
        b'\x54\x20' + f('a'),                                   # v0 = this.a (activity)
        b'\x54\x01' + f('cb'),                                  # v1 = v0.cb (previous callback)
        b'\x38\x01\x06\x00',                                    # if-eqz v1 -> skip cancel (+6)
        b'\x12\x03',                                            # const/4 v3, 0
        b'\x72\x20' + m('vc_recv') + b'\x31\x00',               # v1.onReceiveValue(null)
        b'\x5b\x04' + f('cb'),                                  # v0.cb = p2
        b'\x6e\x10' + m('fcp_intent') + b'\x05\x00',            # p3.createIntent()
        b'\x0c\x01',
        b'\x12\x13',                                            # const/4 v3, 1
        b'\x6e\x30' + m('act_safr') + b'\x10\x03',              # v0.startActivityForResult(v1, 1)
        b'\x12\x10', b'\x0f\x00',                               # return true
    ])
    c_show = (6, 4, 3, code)

    # ----- layout -----
    HDR = 0x70
    n_s, n_t, n_p, n_f, n_m = len(strings), len(types), len(protos), len(fields), len(methods)
    off_s = HDR; off_t = off_s + 4 * n_s; off_p = off_t + 4 * n_t; off_f = off_p + 12 * n_p
    off_m = off_f + 8 * n_f; off_c = off_m + 8 * n_m; data_off = off_c + 32 * 2
    data = bytearray()
    def align(a):
        while (data_off + len(data)) % a: data.append(0)
    codes = dict(init=c_init, create=c_create, back=c_back, result=c_result, chr_init=c_chr_init, show=c_show)
    code_offs = {}
    for name, (regs, ins, outs, insns) in codes.items():
        assert len(insns) % 2 == 0
        align(4); code_offs[name] = data_off + len(data)
        data += struct.pack('<HHHHII', regs, ins, outs, 0, 0, len(insns) // 2) + insns
    code_start = code_offs['init']
    align(4); tl_start = data_off + len(data); tl_offs = {}
    for k in protos:
        params = tuple(P[k][2])
        if not params or params in tl_offs: continue
        align(4); tl_offs[params] = data_off + len(data)
        data += struct.pack('<I', len(params)) + b''.join(struct.pack('<H', t(x)) for x in params)
    n_tl = len(tl_offs)
    sd_start = data_off + len(data); s_offs = []
    for s in strings:
        s_offs.append(data_off + len(data))
        data += uleb(len(s)) + s.encode('utf-8') + b'\x00'

    def class_data(inst_fields, direct, virtual):
        out = uleb(0) + uleb(len(inst_fields)) + uleb(len(direct)) + uleb(len(virtual))
        prev = 0
        for k, acc in sorted(inst_fields, key=lambda x: fidx[x[0]]):
            out += uleb(fidx[k] - prev) + uleb(acc); prev = fidx[k]
        for lst in (direct, virtual):
            prev = 0
            for k, acc, c in sorted(lst, key=lambda x: midx[x[0]]):
                out += uleb(midx[k] - prev) + uleb(acc) + uleb(code_offs[c]); prev = midx[k]
        return out
    cd_main = data_off + len(data)
    data += class_data([('web', 0x2), ('cb', 0x1)], [('main_init', 0x10001, 'init')],
                       [('main_back', 0x1, 'back'), ('main_create', 0x4, 'create'), ('main_result', 0x4, 'result')])
    cd_chr = data_off + len(data)
    data += class_data([('a', 0x12)], [('chr_init', 0x10001, 'chr_init')], [('chr_show', 0x1, 'show')])
    align(4); map_off = data_off + len(data)
    items = [(0x0000, 1, 0), (0x0001, n_s, off_s), (0x0002, n_t, off_t), (0x0003, n_p, off_p), (0x0004, n_f, off_f),
             (0x0005, n_m, off_m), (0x0006, 2, off_c), (0x2001, len(codes), code_start), (0x1001, n_tl, tl_start),
             (0x2002, n_s, sd_start), (0x2000, 2, cd_main), (0x1000, 1, map_off)]
    data += struct.pack('<I', len(items)) + b''.join(struct.pack('<HHII', ty, 0, n, o) for ty, n, o in items)
    align(4)

    body = bytearray()
    body += b''.join(struct.pack('<I', o) for o in s_offs)
    body += b''.join(struct.pack('<I', sidx[s]) for s in types)
    for k in protos:
        sh, ret, params = P[k]
        body += struct.pack('<III', sidx[sh], t(ret), tl_offs[tuple(params)] if params else 0)
    for k in fields:
        c, n, ty = F[k]; body += struct.pack('<HHI', t(c), t(ty), sidx[n])
    for k in methods:
        c, n, pr = M[k]; body += struct.pack('<HHI', t(c), pidx[pr], sidx[n])
    body += struct.pack('<IIIIIIII', tidx[CLS], 0x1, t('Activity'), 0, 0xffffffff, 0, cd_main, 0)
    body += struct.pack('<IIIIIIII', tidx[CHR], 0x0, t('WCC'), 0, 0xffffffff, 0, cd_chr, 0)
    assert HDR + len(body) == data_off
    file_size = data_off + len(data)
    hdr = bytearray(b'dex\n035\x00' + b'\x00' * 24)
    hdr += struct.pack('<IIIIII', file_size, HDR, 0x12345678, 0, 0, map_off)
    hdr += struct.pack('<IIIIIIIIIIIIII', n_s, off_s, n_t, off_t, n_p, off_p, n_f, off_f, n_m, off_m, 2, off_c,
                       len(data), data_off)
    dex = bytearray(hdr + body + data)
    dex[12:32] = hashlib.sha1(dex[32:]).digest()
    dex[8:12] = struct.pack('<I', zlib.adler32(bytes(dex[12:])) & 0xffffffff)
    return bytes(dex)

# ===================== String pool (UTF-16) =====================
def string_pool(strs):
    offs, blob = [], bytearray()
    for s in strs:
        offs.append(len(blob))
        e = s.encode('utf-16-le'); blob += struct.pack('<H', len(s)) + e + b'\x00\x00'
    while len(blob) % 4: blob += b'\x00'
    hs = 28; start = hs + 4 * len(strs)
    return struct.pack('<HHIIIIII', 0x0001, hs, start + len(blob), len(strs), 0, 0, start, 0) + \
        b''.join(struct.pack('<I', o) for o in offs) + bytes(blob)

# ===================== AndroidManifest.xml =====================
ANDROID_NS = 'http://schemas.android.com/apk/res/android'
ATTR = {'theme': 0x01010000, 'label': 0x01010001, 'icon': 0x01010002, 'name': 0x01010003, 'exported': 0x01010010,
        'configChanges': 0x0101001f, 'minSdkVersion': 0x0101020c, 'versionCode': 0x0101021b,
        'versionName': 0x0101021c, 'windowSoftInputMode': 0x0101022b, 'targetSdkVersion': 0x01010270,
        'hardwareAccelerated': 0x010102d3, 'usesCleartextTraffic': 0x010104ec}
STR, INT, HEX, BOOL, REF = 0x03, 0x10, 0x11, 0x12, 0x01

def build_manifest(icon_id):
    tree = ('manifest', [(None, 'package', STR, PKG), ('a', 'versionCode', INT, 1), ('a', 'versionName', STR, '1.0.0')], [
        ('uses-sdk', [('a', 'minSdkVersion', INT, 24), ('a', 'targetSdkVersion', INT, 34)], []),
        ('uses-permission', [('a', 'name', STR, 'android.permission.INTERNET')], []),
        ('application', [('a', 'label', STR, LABEL), ('a', 'icon', REF, icon_id), ('a', 'hardwareAccelerated', BOOL, True),
                         ('a', 'usesCleartextTraffic', BOOL, True)], [
            ('activity', [('a', 'name', STR, ACT), ('a', 'exported', BOOL, True), ('a', 'configChanges', HEX, 0x4a0),
                          ('a', 'windowSoftInputMode', HEX, 0x10)], [
                ('intent-filter', [], [
                    ('action', [('a', 'name', STR, 'android.intent.action.MAIN')], []),
                    ('category', [('a', 'name', STR, 'android.intent.category.LAUNCHER')], [])])])])])
    attr_names = list(ATTR.keys())
    strs = list(attr_names)
    def add(s):
        if s not in strs: strs.append(s)
        return strs.index(s)
    def collect(node):
        tag, attrs, kids = node; add(tag)
        for ns, n, ty, v in attrs:
            add(n)
            if ty == STR: add(v)
        for k in kids: collect(k)
    add('android'); add(ANDROID_NS); collect(tree)
    S = lambda s: strs.index(s)
    chunks = bytearray()
    chunks += struct.pack('<HHIIIII', 0x0100, 16, 24, 1, 0xffffffff, S('android'), S(ANDROID_NS))
    def emit(node):
        tag, attrs, kids = node
        enc = []
        for ns, n, ty, v in sorted(attrs, key=lambda a: ATTR.get(a[1], 0xffffffff) if a[0] else 0xfffffffe):
            nsi = S(ANDROID_NS) if ns else 0xffffffff
            if ty == STR: raw, data = S(v), S(v)
            elif ty == BOOL: raw, data = 0xffffffff, 0xffffffff if v else 0
            else: raw, data = 0xffffffff, v
            enc.append(struct.pack('<IIIHBBI', nsi, S(n), raw, 8, 0, ty, data))
        body = struct.pack('<IIHHHHHH', 0xffffffff, S(tag), 20, 20, len(enc), 0, 0, 0) + b''.join(enc)
        chunks.extend(struct.pack('<HHIII', 0x0102, 16, 16 + len(body), 1, 0xffffffff) + body)
        for k in kids: emit(k)
        chunks.extend(struct.pack('<HHIIIII', 0x0103, 16, 24, 1, 0xffffffff, 0xffffffff, S(tag)))
    emit(tree)
    chunks += struct.pack('<HHIIIII', 0x0101, 16, 24, 1, 0xffffffff, S('android'), S(ANDROID_NS))
    pool = string_pool(strs)
    resmap = struct.pack('<HHI', 0x0180, 8, 8 + 4 * len(attr_names)) + b''.join(struct.pack('<I', ATTR[a]) for a in attr_names)
    body = pool + resmap + bytes(chunks)
    return struct.pack('<HHI', 0x0003, 8, 8 + len(body)) + body

# ===================== resources.arsc =====================
def build_arsc(icon_path):
    gpool = string_pool([icon_path])
    tstr = string_pool(['drawable']); kstr = string_pool(['ic_launcher'])
    spec = struct.pack('<HHIBBHI', 0x0202, 16, 16 + 4, 1, 0, 0, 1) + struct.pack('<I', 0)
    config = struct.pack('<I', 64) + b'\x00' * 60
    hs = 20 + len(config)
    entries = struct.pack('<HHI', 8, 0, 0) + struct.pack('<HBBI', 8, 0, 0x03, 0)
    start = hs + 4
    typ = struct.pack('<HHIBBHII', 0x0201, hs, start + len(entries), 1, 0, 0, 1, start) + config + struct.pack('<I', 0) + entries
    name = PKG.encode('utf-16-le').ljust(256, b'\x00')
    phs = 288
    pkg_body = tstr + kstr + spec + typ
    pkg = struct.pack('<HHII', 0x0200, phs, phs + len(pkg_body), 0x7f) + name + \
        struct.pack('<IIIII', phs, 1, phs + len(tstr), 1, 0) + pkg_body
    body = gpool + pkg
    return struct.pack('<HHII', 0x0002, 12, 12 + len(body), 1) + body, 0x7f010000

# ===================== ZIP alineado =====================
def build_zip(files):
    buf = io.BytesIO()
    with zipfile.ZipFile(buf, 'w') as z:
        for name, data, stored in files:
            zi = zipfile.ZipInfo(name, date_time=(2026, 1, 1, 0, 0, 0))
            zi.create_system = 0
            if stored:
                zi.compress_type = zipfile.ZIP_STORED
                off = z.fp.tell() + 30 + len(name.encode())
                pad = (-(off + 6)) % 4  # extra 0xD935: id(2)+len(2)+align(2)+pad
                zi.extra = struct.pack('<HHH', 0xD935, 2 + pad, 4) + b'\x00' * pad
            else:
                zi.compress_type = zipfile.ZIP_DEFLATED
            z.writestr(zi, data)
    return buf.getvalue()

# ===================== Firma v2 =====================
def lp(b): return struct.pack('<I', len(b)) + b

def sign_v2(apk, key, cert_der):
    from cryptography.hazmat.primitives import hashes, serialization
    from cryptography.hazmat.primitives.asymmetric import padding
    eocd = apk.rfind(b'PK\x05\x06')
    cd_off = struct.unpack('<I', apk[eocd + 16:eocd + 20])[0]
    sections = [apk[:cd_off], apk[cd_off:eocd], apk[eocd:]]
    chunks = []
    for sec in sections:
        for i in range(0, len(sec), 1 << 20):
            c = sec[i:i + (1 << 20)]
            chunks.append(hashlib.sha256(b'\xa5' + struct.pack('<I', len(c)) + c).digest())
    top = hashlib.sha256(b'\x5a' + struct.pack('<I', len(chunks)) + b''.join(chunks)).digest()
    ALG = 0x0103
    digests = lp(lp(struct.pack('<I', ALG) + lp(top)))
    certs = lp(lp(cert_der))
    signed_data = digests + certs + lp(b'')
    sig = key.sign(signed_data, padding.PKCS1v15(), hashes.SHA256())
    pub = key.public_key().public_bytes(serialization.Encoding.DER, serialization.PublicFormat.SubjectPublicKeyInfo)
    signer = lp(signed_data) + lp(lp(struct.pack('<I', ALG) + lp(sig))) + lp(pub)
    value = lp(lp(signer))
    pair = struct.pack('<QI', 4 + len(value), 0x7109871a) + value
    size = len(pair) + 8 + 16
    block = struct.pack('<Q', size) + pair + struct.pack('<Q', size) + b'APK Sig Block 42'
    new_eocd = bytearray(apk[eocd:]); new_eocd[16:20] = struct.pack('<I', cd_off + len(block))
    return apk[:cd_off] + block + apk[cd_off:eocd] + bytes(new_eocd)

def load_or_make_key(d):
    from cryptography import x509
    from cryptography.x509.oid import NameOID
    from cryptography.hazmat.primitives import hashes, serialization
    from cryptography.hazmat.primitives.asymmetric import rsa
    os.makedirs(d, exist_ok=True)
    kp, cp = os.path.join(d, 'clave.pem'), os.path.join(d, 'certificado.der')
    if os.path.exists(kp):
        key = serialization.load_pem_private_key(open(kp, 'rb').read(), None)
        return key, open(cp, 'rb').read()
    key = rsa.generate_private_key(public_exponent=65537, key_size=2048)
    name = x509.Name([x509.NameAttribute(NameOID.COMMON_NAME, 'Razas de Perros')])
    now = datetime.datetime(2026, 1, 1)
    cert = (x509.CertificateBuilder().subject_name(name).issuer_name(name).public_key(key.public_key())
            .serial_number(x509.random_serial_number()).not_valid_before(now)
            .not_valid_after(now + datetime.timedelta(days=365 * 30)).sign(key, hashes.SHA256()))
    open(kp, 'wb').write(key.private_bytes(serialization.Encoding.PEM, serialization.PrivateFormat.PKCS8,
                                           serialization.NoEncryption()))
    der = cert.public_bytes(serialization.Encoding.DER); open(cp, 'wb').write(der)
    return key, der

if __name__ == '__main__':
    www, icon, out, keydir = sys.argv[1:5]
    icon_path = 'res/drawable/ic_launcher.png'
    arsc, icon_id = build_arsc(icon_path)
    files = [('AndroidManifest.xml', build_manifest(icon_id), False), ('classes.dex', build_dex(), False),
             ('resources.arsc', arsc, True), (icon_path, open(icon, 'rb').read(), True)]
    for f in sorted(os.listdir(www)):
        files.append(('assets/www/' + f, open(os.path.join(www, f), 'rb').read(), False))
    apk = build_zip(files)
    key, cert = load_or_make_key(keydir)
    open(out, 'wb').write(sign_v2(apk, key, cert))
    print('APK:', out, len(open(out, 'rb').read()), 'bytes')
