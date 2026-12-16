async function picks() {
    const box = $('#picks');
    try {
        const {user,stories,saved} = await catalogData();
        box.replaceChildren();
        const selected = stories.slice(0,3);
        if (!selected.length) add(box,'p','Все още няма публикувани истории.');
        else $('#adventure').href = 'stories.html?read='+selected[0].id;
        selected.forEach(s => storyCard(box,s,user,saved.includes(s.id)));
    } catch { fail(box,picks); }
}
async function topics() {
    const box = $('#topics');
    try {
        const genres = await requestApi('genres');
        box.replaceChildren();
        for (const genre of genres) link(box,genre.name,'stories.html?genre='+encodeURIComponent(genre.name),'btn outline');
        if (!genres.length) add(box,'p','Все още няма добавени жанрове.');
    } catch { fail(box,topics); }
}
picks();
topics();
