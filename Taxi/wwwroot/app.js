const apiUrl = '/api';

let currentTab = 'cars';      
let cars = [];
let drivers = [];
let searchText = '';
let sortField = { cars: 'id', drivers: 'id' };
let sortDir = { cars: 1, drivers: 1 };   
let editId = null;            

const carColumns = [
    { field: 'id', title: 'ID', num: true },
    { field: 'brand', title: 'Марка' },
    { field: 'model', title: 'Модель' },
    { field: 'engineVolume', title: 'Двигун, л', num: true },
    { field: 'year', title: 'Рік', num: true },
    { field: 'age', title: 'Вік', num: true },
    { field: 'driversCount', title: 'Водіїв', num: true },
];
const driverColumns = [
    { field: 'id', title: 'ID', num: true },
    { field: 'fullName', title: 'ПІБ' },
    { field: 'rating', title: 'Рейтинг', num: true },
    { field: 'status', title: 'Статус' },
    { field: 'carName', title: 'Автомобіль' },
];

function el(id) {
    return document.getElementById(id);
}

function escapeHtml(text) {
    return String(text)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
}

function showToast(text, isError) {
    const div = document.createElement('div');
    div.className = isError ? 'toast error' : 'toast';
    div.textContent = text;
    el('toasts').appendChild(div);
    setTimeout(() => div.remove(), 4000);
}

async function sendRequest(method, url, body) {
    const start = performance.now();
    const options = { method: method };
    if (body) {
        options.headers = { 'Content-Type': 'application/json' };
        options.body = JSON.stringify(body);
    }

    let response;
    try {
        response = await fetch(apiUrl + url, options);
    } catch (e) {
        throw { status: 0, message: 'Немає зв\'язку з сервером.' };
    }
    
    if (response.status === 204) {
        return null;
    }

    const text = await response.text();
    const data = text ? JSON.parse(text) : null;

    if (!response.ok) {
        throw {
            status: response.status,
            message: data && data.error ? data.error : 'Помилка ' + response.status,
            errors: data ? data.errors : null,
        };
    }
    return data;
}

async function loadData() {
    el('state').textContent = 'Завантаження...';
    try {
        cars = await sendRequest('GET', '/cars');
        drivers = await sendRequest('GET', '/drivers');
        el('state').textContent = '';
    } catch (e) {
        el('state').textContent = 'Не вдалося завантажити дані: ' + e.message;
        showToast(e.message, true);
    }
    renderTable();
}

function getCarName(carId) {
    const car = cars.find((c) => c.id === carId);
    if (car) {
        return car.brand + ' ' + car.model;
    }
    return '#' + carId;
}

function countDrivers(carId) {
    return drivers.filter((d) => d.carId === carId).length;
}

function getValue(row, field) {
    if (field === 'driversCount') return countDrivers(row.id);
    if (field === 'carName') return getCarName(row.carId);
    if (field === 'status') return row.isBusy ? 'На замовленні' : 'Вільний';
    return row[field];
}

function getRows() {
    const columns = currentTab === 'cars' ? carColumns : driverColumns;
    let rows = currentTab === 'cars' ? cars : drivers;

    const q = searchText.trim().toLowerCase();
    if (q !== '') {
        rows = rows.filter((row) =>
            columns.some((col) => String(getValue(row, col.field)).toLowerCase().includes(q))
        );
    }

    const field = sortField[currentTab];
    const dir = sortDir[currentTab];
    return rows.slice().sort((a, b) => {
        const x = getValue(a, field);
        const y = getValue(b, field);
        if (typeof x === 'number') {
            return (x - y) * dir;
        }
        return String(x).localeCompare(String(y), 'uk') * dir;
    });
}

function renderStats() {
    const free = drivers.filter((d) => !d.isBusy).length;
    const busy = drivers.length - free;

    let avgRating = '—';
    if (drivers.length > 0) {
        const sum = drivers.reduce((acc, d) => acc + d.rating, 0);
        avgRating = (sum / drivers.length).toFixed(1);
    }

    let avgAge = '—';
    if (cars.length > 0) {
        const sum = cars.reduce((acc, c) => acc + c.age, 0);
        avgAge = (sum / cars.length).toFixed(1);
    }

    const items = [
        { value: cars.length, label: 'автомобілів у парку' },
        { value: free + ' / ' + busy, label: 'водіїв вільні / на замовленні' },
        { value: avgRating, label: 'середній рейтинг водіїв' },
        { value: avgAge, label: 'середній вік авто, років' },
    ];

    let html = '';
    items.forEach((item) => {
        html += '<div class="stat"><div class="stat-value">' + item.value + '</div>' +
            '<div class="stat-label">' + item.label + '</div></div>';
    });
    el('stats').innerHTML = html;
}

function renderTable() {
    renderStats();
    el('carsCount').textContent = cars.length;
    el('driversCount').textContent = drivers.length;
    
    document.querySelectorAll('.tab').forEach((tab) => {
        tab.classList.toggle('active', tab.dataset.tab === currentTab);
    });

    const columns = currentTab === 'cars' ? carColumns : driverColumns;
    
    let head = '<tr>';
    columns.forEach((col) => {
        const isSorted = sortField[currentTab] === col.field;
        const arrow = isSorted ? (sortDir[currentTab] === 1 ? ' ▲' : ' ▼') : '';
        head += '<th data-field="' + col.field + '" class="' + (col.num ? 'num' : '') + (isSorted ? ' sorted' : '') + '">' +
            col.title + '<span class="arrow">' + arrow + '</span></th>';
    });
    head += '<th></th></tr>';
    el('table').tHead.innerHTML = head;
    
    const rows = getRows();
    let body = '';
    rows.forEach((row) => {
        body += currentTab === 'cars' ? carRowHtml(row) : driverRowHtml(row);
    });
    el('table').tBodies[0].innerHTML = body;
    
    if (el('state').textContent === '' || el('state').dataset.empty === '1') {
        let message = '';
        if (rows.length === 0) {
            const total = currentTab === 'cars' ? cars.length : drivers.length;
            message = total === 0 ? 'Поки що порожньо. Натисніть «Додати».' : 'Нічого не знайдено.';
        }
        el('state').textContent = message;
        el('state').dataset.empty = message ? '1' : '0';
    }

    el('addBtn').textContent = currentTab === 'cars' ? 'Додати авто' : 'Додати водія';
}

function carRowHtml(car) {
    const ageClass = car.age >= 10 ? 'age old' : 'age';
    return '<tr>' +
        '<td class="num muted-cell">' + car.id + '</td>' +
        '<td class="strong">' + escapeHtml(car.brand) + '</td>' +
        '<td>' + escapeHtml(car.model) + '</td>' +
        '<td class="num">' + car.engineVolume.toFixed(1) + '</td>' +
        '<td class="num">' + car.year + '</td>' +
        '<td class="num"><span class="' + ageClass + '">' + car.age + '</span></td>' +
        '<td class="num">' + countDrivers(car.id) + '</td>' +
        '<td class="actions-cell" data-id="' + car.id + '">' +
        '<button class="row-btn" data-act="drivers">Водії</button>' +
        '<button class="row-btn" data-act="edit">Змінити</button>' +
        '<button class="row-btn del" data-act="delete">Видалити</button>' +
        '</td></tr>';
}

function getInitials(fullName) {
    const parts = fullName.trim().split(/\s+/);
    let result = parts[0].charAt(0);
    if (parts.length > 1) {
        result += parts[1].charAt(0);
    }
    return result.toUpperCase();
}

function driverRowHtml(driver) {
    const badge = driver.isBusy
        ? '<span class="badge busy">На замовленні</span>'
        : '<span class="badge free">Вільний</span>';
    const ratingClass = driver.rating >= 4.5 ? 'rating good' : driver.rating < 3 ? 'rating low' : 'rating';
    return '<tr>' +
        '<td class="num muted-cell">' + driver.id + '</td>' +
        '<td><span class="avatar">' + escapeHtml(getInitials(driver.fullName)) + '</span>' +
        '<span class="strong">' + escapeHtml(driver.fullName) + '</span></td>' +
        '<td class="num"><span class="' + ratingClass + '">★ ' + driver.rating.toFixed(1) + '</span></td>' +
        '<td>' + badge + '</td>' +
        '<td>' + escapeHtml(getCarName(driver.carId)) + '</td>' +
        '<td class="actions-cell" data-id="' + driver.id + '">' +
        '<button class="row-btn" data-act="edit">Змінити</button>' +
        '<button class="row-btn del" data-act="delete">Видалити</button>' +
        '</td></tr>';
}

function clearErrors(form) {
    form.querySelectorAll('.err').forEach((span) => {
        span.textContent = '';
        span.parentElement.classList.remove('invalid');
    });
    form.querySelector('.form-error').textContent = '';
}

function showErrors(form, err) {
    clearErrors(form);

    if (!err.errors) {
        form.querySelector('.form-error').textContent = err.message;
        return;
    }
    
    for (const prop in err.errors) {
        const name = prop.charAt(0).toLowerCase() + prop.slice(1);
        const span = el('err-' + name);
        const text = err.errors[prop].join(' ');
        if (span) {
            span.textContent = text;
            span.parentElement.classList.add('invalid');
        } else {
            form.querySelector('.form-error').textContent += text + ' ';
        }
    }
}

function openCarForm(car) {
    clearErrors(el('carForm'));
    if (car) {
        editId = car.id;
        el('carFormTitle').textContent = 'Редагування автомобіля';
        el('carBrand').value = car.brand;
        el('carModel').value = car.model;
        el('carEngine').value = car.engineVolume;
        el('carYear').value = car.year;
    } else {
        editId = null;
        el('carFormTitle').textContent = 'Новий автомобіль';
        el('carBrand').value = '';
        el('carModel').value = '';
        el('carEngine').value = 1.6;
        el('carYear').value = new Date().getFullYear();
    }
    el('carDialog').showModal();
    el('carBrand').focus();
}

el('carForm').addEventListener('submit', async (e) => {
    e.preventDefault();

    const car = {
        brand: el('carBrand').value,
        model: el('carModel').value,
        engineVolume: Number(el('carEngine').value),
        year: Number(el('carYear').value),
    };

    el('carSave').disabled = true;
    try {
        if (editId === null) {
            await sendRequest('POST', '/cars', car);
            showToast('Автомобіль додано.');
        } else {
            await sendRequest('PUT', '/cars/' + editId, car);
            showToast('Автомобіль оновлено.');
        }
        el('carDialog').close();
        await loadData();
    } catch (err) {
        showErrors(el('carForm'), err);
    }
    el('carSave').disabled = false;
});

el('carCancel').addEventListener('click', () => el('carDialog').close());

function openDriverForm(driver) {
    if (cars.length === 0) {
        showToast('Спочатку додайте хоча б один автомобіль.', true);
        return;
    }
    clearErrors(el('driverForm'));
    
    let options = '';
    cars.forEach((car) => {
        options += '<option value="' + car.id + '">' +
            escapeHtml(car.brand + ' ' + car.model + ' (' + car.year + ')') + '</option>';
    });
    el('driverCar').innerHTML = options;

    if (driver) {
        editId = driver.id;
        el('driverFormTitle').textContent = 'Редагування водія';
        el('driverName').value = driver.fullName;
        el('driverRating').value = driver.rating;
        el('driverCar').value = driver.carId;
        el('driverBusy').checked = driver.isBusy;
    } else {
        editId = null;
        el('driverFormTitle').textContent = 'Новий водій';
        el('driverName').value = '';
        el('driverRating').value = 5;
        el('driverBusy').checked = false;
    }
    el('driverDialog').showModal();
    el('driverName').focus();
}

el('driverForm').addEventListener('submit', async (e) => {
    e.preventDefault();

    const driver = {
        fullName: el('driverName').value,
        rating: Number(el('driverRating').value),
        isBusy: el('driverBusy').checked,
        carId: Number(el('driverCar').value),
    };

    el('driverSave').disabled = true;
    try {
        if (editId === null) {
            await sendRequest('POST', '/drivers', driver);
            showToast('Водія додано.');
        } else {
            await sendRequest('PUT', '/drivers/' + editId, driver);
            showToast('Водія оновлено.');
        }
        el('driverDialog').close();
        await loadData();
    } catch (err) {
        showErrors(el('driverForm'), err);
    }
    el('driverSave').disabled = false;
});

el('driverCancel').addEventListener('click', () => el('driverDialog').close());

function confirmAction(text) {
    return new Promise((resolve) => {
        el('confirmText').textContent = text;
        el('confirmYes').onclick = () => { el('confirmDialog').close(); resolve(true); };
        el('confirmNo').onclick = () => { el('confirmDialog').close(); resolve(false); };
        el('confirmDialog').showModal();
    });
}

async function deleteRequest(url, question, successText) {
    const sure = await confirmAction(question);
    if (!sure) return;

    try {
        await sendRequest('DELETE', url);
        showToast(successText);
        await loadData();
    } catch (err) {
        showToast(err.message, true);
    }
}

function deleteItem(id) {
    if (currentTab === 'cars') {
        const car = cars.find((c) => c.id === id);
        deleteRequest('/cars/' + id,
            'Видалити ' + car.brand + ' ' + car.model + '? Водіїв цього авто також буде видалено.',
            'Автомобіль видалено.');
    } else {
        const driver = drivers.find((d) => d.id === id);
        deleteRequest('/drivers/' + id,
            'Видалити водія ' + driver.fullName + '?',
            'Водія видалено.');
    }
}

el('deleteAllBtn').addEventListener('click', () => {
    if (currentTab === 'cars') {
        deleteRequest('/cars', 'Видалити ВСІ автомобілі разом з водіями?', 'Усі автомобілі видалено.');
    } else {
        deleteRequest('/drivers', 'Видалити ВСІХ водіїв?', 'Усіх водіїв видалено.');
    }
});

async function showCarDrivers(car) {
    el('driversTitle').textContent = 'Водії: ' + car.brand + ' ' + car.model;
    el('driversList').innerHTML = '<li>Завантаження...</li>';
    el('driversDialog').showModal();

    try {
        const list = await sendRequest('GET', '/cars/' + car.id + '/drivers');
        if (list.length === 0) {
            el('driversList').innerHTML = '<li>За цим автомобілем водіїв немає.</li>';
            return;
        }
        let html = '';
        list.forEach((d) => {
            html += '<li>' + escapeHtml(d.fullName) + ', рейтинг ' + d.rating + (d.isBusy ? ' (зайнятий)' : '') + '</li>';
        });
        el('driversList').innerHTML = html;
    } catch (err) {
        el('driversList').innerHTML = '<li>' + escapeHtml(err.message) + '</li>';
    }
}

el('driversClose').addEventListener('click', () => el('driversDialog').close());

el('table').addEventListener('click', (e) => {
    const th = e.target.closest('th[data-field]');
    if (th) {
        const field = th.dataset.field;
        if (sortField[currentTab] === field) {
            sortDir[currentTab] = -sortDir[currentTab];
        } else {
            sortField[currentTab] = field;
            sortDir[currentTab] = 1;
        }
        renderTable();
        return;
    }

    const button = e.target.closest('button[data-act]');
    if (!button) return;

    const id = Number(button.parentElement.dataset.id);
    const action = button.dataset.act;

    if (action === 'delete') {
        deleteItem(id);
    } else if (action === 'edit') {
        if (currentTab === 'cars') {
            openCarForm(cars.find((c) => c.id === id));
        } else {
            openDriverForm(drivers.find((d) => d.id === id));
        }
    } else if (action === 'drivers') {
        showCarDrivers(cars.find((c) => c.id === id));
    }
});

document.querySelectorAll('.tab').forEach((tab) => {
    tab.addEventListener('click', () => {
        currentTab = tab.dataset.tab;
        searchText = '';
        el('search').value = '';
        el('state').textContent = '';
        renderTable();
    });
});

el('search').addEventListener('input', (e) => {
    searchText = e.target.value;
    el('state').textContent = '';
    renderTable();
});

el('addBtn').addEventListener('click', () => {
    if (currentTab === 'cars') {
        openCarForm(null);
    } else {
        openDriverForm(null);
    }
});

el('csvBtn').addEventListener('click', () => {
    const columns = currentTab === 'cars' ? carColumns : driverColumns;
    const lines = [];

    lines.push(columns.map((c) => '"' + c.title + '"').join(';'));
    getRows().forEach((row) => {
        const cells = columns.map((c) => '"' + String(getValue(row, c.field)).replace(/"/g, '""') + '"');
        lines.push(cells.join(';'));
    });
    
    const blob = new Blob(['\ufeff' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = currentTab + '.csv';
    link.click();
    URL.revokeObjectURL(link.href);
    showToast('Файл CSV збережено.');
});

function setTheme(theme) {
    document.documentElement.dataset.theme = theme;
    localStorage.setItem('theme', theme);
}

const savedTheme = localStorage.getItem('theme');
if (savedTheme) {
    document.documentElement.dataset.theme = savedTheme;
} else if (window.matchMedia('(prefers-color-scheme: dark)').matches) {
    document.documentElement.dataset.theme = 'dark';
}

el('themeBtn').addEventListener('click', () => {
    const isDark = document.documentElement.dataset.theme === 'dark';
    setTheme(isDark ? 'light' : 'dark');
});

loadData();
