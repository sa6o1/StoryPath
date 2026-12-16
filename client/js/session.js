// Използваме едно и също име на хоста за страницата и за сесията.
const apiRoot = 'http://' + location.hostname + ':5080/api/';

async function requestApi(path, method = 'GET', body = null) {
    const options = { method, credentials: 'include', headers: {} };
    if (method === 'POST') options.headers['X-Story-Client'] = '1';
    if (body !== null) {
        options.headers['Content-Type'] = 'application/json';
        options.body = JSON.stringify(body);
    }
    const response = await fetch(apiRoot + path, options);
    if (!response.ok) {
        const error = new Error('Грешка от сървъра.');
        error.status = response.status;
        if (response.headers.get('content-type')?.includes('text/plain') && response.status < 500)
            error.message = await response.text();
        throw error;
    }
    return response.status === 204 ? null : response.json();
}
