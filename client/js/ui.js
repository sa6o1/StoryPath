// Общи елементи за всички страници. Съдържанието от API се поставя като текст.
const $ = selector => document.querySelector(selector);
const root = location.pathname.includes('/pages/') ? '../' : './';
const motion = matchMedia('(prefers-reduced-motion: reduce)');
const theme = document.documentElement;
const icons = {
    book:'M12 6Q7 2 2 4V19Q7 17 12 21Q17 17 22 19V4Q17 2 12 6V21',
    branch:'M12 22V12L4 4M4 10V4H10M12 12L20 4M14 4H20V10',
    repeat:'M4 10A8 8 0 1 1 5 17M4 4V10H10',
    moon:'M21 14A9 9 0 0 1 10 3A9 9 0 1 0 21 14Z',
    sun:'M17 12A5 5 0 1 1 7 12A5 5 0 1 1 17 12M12 1V4M12 20V23M1 12H4M20 12H23M4 4L6 6M18 18L20 20M4 20L6 18M18 6L20 4',
    eye:'M2 12Q12 -3 22 12Q12 27 2 12ZM15 12A3 3 0 1 1 9 12A3 3 0 1 1 15 12',
    heart:'M12 21L3 12C-2 4 7 0 12 7C17 0 26 4 21 12Z',
    edit:'M4 16L17 3L21 7L8 20L3 21ZM14 6L18 10',
    trash:'M3 6H21M9 6V3H15V6M6 6L7 21H17L18 6M10 10V17M14 10V17',
    menu:'M2 5H22M2 12H22M2 19H22',
    focus:'M3 9V3H9M15 3H21V9M21 15V21H15M9 21H3V15'
};

function icon(name) {
    return '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="'+icons[name]+'"/></svg>';
}
function add(parent, tag, text = '', cls = '') {
    const item = document.createElement(tag);
    item.textContent = text;
    item.className = cls;
    parent.append(item);
    return item;
}
function link(parent, text, url, cls = '') {
    const a = add(parent, 'a', text, cls);
    a.href = root + url;
    return a;
}
function button(parent, text, action, cls = '') {
    const control = add(parent, 'button', text, cls);
    control.type = 'button';
    control.onclick = action;
    return control;
}
function animate(item, frames, duration = 350) {
    if (motion.matches || !item.animate) return Promise.resolve();
    return item.animate(frames, { duration, easing:'ease-out' }).finished.catch(() => {});
}
let timer;
function toast(text, error = false) {
    const note = $('#toast');
    note.textContent = text;
    note.className = error ? 'visible problem' : 'visible';
    clearTimeout(timer);
    timer = setTimeout(() => note.className = '', 3500);
}
function ask(title, text, label) {
    const dialog = $('#modal');
    $('#question').textContent = title;
    $('#detail').textContent = text;
    $('#accept').textContent = label;
    dialog.returnValue = 'no';
    dialog.classList.remove('closing');
    dialog.querySelector('form').onsubmit = event => {
        event.preventDefault();
        dialog.classList.add('closing');
        setTimeout(() => dialog.close(event.submitter?.value || 'no'), motion.matches ? 0 : 150);
    };
    dialog.showModal();
    return new Promise(resolve => {
        dialog.onclose = () => resolve(dialog.returnValue === 'yes');
    });
}
function fail(box, retry) {
    box.replaceChildren();
    add(box,'p','Не успяхме да заредим данните. Провери връзката със сървъра.','error');
    button(box,'Опитай отново',retry,'outline');
}

const logo = '<img width="44" height="42" src="'+root+'art/mark.svg" alt="">Разклонения';
$('#top').innerHTML = '<div class="wrap bar"><a class="brand" href="'+root+'index.html">'+logo+
    '</a><nav id="nav" aria-label="Основна навигация"></nav><div class="row tools"><button class="plain" id="theme"></button>'+
    '<div id="account" class="row"></div><button id="menu" class="plain" aria-label="Меню" aria-expanded="false" aria-controls="nav">'+icon('menu')+'</button></div></div>';
for (const [label, url] of [['Начало','index.html'],['Истории','stories.html'],['Жанрове','genres.html'],['Как работи','index.html#how']]) {
    const a = link($('#nav'), label, url);
    if ((location.pathname.split('/').pop() || 'index.html') === url) a.setAttribute('aria-current','page');
}
$('footer').innerHTML = '<div class="wrap between"><a class="brand" href="'+root+'index.html">'+logo+'</a><a href="'+root+'stories.html">Каталог</a><a href="#main">Нагоре ↑</a></div>';
document.querySelectorAll('[data-icon]').forEach(item => item.innerHTML = icon(item.dataset.icon));
function menu(open) {
    $('#top').classList.toggle('open', open);
    $('#menu').setAttribute('aria-expanded', open);
}
$('#menu').onclick = () => menu(!$('#top').classList.contains('open'));
$('#nav').onclick = () => menu(false);
window.addEventListener('keydown', e => {
    if (e.key === 'Escape') {
        menu(false);
        document.body.classList.remove('focus');
        $('#focus')?.setAttribute('aria-pressed','false');
    }
});
function updateTheme() {
    const night = theme.dataset.theme === 'night';
    $('#theme').innerHTML = icon(night ? 'sun' : 'moon');
    $('#theme').setAttribute('aria-label', night ? 'Светла тема' : 'Тъмна тема');
}
updateTheme();
$('#theme').onclick = () => {
    theme.dataset.theme = theme.dataset.theme === 'night' ? 'day' : 'night';
    try { localStorage.setItem('theme', theme.dataset.theme); } catch {}
    updateTheme();
    animate($('#theme'), [{transform:'rotate(-100deg)'},{transform:'rotate(0)'}]);
};

let userReady = requestApi('account/me').catch(() => null);
userReady.then(user => {
    const box = $('#account');
    if (user?.displayName) {
        const initials = user.displayName.trim().split(/\s+/).slice(0,2).map(s => s[0]).join('').toUpperCase();
        link(box,initials,'profile.html','avatar').setAttribute('aria-label','Моят профил');
        button(box,'Изход',async () => {
            try { await requestApi('account/logout','POST'); location.replace(root+'index.html'); }
            catch { toast('Изходът не беше успешен.',true); }
        },'plain');
    } else {
        link(box,'Вход','pages/login.html');
        link(box,'Регистрация','pages/register.html','btn');
    }
});
window.addEventListener('pageshow', event => { if (event.persisted) location.reload(); });

// Зареждат се само собствените SVG файлове. Префиксът разделя градиентите на различните илюстрации.
let pictureId = 0;
const pictures = {};
async function paint(box, kind) {
    const src = root+'art/'+(kind === 'valley' ? 'valley' : 'coast')+'.svg';
    const prefix = 'art'+(++pictureId)+'-';
    try {
        pictures[src] ??= fetch(src).then(r => { if (!r.ok) throw Error(); return r.text(); });
        const svg = await pictures[src];
        box.innerHTML = svg.replaceAll('id="','id="'+prefix).replaceAll('url(#','url(#'+prefix).replaceAll('href="#','href="#'+prefix);
    } catch { add(box,'img').src = src; }
}
document.querySelectorAll('[data-art]').forEach(el => paint(el,el.dataset.art));
const reveal = new IntersectionObserver(entries => {
    for (const entry of entries) if (entry.isIntersecting) {
        entry.target.classList.add('seen');
        reveal.unobserve(entry.target);
    }
});
document.querySelectorAll('.reveal').forEach(el => reveal.observe(el));
const hero = $('.hero .landscape');
function scrollEffects() {
    $('#top').classList.toggle('scrolled', scrollY > 24);
    if (hero && !motion.matches) hero.style.translate = '0 '+Math.min(scrollY * .09, 48)+'px';
}
window.addEventListener('scroll', scrollEffects, {passive:true});
scrollEffects();

function artwork(story) {
    if (/фар|залив|море|остров/i.test(story.title)) return 'coast';
    return story.id % 2 ? 'valley' : 'coast';
}
function favorites(user) {
    try { return JSON.parse(localStorage.getItem('favorites:'+user.readerKey) || '[]'); }
    catch { return []; }
}
function storyCard(parent, story, user, saved = false) {
    const card = add(parent,'article','','story');
    const cover = add(card,'div','','cover');
    const image = add(cover,'img');
    image.src = root+'art/'+artwork(story)+'.svg';
    image.alt = '';
    image.loading = 'lazy';
    image.style.objectPosition = (artwork(story) === 'coast' ? 77 : 70)+'% center';
    image.style.setProperty('--tone', ((story.id-1)%6)*9+'deg');
    add(cover,'span',story.title);
    const copy = add(card,'div','','copy');
    add(copy,'small',story.genre,'eyebrow');
    add(copy,'h3',story.title);
    if (story.author) add(copy,'small',story.author);
    add(copy,'p',story.description);
    const actions = add(copy,'div','','row');
    link(actions,saved ? 'Продължи →' : 'Започни четене →','stories.html?read='+story.id,'btn');
    if (user?.readerKey) {
        const fav = button(actions,'',() => {
            const ids = new Set(favorites(user));
            if (ids.has(story.id)) ids.delete(story.id); else ids.add(story.id);
            try {
                localStorage.setItem('favorites:'+user.readerKey, JSON.stringify([...ids]));
                document.querySelectorAll('[data-fav="'+story.id+'"]').forEach(sync);
                toast(ids.has(story.id) ? 'Добавено в любими на това устройство.' : 'Премахнато от любими.');
                window.dispatchEvent(new Event('favoritesChanged'));
            } catch { toast('Браузърът не позволява локално запазване.',true); }
        },'plain heart');
        function sync(control) {
            const on = favorites(user).includes(story.id);
            control.setAttribute('aria-pressed',on);
            control.setAttribute('aria-label', (on ? 'Премахни от любими: ' : 'Добави в любими: ')+story.title);
        }
        fav.dataset.fav = story.id;
        fav.innerHTML = icon('heart');
        sync(fav);
    }
    return card;
}
async function catalogData() {
    if (await userReady === null) userReady = requestApi('account/me').catch(() => null);
    const [user, stories] = await Promise.all([userReady,requestApi('stories')]);
    if (user === null) throw Error();
    const saved = user.displayName ? await requestApi('progress') : [];
    return {user, stories, saved};
}
