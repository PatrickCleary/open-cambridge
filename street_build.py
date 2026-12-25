"""Bundle the Open Cambridge walk after atlas.py and the three municipal imports."""
import base64,csv,gzip,json,subprocess,hashlib
from pathlib import Path
root=Path(__file__).parent.resolve()
viewer=root/'viewer'
output=root/'walk'
def main():
    if not (root / "atlas.b64").is_file():
        raise SystemExit("Missing atlas.b64. Follow README.md → Rebuild the snapshot. "
                         "Run build.py, buildings.py and atlas.py before street_build.py.")
    atlas=json.loads(gzip.decompress(base64.b64decode((root/'atlas.b64').read_bytes())))
    models={int(r['row']):[r['date'],round(float(r['iou'])*100,1),r['method'],r['tile'],float(r['peak_above_ground_ft'])] for r in csv.DictReader((output/'tiles/models.csv').open())}
    facades=json.loads((output/'tiles/facades.json').read_text()) if (output/'tiles/facades.json').is_file() else {}
    evidence=json.loads((output/'tiles/facade-evidence.json').read_text())
    reviews=json.loads((output/'tiles/observations.json').read_text()) if (output/'tiles/observations.json').is_file() else {}
    parcels=[[p[2],p[1],p[16],p[10]/10,p[11]/10,p[3],p[7],p[5],p[12],p[4]] for p in atlas['p']]
    for b in atlas['b']:
        b.extend([models.get(b[4]),facades.get(str(b[4])),evidence.get(str(b[4])),reviews.get(str(b[4]))])
    data=dict(P=parcels,B=atlas['b'],water=atlas['w'])
    (output/'sites.dat').write_bytes(gzip.compress(json.dumps(data,separators=(',',':'),ensure_ascii=False).encode(),compresslevel=6,mtime=0))
    subprocess.run([str(viewer/'node_modules/.bin/esbuild'),'walk.js','--minify','--bundle','--platform=browser','--outfile=../walk/app.js'],cwd=viewer,check=True)
    bundle=output/'app.js'
    bundle.write_bytes(bundle.read_bytes().replace(b'@@SITES@@',hashlib.sha256((output/'sites.dat').read_bytes()).hexdigest()[:12].encode())
        .replace(b'@@ADDRESSES@@',hashlib.sha256((output/'addresses.json.gz').read_bytes()).hexdigest()[:12].encode()))
    v=hashlib.sha256((output/'app.js').read_bytes()).hexdigest()[:10]
    (root/'walk.html').write_text((viewer/'walk.html').read_text().replace('@@APP@@','walk/app.js?v='+v))
    subprocess.run([str(viewer/'node_modules/.bin/esbuild'),'streets.js','--minify','--bundle','--platform=browser','--outfile=../walk/traffic.js'],cwd=viewer,check=True)
    bundle=output/'traffic.js'
    bundle.write_bytes(bundle.read_bytes().replace(b'@@SITES@@',hashlib.sha256((output/'sites.dat').read_bytes()).hexdigest()[:12].encode()))
    v=hashlib.sha256((output/'traffic.js').read_bytes()).hexdigest()[:10]
    (root/'streets.html').write_text((viewer/'streets.html').read_text().replace('@@TRAFFIC@@','walk/traffic.js?v='+v))
    print(len(parcels),len(atlas['b']),len(models),len(facades))
if __name__=='__main__':main()
