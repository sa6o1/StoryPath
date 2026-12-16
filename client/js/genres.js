const api = 'http://localhost:5080/api/genres';
const form = document.querySelector('#form');
const input = document.querySelector('#name');
const save = document.querySelector('#save');
const cancel = document.querySelector('#cancel');
const list = document.querySelector('#genres');
const statusText = document.querySelector('#status');
let editId = null;

function show(text, error = false) {
    statusText.textContent = text;
    statusText.className = error ? 'error' : '';
}

function edit(genre) {
    editId = genre?.id ?? null;
    input.value = genre?.name ?? '';
    save.textContent = genre ? 'Запази' : 'Добави';
    cancel.hidden = !genre;
    show(genre ? 'Редактираш: ' + genre.name : '');
    if (genre) input.focus();
}

function render(genres) {
    list.replaceChildren();
    for (const genre of genres) {
        const row = document.createElement('li');
        const title = document.createElement('span');
        title.textContent = genre.name;
        const rename = document.createElement('button');
        rename.textContent = 'Редактирай';
        rename.onclick = () => edit(genre);
        const remove = document.createElement('button');
        remove.textContent = 'Изтрий';
        remove.className = 'remove';
        remove.onclick = () => {
            if (confirm('Да изтрия ли жанра „' + genre.name + '“?'))
                request('DELETE', genre.id);
        };
        row.append(title, rename, remove);
        list.append(row);
    }
}

async function request(method = 'GET', id = null, name = null) {
    const controls = document.querySelectorAll('button, input');
    controls.forEach(c => c.disabled = true);
    let success = '';
    try {
        if (method !== 'GET') {
            const options = { method };
            if (name !== null) {
                options.headers = { 'Content-Type': 'application/json' };
                options.body = JSON.stringify({ name });
            }
            const result = await fetch(id === null ? api : api + '/' + id, options);
            if (!result.ok) {
                if (result.status === 403) return show('Промените са разрешени само при локална разработка.', true);
                if ([400, 404, 409].includes(result.status)) return show(await result.text(), true);
                return show('Промяната не беше записана. Провери сървъра.', true);
            }
            edit(null);
            success = { POST: 'Жанрът е добавен.', PUT: 'Името е променено.', DELETE: 'Жанрът е изтрит.' }[method];
        }
        const response = await fetch(api);
        if (!response.ok) throw new Error();
        const genres = await response.json();
        render(genres);
        show(success || (genres.length ? 'Брой жанрове: ' + genres.length : 'Все още няма жанрове.'));
    } catch {
        show(success + ' Неуспешна връзка. Презареди списъка.', true);
    } finally {
        controls.forEach(c => c.disabled = false);
    }
}

form.onsubmit = event => {
    event.preventDefault();
    const name = input.value.trim();
    if (!name || name.length > 50) return show('Въведи име от 1 до 50 знака.', true);
    request(editId === null ? 'POST' : 'PUT', editId, name);
};
cancel.onclick = () => edit(null);
document.querySelector('#reload').onclick = () => { edit(null); request(); };
request();
