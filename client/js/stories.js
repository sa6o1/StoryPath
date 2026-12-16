const page = $('#page');
const statusBox = $('#status');
const params = new URLSearchParams(location.search);
let signedIn = false;
let busy = false;

async function catalog() {
    try {
        const {user,stories,saved} = await catalogData();
        signedIn = Boolean(user.displayName);
        const selected = stories.find(s => s.id === Number(params.get('read')));
        if (selected) {
            await read(selected, saved.includes(selected.id) ? '' : '/start');
            return;
        }
        page.replaceChildren();
        add(page,'div','Библиотека','eyebrow');
        add(page,'h1','Истории');
        if (!signedIn) add(page,'p','Четеш като гост. Влез в профила си, за да запазваш напредъка си.');
        const controls = add(page,'div','','filters row');
        const search = add(controls,'input');
        search.type = 'search';
        search.placeholder = 'Търси заглавие или автор';
        search.setAttribute('aria-label',search.placeholder);
        const select = add(controls,'select');
        select.setAttribute('aria-label','Жанр');
        add(select,'option','Всички жанрове').value = '';
        const genres = new Set(stories.map(s => s.genre));
        if (params.get('genre')) genres.add(params.get('genre'));
        for (const name of genres) add(select,'option',name).value = name;
        select.value = params.get('genre') || '';
        button(controls,'Изчисти',() => { search.value = ''; select.value = ''; filter(); },'outline');
        const resume = add(page,'section');
        const rest = add(page,'section');
        const empty = add(page,'p','Няма истории с тези критерии.','empty');
        add(resume,'h2','Продължи да четеш');
        add(rest,'h2','Още истории');
        const a = add(resume,'div','','grid');
        const b = add(rest,'div','','grid');
        const completed = signedIn ? await requestApi('progress/completed').catch(() => []) : [];
        const cards = stories.map(story => {
            const started = saved.includes(story.id);
            const parent = started && !completed.includes(story.id) ? a : b;
            const card = storyCard(parent, story, user, started);
            if (completed.includes(story.id)) card.querySelector('.btn').textContent = 'Към финала →';
            return { card, story };
        });
        function filter() {
            const old = cards.map(x => x.card.getBoundingClientRect());
            const term = search.value.toLowerCase().trim();
            for (const {card,story} of cards) {
                card.hidden = (select.value !== '' && story.genre !== select.value)
                    || !(story.title+' '+(story.author || '')).toLowerCase().includes(term);
            }
            resume.hidden = !a.querySelector('article:not([hidden])');
            rest.hidden = !b.querySelector('article:not([hidden])');
            rest.querySelector('h2').hidden = resume.hidden;
            empty.hidden = !(resume.hidden && rest.hidden);
            cards.forEach(({card},i) => {
                if (card.hidden) return;
                const rect = card.getBoundingClientRect();
                const from = old[i].width ? 'translate('+(old[i].x-rect.x)+'px,'+(old[i].y-rect.y)+'px)' : 'scale(.96)';
                animate(card,[{transform:from,opacity:.5},{transform:'none',opacity:1}]);
            });
        }
        search.oninput = select.onchange = filter;
        filter();
    } catch { fail(page,() => location.reload()); }
}

async function read(story,path) {
    if (busy) return;
    busy = true;
    const old = page.querySelector('.reader');
    if (old) old.inert = true;
    statusBox.textContent = 'Зареждане…';
    try {
        const url = (signedIn ? 'progress/' : 'stories/') + story.id + path;
        const scene = await requestApi(url, signedIn && path ? 'POST' : 'GET');
        if (old) await animate(old,[{opacity:1},{opacity:0,transform:'perspective(1200px) rotateY(-12deg) translateX(-3%)'}],230);
        page.replaceChildren();
        statusBox.replaceChildren();
        const reader = add(page,'article','','reader paper');
        const tools = add(reader,'div','','between readerTools');
        link(tools,'← Каталог','stories.html');
        const toolsRight = add(tools,'div','','row');
        let size = 21;
        try { size = Number(localStorage.getItem('fontSize')) || 21; } catch {}
        function resize(delta) {
            size = Math.max(16,Math.min(32,size+delta));
            reader.style.setProperty('--reading',size+'px');
            try { localStorage.setItem('fontSize',size); } catch {}
        }
        resize(0);
        button(toolsRight,'А−',() => resize(-2),'plain').setAttribute('aria-label','Намали текста');
        button(toolsRight,'А+',() => resize(2),'plain').setAttribute('aria-label','Увеличи текста');
        const focus = button(toolsRight,'',() => {
            focus.setAttribute('aria-pressed', document.body.classList.toggle('focus'));
        },'plain');
        focus.id = 'focus';
        focus.innerHTML = icon('focus');
        focus.setAttribute('aria-label','Режим без разсейване');
        focus.setAttribute('aria-pressed',document.body.classList.contains('focus'));
        const art = add(reader,'div','','landscape sceneArt');
        art.setAttribute('aria-hidden','true');
        paint(art,artwork(story));
        art.style.setProperty('--shift', (scene.id % 3)*9+'%');
        if (scene.isEnding) art.classList.add('sunset');
        const text = add(reader,'div','','prose');
        add(text,'div',story.title,'eyebrow');
        add(text,'small',(scene.chapterNumber ? 'Глава '+scene.chapterNumber+' · ' : '')+scene.chapter);
        const title = add(text,'h1',scene.title);
        title.tabIndex = -1;
        add(text,'p',scene.content,'narrative');
        if (scene.isEnding) {
            add(text,'div','✦   Край   ✦','ending');
        } else {
            add(text,'strong',scene.choices.length ? 'Какво ще направиш?' : 'Тази сцена няма достъпни избори.');
            scene.choices.forEach((choice,index) => {
                const b = button(text,'',() => read(story,'/scenes/'+scene.id+'/choices/'+choice.id),'choice');
                add(b,'span',String(index+1).padStart(2,'0'));
                add(b,'span',choice.text);
                add(b,'span','→');
            });
        }
        if (signedIn) add(text,'small',scene.isEnding ? '✓ Финалът е запазен' : '✓ Мястото ти е запазено','saved');
        const row = add(text,'div','','between');
        button(row,scene.isEnding ? 'Прочети отново' : 'Отначало',async () => {
            if (!signedIn || await ask('Отначало?','Запазеното място ще бъде заменено с първата сцена.','Започни отначало'))
                read(story,'/start');
        },'outline');
        link(row,'Към историите','stories.html');
        window.scrollTo({top:0,behavior:'instant'});
        title.focus({preventScroll:true});
        animate(reader,[{opacity:.2,transform:'perspective(1100px) rotateY(8deg)'},{opacity:1,transform:'none'}],410);
    } catch (error) {
        if (error.status === 401) return location.replace('pages/login.html');
        if (old) old.inert = false; else page.replaceChildren();
        statusBox.textContent = 'Сцената не се зареди. Провери връзката или отвори историята от каталога. ';
        link(statusBox,'Към каталога','stories.html');
    } finally { busy = false; }
}
catalog();
