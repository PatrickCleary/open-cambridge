"""Build the offline citywide viewer and the overlap crosswalk with cached municipal data."""
from pathlib import Path
from collections import Counter
import json,gzip,base64,os,subprocess,sys,csv
from buildings import BUILDINGS, get_archive
from build import ROOT, OUT, read,P,shapefile,shp,shape,np,cross,csvwrite,store
os.chdir(ROOT)
V=ROOT/'viewer'
ORIGIN=(761000,2963000)
def xy(x,y):
    return (round((x-ORIGIN[0])*10),round((y-ORIGIN[1])*10))
def geo(g):
    polys=list(g.geoms) if g.geom_type=='MultiPolygon' else [g]
    return [[[v for p in list(r.coords)[:-1] for v in xy(*p)] for r in [s.exterior,*s.interiors]] for s in polys]
def context():
    streets=[];water=[]
    for name in ("TRANS_Centerlines", "HYDRO_WaterBodies"):
        path=get_archive(name)
        with shapefile.Reader(str(path)) as reader:
            for i in range(len(reader)):
                try: row=reader.shapeRecord(i)
                except shapefile.ShapefileException as err:
                    if 'non-empty' not in str(err):raise
                    print(name,'empty row',i+1)
                    continue
                g=shape(row.shape.__geo_interface__); d=row.record.as_dict()
                if name.startswith('HYDRO'):
                    if d['TYPE'] not in ['WETAREA','FWETAREA']:water.extend(geo(g))
                elif d['Street'] and g.length>75:
                    m=g.length/2; a=g.interpolate(m-25);b=g.interpolate(m+25)
                    streets.append([d.get('Label') or d['Street'],*xy(*g.interpolate(m).coords[0]),round(b.x-a.x,2),round(b.y-a.y,2),round(g.length),d.get('MajorRoad')])
    streets.sort(key=lambda t:(-t[-1],-t[-2]))
    return streets,water
def assemble():
    rec={r['parcel_globalid']:r for r in csv.DictReader((OUT/'cambridge-parcels-fy2027.csv').open())}
    raw,parcels,_=read(P,['GlobalID'])
    sites=[]
    for r,g in zip(raw,parcels):
        id=r['GlobalID']; row=rec[id]
        x,y=xy(*g.representative_point().coords[0])
        sites.append([id,row['ml'],row['cdd_address'],float(row['cdd_land_area_sqft'] or 0),float(row['gis_area_sqft']),row['cdd_use_category'],row['cdd_residential_units'],row['all_base_zones'],row['overlay_names'],row['flags'],x,y,geo(g),row['screened_base_zones'],row['largest_base_zone_pct'],row['pud_field_values'],row['loc_id']])
    # Raw, unrounded footprints for the intersection table. Keep every positive overlap.
    drawings=json.loads((ROOT/'buildings.json').read_text())
    fp=[]
    with shapefile.Reader(str(get_archive(BUILDINGS))) as r:
        for id,h,ty,geom,n in drawings:
            row=r.shapeRecord(n-1)
            assert row.record['BldgID']==id
            p=shape(row.shape.__geo_interface__)
            fp.append(p if p.is_valid else shp.make_valid(p))
    hits=cross(np.asarray(fp,dtype=object),parcels)
    stats=Counter(); lines=[]
    for b,p,edges in zip(drawings,fp,hits):
        id,h,ty,geom,n=b
        pct=[(j,round(sq/p.area*100,4)) for j,_,sq in edges]
        stats['drawn']+=1
        if not h:stats['height_missing']+=1
        if not pct:stats['no_overlap']+=1
        if pct and pct[0][1]<90:stats['top_under_90pct']+=1
        if len(pct)>1 and pct[1][1]>=5:stats['multiple_5pct']+=1
        for j,_,sq in edges:
            lines.append(dict(source_row=n,building_id=id,type=ty,peak_ft=h,parcel_globalid=sites[j][0],ml=sites[j][1],intersection_sqft=round(sq,6),footprint_share_pct=round(100*sq/p.area,6)))
        b[3]=[[[round((v-ORIGIN[i%2])*10) for i,v in enumerate(r)] for r in poly] for poly in geom]
        b.append(pct)
    csvwrite('building-parcel-overlaps.csv',lines)
    stats['overlap_rows']=len(lines)
    print(stats)
    streets,water=context()
    store('viewer-validation.json',dict(parcels=len(sites),street_labels=len(streets),water_polygons=len(water),buildings=dict(stats)))
    return dict(p=sites,b=drawings,w=water,s=streets)
def main():
    tmp=ROOT/'atlas.b64'
    if '--ui-only' not in sys.argv:
        raw=json.dumps(assemble(),separators=(',',':'),ensure_ascii=False,allow_nan=False).encode()
        tmp.write_bytes(base64.b64encode(gzip.compress(raw,compresslevel=6,mtime=0)))
        subprocess.run([sys.executable,'seed.py'],check=True)
    subprocess.run([str(V/'node_modules/.bin/esbuild'),'atlas.js','--bundle','--minify','--outfile=bundle.js'],cwd=V,check=True)
    script=(V/'bundle.js').read_text().replace('</script','<\\/script')
    lic=(V/'node_modules/earcut/LICENSE').read_text()+'\n'+(V/'MINISEARCH-LICENSE').read_text()
    # Linked by addresses.py. Embedded so that search works offline.
    found=base64.b64encode((ROOT/'walk/addresses.json.gz').read_bytes()).decode()
    html=(V/'page.html').read_text().replace('@@JS@@',script).replace('@@LICENSE@@',lic).replace('@@ADDRESSES@@',found).replace('@@B64@@',tmp.read_text())
    (ROOT/'Cambridge.html').write_text(html)
if __name__=='__main__':main()
