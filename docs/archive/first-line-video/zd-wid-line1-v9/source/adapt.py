from pathlib import Path
p=Path(__file__).parent
full='[0, 99, 298, 397, 596, 695, 794, 894, 993, 1093, 1390, 1787, 1986, 2185]'
feed='[0, 99, 298, 397, 447, 546, 596, 645, 695, 794, 993, 1092, 1192]'
for file in ('check_shots.py','check_brand.py','beatcheck_equivalent.py','frames_open3.py'):
 s=(p/file).read_text().replace('zd-wid-gtm-open3','zd-wid-gtm-open4')
 for old,value in [('[0, 99, 199, 298, 497, 596, 695, 794, 894, 993, 1291, 1688, 1887, 2086]',full),('[0,99,199,298,497,596,695,794,894,993,1291,1688,1887,2086]',full),('[0, 99, 199, 298, 397, 497, 546, 596, 695, 794, 993, 1092, 1192]',feed),('[0,99,199,298,397,497,546,596,695,794,993,1092,1192]',feed)]: s=s.replace(old,value)
 (p/file).write_text(s)
