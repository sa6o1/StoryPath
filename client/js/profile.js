const profile = $('#profile');
async function openProfile() {
    try {
        const {user,stories,saved} = await catalogData();
        if (!user.displayName) return location.replace('pages/login.html');
        const completed = await requestApi('progress/completed');
        profile.replaceChildren();
        const summary = add(profile,'div','','row');
        add(summary,'span',$('#account .avatar').textContent,'avatar big');
        const copy = add(summary,'div');
        add(copy,'div','Моят профил','eyebrow');
        add(copy,'h1',user.displayName);
        add(profile,'p','Напредъкът се пази в профила ти. Любимите са достъпни само в този браузър.');
        const tabs = add(profile,'div','','row tabs');
        const content = add(profile,'div','','grid');
        content.setAttribute('aria-live','polite');
        let active = 0;
        function update() {
            const groups = [
                ['Любими',favorites(user)],
                ['Започнати',saved.filter(id => !completed.includes(id))],
                ['Завършени',completed]
            ];
            tabs.replaceChildren();
            content.replaceChildren();
            groups.forEach(([label,ids],i) => {
                const items = stories.filter(s => ids.includes(s.id));
                const tab = button(tabs,label+' · '+items.length,() => {
                    active = i;
                    update();
                    tabs.children[i].focus();
                },active === i ? '' : 'outline');
                tab.setAttribute('aria-pressed',i === active);
                if (active !== i) return;
                if (!items.length) {
                    const empty = add(content,'div','','empty');
                    empty.innerHTML = icon('book');
                    add(empty,'h3',['Запази история със сърцето до заглавието.','Тук ще откриеш историите, които четеш.','Тук ще се появи първият ти финал.'][i]);
                    link(empty,'Разгледай историите →','stories.html');
                }
                items.forEach(s => storyCard(content,s,user,saved.includes(s.id)));
            });
            animate(content,[{opacity:0,transform:'translateY(8px)'},{opacity:1,transform:'none'}]);
        }
        update();
        window.addEventListener('favoritesChanged',update);
    } catch { fail(profile,() => location.reload()); }
}
openProfile();
