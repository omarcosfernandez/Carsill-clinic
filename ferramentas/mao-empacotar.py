import json,base64
j=json.load(open('/tmp/mao.json')); r=lambda x:[round(a,4) for a in x]
for u in j['unhas']:
    for k in 'odns': u[k]=r(u[k])
b=base64.b64encode(open('/tmp/mao.bin','rb').read()).decode()
open('src/visual/mao-dados.js','w').write('// Malha da mão, gerada por ferramentas/mao.py. Não editar à mão.\nexport const info='+json.dumps(j,separators=(',',':'))+';\nexport const malha="'+b+'";\n')
