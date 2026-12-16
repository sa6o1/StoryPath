const page = document.querySelector('#page');
const account = document.querySelector('#account');
const message = document.querySelector('#status');
let signedIn = false;

function add(parent, tag, text) {
    const element = document.createElement(tag);
    element.textContent = text;
    parent.append(element);
    return element;
}

function button(parent, label, action) {
    const control = add(parent, 'button', label);
    control.addEventListener('click', action);
    return control;
}

async function load(action) {
    const controls = document.querySelectorAll('button');
    controls.forEach(b => b.disabled = true);
    message.textContent = 'Зареждане…';
    try {
        await action();
        message.textContent = '';
    } catch (error) {
        if (error.status === 401) {
            location.replace('pages/login.html');
            return;
        }
        message.textContent = [404, 409].includes(error.status)
            ? 'Сцената вече не е достъпна или напредъкът е променен. Отвори каталога отново.'
            : 'Неуспешна връзка. Провери сървъра и отвори каталога отново.';
        button(message, 'Обнови каталога', catalog);
    } finally {
        controls.forEach(b => b.disabled = false);
    }
}

function showAccount(name) {
    account.replaceChildren();
    if (name) {
        add(account, 'span', name);
        button(account, 'Изход', () => load(async () => {
            await requestApi('account/logout', 'POST');
            location.replace('stories.html');
        }));
    } else {
        add(account, 'a', 'Вход').href = 'pages/login.html';
        add(account, 'a', 'Регистрация').href = 'pages/register.html';
    }
}

function catalog() {
    return load(async () => {
        const user = await requestApi('account/me');
        signedIn = Boolean(user.displayName);
        showAccount(user.displayName);
        const stories = await requestApi('stories');
        const saved = signedIn ? await requestApi('progress') : [];
        page.replaceChildren();
        add(page, 'h1', 'Избери история');
        if (!signedIn) add(page, 'p', 'Четеш като гост. Влез в профила си, за да запазваш напредъка си.');
        if (!stories.length) add(page, 'p', 'Все още няма публикувани истории.');
        for (const story of stories) {
            const card = add(page, 'article', '');
            add(card, 'small', story.genre);
            add(card, 'h2', story.title);
            add(card, 'p', story.description);
            if (saved.includes(story.id)) {
                button(card, 'Продължи', () => read(story, ''));
                button(card, 'Отначало', () => restart(story)).className = 'secondary';
            } else {
                button(card, 'Започни четене', () => read(story, '/start'));
            }
        }
    });
}

function restart(story) {
    if (!signedIn || confirm('Да заменя ли запазеното място с началото на историята?'))
        return read(story, '/start');
}

function read(story, path) {
    return load(async () => {
        const route = signedIn ? 'progress/' : 'stories/';
        const method = signedIn && path ? 'POST' : 'GET';
        const scene = await requestApi(route + story.id + path, method);
        page.replaceChildren();
        add(page, 'small', scene.isEnding ? 'Финал' : scene.chapter);
        add(page, 'h1', scene.title);
        add(page, 'p', scene.content);
        if (!scene.isEnding) {
            if (!scene.choices.length) add(page, 'p', 'Тази сцена няма достъпни избори.');
            for (const choice of scene.choices) {
                button(page, choice.text, () => read(story, '/scenes/' + scene.id + '/choices/' + choice.id));
            }
        }
        if (signedIn) add(page, 'p', scene.isEnding ? 'Историята е завършена и финалът е запазен.' : 'Мястото ти е запазено.');
        const nav = add(page, 'nav', '');
        button(nav, 'Отначало', () => restart(story));
        button(nav, 'Към каталога', catalog);
    });
}

window.addEventListener('pageshow', event => {
    if (event.persisted) location.reload();
});
catalog();
