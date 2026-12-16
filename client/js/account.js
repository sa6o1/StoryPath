const form = $('#auth');
const feedback = $('#feedback');
const password = $('#password');
$('#eye').onclick = () => {
    const visible = password.type === 'password';
    password.type = visible ? 'text' : 'password';
    $('#eye').setAttribute('aria-pressed',!visible);
    $('#eye').setAttribute('aria-label',visible ? 'Покажи паролата' : 'Скрий паролата');
};
if ($('#strength')) password.oninput = () => {
    const text = password.value;
    const marks = [text.length >= 8, /[A-Z]/.test(text), /[a-z]/.test(text), /[0-9]/.test(text), /[^a-zA-Z0-9]/.test(text)];
    $('#strength').value = marks.filter(Boolean).length;
    $('#hint').textContent = marks.every(Boolean) ? 'Паролата покрива изискванията.' :
        'Поне 8 знака, малка и главна латинска буква, цифра и символ.';
};
form.noValidate = true;
form.onsubmit = async event => {
    event.preventDefault();
    const data = Object.fromEntries(new FormData(form));
    const submit = form.querySelector('[type=submit]');
    submit.disabled = true;
    feedback.textContent = '';
    try {
        if (!form.checkValidity() || (data.displayName !== undefined && !data.displayName.trim()))
            throw Error('Попълни всички полета с валиден имейл и парола от поне 8 знака.');
        if ($('#strength') && $('#strength').value < 5) throw Error('Провери изискванията за паролата.');
        await requestApi('account/'+form.dataset.mode,'POST',data);
        toast('Успешен вход!');
        await animate(form,[{opacity:1},{opacity:.2,transform:'translateY(-12px)'}],380);
        location.replace('../stories.html');
    } catch (error) {
        feedback.textContent = error instanceof TypeError ? 'Провери връзката със сървъра.' : error.message;
        animate(feedback,[{transform:'translateX(-5px)'},{transform:'translateX(5px)'},{transform:'none'}]);
        submit.disabled = false;
    }
};
