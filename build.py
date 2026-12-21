from pathlib import Path as P
import base64,re,json
def read(f): return (P('src')/f).read_text()
bank=read('voice.json')
assert len(json.loads(bank))==149
icons=json.loads(read('icons.json'))
out='''<!DOCTYPE html>
<html lang="zh-CN">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><meta name="theme-color" content="#6ed5fc"><title>九九飞行邮局 · 乘法口诀大冒险</title>
<style>@font-face{font-family:Kuaile;src:url(data:font/ttf;base64,'''+base64.b64encode(P('src/title.ttf').read_bytes()).decode()+''') format("truetype");font-display:swap}
'''+read('styles.css')+read('islands.css')+read('race.css')+'''</style></head>
<body>
'''+read('art.svg')+'''
<div class="world" aria-hidden="true"></div>
<div id="app"></div>
<div id="live" role="status" aria-live="polite"></div>
<dialog id="dialog"></dialog>
<script>
const voiceBank='''+bank+''';
const icons='''+json.dumps(icons,ensure_ascii=False)+''';
'''+read('qrcode.js')+read('islands.js')+read('race.js')+read('game.js')+'''
</script>
<!-- Third-party licenses
'''+read('fontlicense')+'\n'+read('lucide-license.txt')+'''--></body></html>'''
P('public').mkdir(exist_ok=True)
P('public/index.html').write_text(out)
verify=P('MP_verify_4mM3BWVHeQwfvV7L.txt')
if verify.exists(): (P('public')/verify.name).write_bytes(verify.read_bytes())
print(len(out.encode()))
