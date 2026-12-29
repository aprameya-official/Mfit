"""Refresh the marked modules in the tracked standalone gallery."""
from pathlib import Path

root = Path(__file__).resolve().parent
page = root.parents[1] / 'docs/atelier/MFIT.html'
source = page.read_text()

def read(name):
    return (root / name).read_text()

planner = read('planner.js')
for module in ('engine', 'sync', 'cloud', 'interface'):
    planner = planner.replace('// @include ' + module, read(module + '.js'))
planner = planner.replace('FOOD_LIST_16', read('foods.json')).replace('VECTORS_16', read('vectors.b64'))
for name, body in [('planner', planner), ('interface', read('interface.css')),
                   ('finish-js', read('finish.js')), ('finish-css', read('finish.css'))]:
    start = '/* atelier:' + name + ' */\n'
    end = '\n/* /atelier:' + name + ' */'
    assert source.count(start) == source.count(end) == 1
    source = source[:source.index(start)+len(start)] + body + source[source.index(end):]
page.write_text(source)
