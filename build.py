"""Build the offline reader with Python 3.9+ and no packages.

Markdown subset: H1/H2, native details blocks, simple lists, quotes, tables,
bold text. Only the listed teaching files are read. Notes are runtime state.
"""
from pathlib import Path
from html import escape
import json, re, sys
root = Path(__file__).resolve().parent
def read(file):
    return (root / file).read_text(encoding='utf-8')

def inline(text):
    return re.sub(r'\*\*([^*]+)\*\*',r'<strong>\1</strong>',escape(text.strip()))

def render(src):
    rows=src.strip().splitlines()
    assert rows[0].startswith('# ')
    title=rows[0][2:].strip()
    out=[]; i=1; opened=False; count=0
    while i<len(rows):
        line=rows[i].strip()
        i+=1
        if not line: continue
        if line=='<details>':
            assert not opened
            opened=True
            count+=1
            out.append('<details>')
        elif line.startswith('<summary>'):
            assert opened and line.endswith('</summary>')
            out.append('<summary>'+inline(line[9:-10])+'</summary><div class="answer">')
        elif line=='</details>':
            assert opened
            opened=False
            out.append('</div></details>')
        elif line.startswith('## '):
            out.append('<h2>'+inline(line[3:])+'</h2>')
        elif line.startswith('|'):
            table=[line]
            while i<len(rows) and rows[i].strip().startswith('|'):
                table.append(rows[i].strip());i+=1
            cells=[[t.strip() for t in r.strip()[1:-1].split('|')] for r in table]
            assert len(cells)>2 and all(re.fullmatch(':?-+:?',sep) for sep in cells[1]),table
            assert all(len(row)==len(cells[0]) for row in cells),table
            numeric=[j for j,sep in enumerate(cells[1]) if sep.endswith(':') and not sep.startswith(':')]
            def tr(row,tag):
                return '<tr>'+''.join('<'+tag+(' class="amount"' if j in numeric else '')+'>'+inline(s)+'</'+tag+'>' for j,s in enumerate(row))+'</tr>'
            out.append('<div class="table" tabindex="0"><table><thead>'+tr(cells[0],'th')+'</thead><tbody>'+
                ''.join(tr(r,'td') for r in cells[2:])+'</tbody></table></div>')
        elif line.startswith('>'):
            quotes=[line[1:]]
            while i<len(rows) and rows[i].startswith('>'):
                quotes.append(rows[i][1:]);i+=1
            out.append('<blockquote>'+'<br>'.join(inline(x) for x in quotes)+'</blockquote>')
        elif re.match(r'^(-|\d+\.) ',line):
            tag='ul' if line.startswith('-') else 'ol'
            bullets=[line]
            while i<len(rows) and re.match(r'^(-|\d+\.) ',rows[i]):
                bullets.append(rows[i]);i+=1
            out.append('<'+tag+'>'+''.join('<li>'+inline(l.split(' ',1)[1])+'</li>' for l in bullets)+'</'+tag+'>')
        else:
            out.append('<p>'+inline(line)+'</p>')
    assert not opened
    return {'title':title,'body':'\n'.join(out),'count':count}

def edition(lang):
    data=json.loads(read(f'{lang}/course.json'))
    assert len(data['plan'])==len(data['questions'])==36
    assert len(data['units'])==9 and all(len(opts)==3 and a in range(3) for q,opts,a,why in data['questions'])
    def page(file):
        # The horizontal rule below the lesson separates the GitHub navigation.
        text=read(f'{lang}/{file}').split('\n\n---\n\n')[0]
        if lang=='en': assert not re.search('[\u4e00-\u9fff]',text),file
        return render(text)
    paths=[('start','guide/start.md'),('midterm','practice/midterm.md'),('exam','practice/exam.md')]
    paths+=[('r'+str(i),'practice/review-'+str(i)+'.md') for i in range(1,10)]
    pages={k:page(v) for k,v in paths}
    for n in range(1,37):
        k=f'{n:02d}'
        lesson=page('lessons/'+k+'.md')
        lead,body=lesson['body'].split('\n',1)
        assert lead.startswith('<blockquote>') and lead.endswith('</blockquote>')
        lesson['lead']=lead[12:-13]
        lesson['body']=body
        record=data['plan'][n-1]
        assert lesson['title']==record['title'] and k==record['id'],(k,lang)
        assert lesson['count']>=3 and lesson['body'].endswith('</blockquote>'),k
        assert '##' not in lesson['body'] and lesson['body'].count('<summary>')==lesson['count'],k
        pages[k]=lesson
    data['methods']=page('guide/methods.md')
    assert data['methods']['body'].count('<h2>')==36
    front=read(f'huddle/{lang}.md').strip().split('\n\n')
    assert front[1].startswith('**') and front[-2].startswith('[')
    data['participant']=render(read(f'huddle/participant-{lang}.md'))
    assert not data['participant']['count']
    data['huddle']=render('\n\n'.join([front[0],*front[2:-2]]))
    assert data['huddle']['count']==3
    data['huddle']['title']=escape(data['huddle']['title'],quote=False)
    data['pages']=pages
    # Course metadata is rendered as text in HTML templates.
    def safe(v):
        if isinstance(v,str):return escape(v,quote=False)
        if isinstance(v,list):return [safe(i) for i in v]
        if isinstance(v,dict):return {k:safe(i) for k,i in v.items()}
        return v
    for key in ('questions','units','plan'):data[key]=safe(data[key])
    for item in [*pages.values(),data['methods']]:item['title']=safe(item['title'])
    return data

def generate():
    import base64,zipfile
    data={lang:edition(lang) for lang in ('zh','en')}
    assert [q[2] for q in data['zh']['questions']]==[q[2] for q in data['en']['questions']]
    for key,page in data['en']['pages'].items():
        assert page['count']==data['zh']['pages'][key]['count'],key
    tools=json.loads(read('tools/catalog.json'))
    assert len(set(t['file'] for t in tools))==len(tools)==9
    for t in tools:
        assert re.fullmatch(r'[0-9]{2}-[a-z-]+\.xlsx',t['file'])
        assert all(re.fullmatch(r'\d\d',k) and 1<=int(k)<=36 for k in t['lessons'])
        p=root/'tools'/t['file']
        with zipfile.ZipFile(p) as z:
            assert z.testzip() is None
            assert len([n for n in z.namelist() if re.fullmatch('xl/worksheets/sheet[0-9]+[.]xml',n)])==2
        for lang in ['en','zh']:t[lang]=[escape(s,quote=False) for s in t[lang]]
        t['data']=base64.b64encode(p.read_bytes()).decode('ascii')
    data['tools']=tools
    practice=json.loads(read('reader/rounds.json'))
    assert [r['lesson'] for r in practice]==['22','01','09']*2
    for r in practice:
        assert r['correct'] in [0,1,2]
        for lang in ('en','zh'):
            q=r[lang]
            assert len(q['choices'])==len(q['why'])==3
    data['rounds']=practice
    from io import BytesIO
    # Stable ZIP metadata and stored entries keep the build reproducible.
    buf=BytesIO()
    with zipfile.ZipFile(buf,'w') as z:
        for t in tools:
            zi=zipfile.ZipInfo(t['file'],(2026,1,1,0,0,0))
            zi.create_system=3
            zi.external_attr=0o100644<<16
            z.writestr(zi,base64.b64decode(t['data']))
        for label,path in [('START-HERE.html','tools/START-HERE.html'),('START-HERE.md','tools/START-HERE.md'),('LICENSE-CONTENT.md','LICENSE-CONTENT.md'),('LICENSE','LICENSE')]:
            zi=zipfile.ZipInfo(label,(2026,1,1,0,0,0))
            zi.create_system=3
            zi.external_attr=0o100644<<16
            z.writestr(zi,(root/path).read_bytes())
    bundle=buf.getvalue()
    archive=root/'tools'/'business-tools.zip'
    if '--check' in sys.argv:
        assert archive.read_bytes()==bundle,'Rebuild the workbook bundle'
    else:
        archive.write_bytes(bundle)
    data['bundle']=base64.b64encode(bundle).decode('ascii')
    data['classroom']=base64.b64encode((root/'huddle/teach-pricing.zip').read_bytes()).decode('ascii')
    data['extras']={Path(n).name:base64.b64encode((root/n).read_bytes()).decode('ascii')
                    for n in ('units/first-case.xlsx','huddle/participant-en.pdf','huddle/participant-zh.pdf')}
    data['cad']=base64.b64encode((root/'units/pricing-cad.xlsx').read_bytes()).decode('ascii')
    for lang in ('en','zh'):
        guide=read('units/'+lang+'.md').strip().split('\n\n')
        guide=render('\n\n'.join([guide[0],*guide[2:]]))
        def unit_link(m):
            label,path=m.groups()
            if path=='../units/pricing-cad.xlsx?raw=true':
                return '<button class="textlink" data-cad>'+label+'</button>'
            if path=='../tools/README.md':return '<a href="#tools">'+label+'</a>'
            if path.startswith('../tools/'):
                j=[t['file'] for t in tools].index(path[9:].split('?')[0])
                return f'<button class="textlink" data-tool="{j}">{label}</button>'
            assert re.fullmatch(r'\.\./(?:zh|en)/lessons/\d\d\.md',path),path
            return '<a href="#'+path[-5:-3]+'">'+label+'</a>'
        text=re.sub(r'\[([^\]]+)\]\(([^)]+)\)',unit_link,guide['body'])
        text=re.sub(r'<p>```</p>\s*((?:<p>\d+</p>\s*)+)<p>```</p>',lambda m:'<pre>'+m[1].replace('<p>','').replace('</p>','').strip()+'</pre>',text)
        assert '```' not in text
        guide['body']=re.sub(r'`([^`]+)`',lambda m:'<code>'+m[1]+'</code>',text)
        data[lang]['moneyGuide']=guide
    raw=json.dumps(data,ensure_ascii=False,separators=(',',':')).replace('<','\\u003c')
    html=read('reader/layout.html').replace('/*THEATRE*/',read('reader/theatre.svg')).replace('/*STYLE*/',read('reader/style.css')).replace('/*CODE*/',read('reader/app.js')).replace('/*BOOK*/',raw)
    return html

if __name__=='__main__':
    import zipfile
    html=generate()
    reader=root/'books'/'reader.zip'
    files={'index.html':html.encode('utf-8'),'LICENSE':(root/'LICENSE').read_bytes(),
           'LICENSE-CONTENT.md':(root/'LICENSE-CONTENT.md').read_bytes()}
    if '--check' in sys.argv:
        with zipfile.ZipFile(reader) as z:
            assert z.namelist()==list(files)
            assert all(z.read(k)==v for k,v in files.items())
    else:
        with zipfile.ZipFile(reader,'w') as z:
            for k,v in files.items():
                zi=zipfile.ZipInfo(k,(2026,1,1,0,0,0))
                zi.create_system=3
                zi.external_attr=0o100644<<16
                z.writestr(zi,v,compress_type=zipfile.ZIP_DEFLATED,compresslevel=9)

    # Social previews belong to the hosted site. Keep the downloadable reader portable.
    site = 'https://adamailiu.github.io/ai-business-decisions/'
    title = 'Open Business School | 36 free cases and 9 editable spreadsheets'
    description = 'Price an AI service, spot a cash shortfall or decide when to hire. Try a case on your own or compare answers with a friend. English and Chinese.'
    image = site + 'assets/social.png'
    alt = 'Open Business School. Who pays for take 241? A museum has CNY 4,800 for 60 audio tracks.'
    metadata = {
        'og:type': 'website', 'og:site_name': 'Open Business School',
        'og:url': site, 'og:title': title, 'og:description': description,
        'og:image': image, 'og:image:width': '1280', 'og:image:height': '640',
        'og:image:type': 'image/png', 'og:image:alt': alt,
        'twitter:card': 'summary_large_image', 'twitter:title': title,
        'twitter:description': description, 'twitter:image': image, 'twitter:image:alt': alt,
    }
    tags = []
    for key, value in metadata.items():
        attr = 'property' if key.startswith('og:') else 'name'
        tags.append(f'<meta {attr}="{key}" content="{escape(value, quote=True)}">')
    html = html.replace('<title>', '\n'.join(tags) + '\n<title>', 1)

    if '--check' in sys.argv:
        if html!=read('index.html'):raise SystemExit('Regenerate index.html with python3 build.py')
        for md in root.rglob('*.md'):
            for href in re.findall(r'\]\(([^)\s]+)\)',md.read_text(encoding='utf-8')):
                if href.startswith(('https://','#')): continue
                dest=(md.parent/href.split('#')[0].split('?')[0]).resolve()
                assert root in dest.parents and dest.is_file(),(md.name,href)
    else:
        (root/'index.html').write_bytes(html.encode('utf-8'))
    print('OK · 2 editions · 36 lessons · 9 reviews · 2 exams · 9 workbooks')
