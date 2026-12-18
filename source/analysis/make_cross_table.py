import json
from pathlib import Path
ROOT=Path(__file__).resolve().parent
W=json.loads((ROOT/'whisper_65s.json').read_text(encoding='utf8'))
B=json.loads((ROOT/'forced_align_vocals.json').read_text(encoding='utf8'))
Lg=json.loads((ROOT/'forced_align_large.json').read_text(encoding='utf8'))
M=json.loads((ROOT/'forced_align_mms.json').read_text(encoding='utf8'))
ww=[(w['word'].strip().lower().strip('.,!?;'), w['start']) for s in W['segments'] for w in s['words']]
def align_get(js, lid, word, occ=0):
    for ln in js['lines']:
        if ln['id']==lid:
            hits=[w['start'] for w in ln['words'] if w['text'].lower()==word]
            if len(hits)>occ: return hits[occ]
    return None
# (lid, display, final, aligner word, occurrence, whisper-start candidates)
rows=[
 ('L01','Switch',0.180,'switch',0,[0.0]),('L02','Remember',1.920,'remember',0,[1.84]),('L02','PROTECTION',3.330,'protection',0,[3.18]),('L03','Lay',4.000,'lay',0,[3.90]),
 ('L04','And',5.290,'and',0,[5.34]),('L04','OBJECT',6.600,'object',0,[6.28]),('L05','Fill',7.440,'fill',0,[7.56]),('L06','INITIALIZATION',10.250,'initialization',0,[10.40]),('L07','Set',11.280,'set',0,[11.16]),
 ('L08','And',12.970,'and',0,[12.88]),('L08','SIMULATION',13.940,'simulation',0,[13.96]),('L09','If',29.880,'if',0,[29.56]),('L10','Then',31.440,'then',0,[31.34]),('L10','DIMENSION',32.840,'dimension',0,[32.76]),('L11','If',33.600,'if',0,[33.38]),
 ('L12','Then',35.140,'then',0,[34.94]),('L12','CIRCUMFERENCE',36.510,'circumference',0,[36.40]),('L13','If',37.280,'if',0,[37.24]),('L14','Then',38.820,'then',0,[38.74]),('L14','TANGENTS',40.500,'tangents',0,[40.32]),
 ('L15','If',40.880,'if',0,[40.82]),('L16','Then',42.520,'then',0,[42.26]),('L16','LIMITATIONS',43.640,'limitations',0,[43.56]),('L17','Switch',44.390,'switch',0,[43.96]),('L18','AC',46.360,'a',0,[46.22]),('L18','DC',47.380,'d',0,[47.12]),
 ('L19','And',47.870,'and',0,[47.70]),('L19','blind',48.320,'blind',0,[47.96]),('L19','vision',49.240,'vision',0,[48.84]),('L20','So1',49.820,'so',0,[49.58]),('L20','dizzy1',50.150,'dizzy',0,[49.88]),('L20','So2',50.750,'so',1,[50.52]),('L20','dizzy2',51.090,'dizzy',1,[50.80]),
 ('L21','Oh',51.580,'oh',0,[51.38]),('L22','A.D.',53.890,'a',0,[53.58]),('L22','B.C.',54.770,'b',0,[54.50]),('L23','And',55.260,'and',0,[55.04]),('L23','unite',56.640,'unite',0,[56.18]),('L24','So1',57.210,'so',0,[57.08]),('L24','deeply1',57.520,'deeply',0,[57.26]),('L24','So2',58.090,'so',1,[57.94]),('L24','deeply2',58.460,'deeply',1,[58.16]),('L25','If',59.390,'if',0,[58.96])]
print('| item | final | Whisper-65 | w2v2-base | w2v2-large | MMS_FA |')
print('|---|---:|---:|---:|---:|---:|')
for lid,disp,fin,key,occ,whs in rows:
    b=align_get(B,lid,key,occ); l=align_get(Lg,lid,key,occ); m=align_get(M,lid,key,occ)
    fmt=lambda x: f'{x:.2f}' if x is not None else '–'
    print(f'| {lid} {disp} | {fin:.2f} | {fmt(whs[0])} | {fmt(b)} | {fmt(l)} | {fmt(m)} |')
# Whisper differences for 25 line starts
line_whisper={'L01':0.00,'L02':1.84,'L03':3.90,'L04':5.34,'L05':7.56,'L06':10.40,'L07':11.16,'L08':12.88,'L09':29.56,'L10':31.34,'L11':33.38,'L12':34.94,'L13':37.24,'L14':38.74,'L15':40.82,'L16':42.26,'L17':43.96,'L18':46.22,'L19':47.70,'L20':49.58,'L21':51.38,'L22':53.58,'L23':55.04,'L24':57.08,'L25':58.96}
finals={'L01':0.180,'L02':1.920,'L03':4.000,'L04':5.290,'L05':7.440,'L06':10.250,'L07':11.280,'L08':12.970,'L09':29.880,'L10':31.440,'L11':33.600,'L12':35.140,'L13':37.280,'L14':38.820,'L15':40.880,'L16':42.520,'L17':44.390,'L18':46.200,'L19':47.870,'L20':49.820,'L21':51.580,'L22':53.550,'L23':55.260,'L24':57.210,'L25':59.390}
diffs=[(finals[k]-line_whisper[k]) for k in finals]
print('Whisper line-start diff (final - whisper): mean %.3f, min %.3f, max %.3f, n early %d/25'%(sum(diffs)/len(diffs),min(diffs),max(diffs),sum(1 for d in diffs if d>0)))
print('diffs', {k:round(finals[k]-line_whisper[k],2) for k in finals})
