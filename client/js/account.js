const form = document.querySelector('#auth');
const feedback = document.querySelector('#feedback');

form.onsubmit = async event => {
    event.preventDefault();
    const data = Object.fromEntries(new FormData(form));
    const submit = form.querySelector('button');
    if (form.dataset.mode === 'register' && !data.displayName.trim()) {
        feedback.textContent = 'Въведи име за показване.';
        return;
    }
    submit.disabled = true;
    feedback.textContent = '';
    try {
        await requestApi('account/' + form.dataset.mode, 'POST', data);
        location.replace('../stories.html');
    } catch (error) {
        feedback.textContent = error.status ? error.message : 'Провери връзката с API сървъра.';
        submit.disabled = false;
    }
};
