import duckdb
db=duckdb.connect('stage.db');db.execute("set threads=4; set memory_limit='2800MB'; set preserve_insertion_order=false")
def load(name,select,table,tail=''):
 print('start',name,flush=True)
 db.execute(f"""create or replace table {name} as select {select} from read_csv('{table}.csv',all_varchar=true,header=true,delim=',',quote='"',escape='"',auto_detect=true, null_padding=false) {tail}""")
 print(name,db.execute('select count(*) from '+name).fetchall(),flush=True)
load('merch','fdc_id::int as fid, trim(brand_name) as brand, gtin_upc as gtin, try_cast(serving_size as double) as portion, lower(serving_size_unit) as unit, market_country as market, discontinued_date as ended, modified_date as modified, available_date as available, branded_food_category as category','branded_food')
load('identity_data','fdc_id::int as fid,trim(description) as product, publication_date as pub','food',"where data_type='branded_food'")
load('nutrition',"""fdc_id::int as fid, max(try_cast(amount as double)) filter (nutrient_id='1008') as kcal, max(try_cast(amount as double)) filter (nutrient_id='1003') as p,max(try_cast(amount as double)) filter (nutrient_id='1005') as c,max(try_cast(amount as double)) filter (nutrient_id='1004') as f""",'food_nutrient',"where nutrient_id in ('1008','1003','1004','1005') group by fdc_id having count(*)=4")
