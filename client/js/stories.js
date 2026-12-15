const api = 'http://localhost:5080/api/stories';
const page = document.querySelector('#page');
const message = document.querySelector('#status');

function add(parent, tag, text) {
    const element = document.createElement(tag);
    element.textContent = text;
    parent.append(element);
    return element;
}

function button(parent, label, action) {
    add(parent, 'button', label).addEventListener('click', action);
}

async function load(path, render) {
    page.querySelectorAll('button').forEach(b => b.disabled = true);
    message.textContent = 'Зареждане…';
    try {
        const response = await fetch(api + path);
        if (!response.ok) throw new Error(response.status);
        const data = await response.json();
        page.replaceChildren();
        message.textContent = '';
        render(data);
    } catch (error) {
        message.textContent = error.message === '404'
            ? 'Историята или изборът вече не са достъпни.'
            : 'Неуспешно зареждане. Провери дали API сървърът работи.';
        button(message, 'Опитай отново', () => load(path, render));
    } finally {
        page.querySelectorAll('button').forEach(b => b.disabled = false);
    }
}

function catalog() {
    load('', stories => {
        add(page, 'h1', 'Избери история');
        if (!stories.length) add(page, 'p', 'Все още няма публикувани истории.');
        for (const story of stories) {
            const card = add(page, 'article', '');
            add(card, 'small', story.genre);
            add(card, 'h2', story.title);
            add(card, 'p', story.description);
            button(card, 'Започни четене', () => read(story, 'start'));
        }
    });
}

function read(story, path) {
    load('/' + story.id + '/' + path, scene => {
        add(page, 'small', scene.isEnding ? 'Финал' : scene.chapter);
        add(page, 'h1', scene.title);
        add(page, 'p', scene.content);
        if (!scene.isEnding) {
            if (!scene.choices.length) add(page, 'p', 'Тази сцена няма достъпни избори.');
            for (const choice of scene.choices) {
                button(page, choice.text, () => read(story, 'scenes/' + scene.id + '/choices/' + choice.id));
            }
        }
        const nav = add(page, 'nav', '');
        button(nav, 'Отначало', () => read(story, 'start'));
        button(nav, 'Към каталога', catalog);
    });
}

catalog();
