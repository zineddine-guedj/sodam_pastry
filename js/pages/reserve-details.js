"use strict";
(function () {
    const { t, locale } = window.SodamI18n;
    const form = document.getElementById('details-form');
    if (!form)
        return;
    const draftStore = window.ReservationDraft;
    const draft = draftStore.get();
    if (!draft.pastry) {
        location.replace('reserve-pastry.html');
        return;
    }
    const monthLabel = document.getElementById('cal-month');
    const calendarBody = document.getElementById('cal-body');
    const previousMonth = document.getElementById('cal-prev');
    const nextMonth = document.getElementById('cal-next');
    const selectedDate = document.getElementById('selected-date');
    const dateValue = document.getElementById('date-value');
    const notice = window.SodamConfig.noticeFor(draft.category).label;
    const note = document.querySelector('.calendar__note');
    const noteText = t('Please allow at least {notice}. Dates remain subject to availability.', { notice });
    const minBookingAt = draftStore.earliestStart(draft);
    const minDate = new Date(minBookingAt.getFullYear(), minBookingAt.getMonth(), minBookingAt.getDate());
    let month = new Date(minDate.getFullYear(), minDate.getMonth(), 1);
    let chosen = draft.date ? new Date(`${draft.date}T12:00:00`) : null;
    const closedReason = window.SodamConfig.closedReason;
    const timeSlots = window.SodamConfig.get('timeSlots');
    // The day still has a free window when its last one starts after the notice period
    const lastStartHour = Math.max(...timeSlots.map(slot => Number(slot.slice(0, 2))));
    if (chosen && (chosen < minDate || closedReason(toYmd(chosen)) || window.ReservationsStore.fullDays().has(toYmd(chosen))))
        chosen = null;
    if (chosen)
        month = new Date(chosen.getFullYear(), chosen.getMonth(), 1);
    const pastrySummary = document.getElementById('pastry-summary');
    const reservationSummary = window.ReservationTemplates.summary(draft);
    if (pastrySummary)
        pastrySummary.textContent = `${reservationSummary.pastry} · ${reservationSummary.size}`;
    function toYmd(date) { return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`; }
    function formatDate(date) { return date.toLocaleDateString(locale, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }); }
    function paintChosen() {
        if (!chosen)
            return;
        selectedDate.value = formatDate(chosen);
        dateValue.value = toYmd(chosen);
    }
    // Names of the days in the language of the page. 1 January 2024 was a Monday.
    document.querySelectorAll('.calendar__table th abbr').forEach((day, index) => {
        const date = new Date(2024, 0, index + 1);
        day.title = date.toLocaleDateString(locale, { weekday: 'long' });
        day.textContent = date.toLocaleDateString(locale, { weekday: 'narrow' });
    });
    function renderCalendar() {
        monthLabel.textContent = month.toLocaleDateString(locale, { month: 'long', year: 'numeric' });
        const firstMonth = new Date(minDate.getFullYear(), minDate.getMonth(), 1);
        if (month <= firstMonth && document.activeElement === previousMonth)
            nextMonth.focus();
        previousMonth.disabled = month <= firstMonth;
        const focusedDay = document.activeElement?.dataset.date;
        const fullDays = window.ReservationsStore.fullDays();
        const today = toYmd(new Date());
        calendarBody.replaceChildren();
        const firstDay = (new Date(month.getFullYear(), month.getMonth(), 1).getDay() + 6) % 7;
        const days = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
        let row = document.createElement('tr');
        for (let i = 0; i < firstDay; i++)
            row.append(document.createElement('td'));
        for (let day = 1; day <= days; day++) {
            if (row.children.length === 7) {
                calendarBody.append(row);
                row = document.createElement('tr');
            }
            const cell = document.createElement('td');
            const date = new Date(month.getFullYear(), month.getMonth(), day, 12);
            const button = document.createElement('button');
            button.className = 'calendar__day';
            button.type = 'button';
            button.dataset.date = toYmd(date);
            button.textContent = String(day);
            const closed = Boolean(closedReason(toYmd(date)));
            const full = !closed && fullDays.has(toYmd(date));
            button.classList.toggle('is-full', full);
            button.classList.toggle('is-closed', closed);
            button.setAttribute('aria-label', closed ? t('{date}, closed', { date: formatDate(date) })
                : full ? t('{date}, fully booked', { date: formatDate(date) }) : formatDate(date));
            if (today === button.dataset.date)
                button.classList.add('is-today');
            const latestSlot = new Date(date.getFullYear(), date.getMonth(), date.getDate(), lastStartHour);
            button.disabled = closed || full || latestSlot < minBookingAt;
            if (chosen && toYmd(chosen) === button.dataset.date) {
                button.classList.add('is-selected');
                button.setAttribute('aria-pressed', 'true');
            }
            else
                button.setAttribute('aria-pressed', 'false');
            cell.append(button);
            row.append(cell);
        }
        while (row.children.length && row.children.length < 7)
            row.append(document.createElement('td'));
        if (row.children.length)
            calendarBody.append(row);
        // The days are new buttons: give the keyboard back its place
        if (focusedDay)
            calendarBody.querySelector(`[data-date="${focusedDay}"]`)?.focus();
    }
    function changeMonth(step) {
        month = new Date(month.getFullYear(), month.getMonth() + step, 1);
        renderCalendar();
    }
    previousMonth.addEventListener('click', () => changeMonth(-1));
    nextMonth.addEventListener('click', () => changeMonth(1));
    calendarBody.addEventListener('click', event => {
        const button = event.target.closest('[data-date]');
        if (!button || button.disabled)
            return;
        chosen = new Date(`${button.dataset.date}T12:00:00`);
        note.textContent = noteText;
        paintChosen();
        renderCalendar();
    });
    const problem = draft.date ? draftStore.dateProblem(draft) : null;
    note.textContent = problem === 'full' ? t('That day has just filled up. Please choose another one.')
        : problem === 'closed' ? t('The kitchen is closed that day. Please choose another one.')
            : problem === 'time' ? t('That time window is no longer offered. Please choose another one.')
                : problem === 'notice' ? t('Your earlier date is now too soon. Please choose a new date or time, at least {notice} from now.', { notice })
                    : noteText;
    if (chosen)
        paintChosen();
    else {
        selectedDate.value = '';
        dateValue.value = '';
    }
    renderCalendar();
    // Only the windows the owner offers
    form.querySelectorAll('[name="time"]').forEach(input => {
        input.closest('.chip-radio').hidden = !timeSlots.includes(input.value);
    });
    const preferredTime = [draft.time, '14:00-16:00', timeSlots[0]].find(slot => slot && timeSlots.includes(slot));
    const time = form.querySelector(`[name="time"][value="${CSS.escape(preferredTime || '')}"]`);
    if (time)
        time.checked = true;
    const fulfilment = form.querySelector(`[name="fulfilment"][value="${CSS.escape(draft.fulfilment || 'delivery')}"]`);
    if (fulfilment)
        fulfilment.checked = true;
    const message = document.getElementById('cake-message');
    const allergies = document.getElementById('allergies');
    if (message)
        message.value = draft.message || '';
    if (allergies)
        allergies.value = draft.allergies || '';
    const fulfilmentNote = document.getElementById('fulfilment-note');
    const updateFulfilment = () => {
        const mode = form.querySelector('[name="fulfilment"]:checked')?.value || 'delivery';
        fulfilmentNote.textContent = fulfilmentNote.dataset[mode];
    };
    form.querySelectorAll('[name="fulfilment"]').forEach(input => input.addEventListener('change', updateFulfilment));
    form.querySelectorAll('[name="time"]').forEach(input => input.addEventListener('change', () => {
        note.textContent = noteText;
    }));
    updateFulfilment();
    const uploadInput = document.getElementById('inspiration');
    const uploadList = document.getElementById('upload-list');
    const uploadStatus = document.getElementById('upload-status');
    const maxPhotos = 5; // kept as text in the browser, which holds about 5 MB
    let photos = Array.isArray(draft.inspiration) ? [...draft.inspiration] : [];
    function renderPhotos() {
        uploadList.replaceChildren();
        photos.forEach((src, index) => {
            const li = document.createElement('li');
            const img = document.createElement('img');
            img.src = src;
            img.alt = t('Inspiration photo {number}', { number: index + 1 });
            const remove = document.createElement('button');
            remove.type = 'button';
            remove.dataset.removePhoto = String(index);
            remove.textContent = t('Remove');
            remove.setAttribute('aria-label', t('Remove inspiration photo {number}', { number: index + 1 }));
            li.append(img, remove);
            uploadList.append(li);
        });
        uploadStatus.textContent = photos.length
            ? t('Inspiration photos ready: {count} of {max}', { count: photos.length, max: maxPhotos })
            : t('Photos are optional. Each image is resized before it is saved.');
    }
    uploadInput?.addEventListener('change', async () => {
        const selectedFiles = [...uploadInput.files];
        uploadInput.disabled = true;
        uploadStatus.textContent = t('Preparing your photos…');
        try {
            const room = Math.max(0, maxPhotos - photos.length);
            for (const file of selectedFiles.slice(0, room))
                photos.push(await window.SodamImages.read(file, { maxDimension: 1000, quality: 0.72 }));
            renderPhotos();
            if (selectedFiles.length > room)
                uploadStatus.textContent = t('You can add up to {max} photos. Remove one to add another.', { max: maxPhotos });
        }
        catch (error) {
            renderPhotos(); // keep the ones that worked
            uploadStatus.textContent = error.message || t('Could not read the selected photo.');
        }
        finally {
            uploadInput.disabled = false;
            uploadInput.value = '';
        }
    });
    uploadList?.addEventListener('click', event => {
        const button = event.target.closest('[data-remove-photo]');
        if (!button)
            return;
        photos.splice(Number(button.dataset.removePhoto), 1);
        renderPhotos();
    });
    renderPhotos();
    document.addEventListener('sodam:data-changed', event => {
        if (!event.detail.key || event.detail.key === window.ReservationsStore.key)
            renderCalendar();
    });
    const checked = (name) => form.querySelector(`[name="${name}"]:checked`)?.value;
    const collect = () => ({
        ...(chosen ? { date: toYmd(chosen) } : {}),
        time: checked('time'), fulfilment: checked('fulfilment'),
        message: message.value.trim(), allergies: allergies.value.trim(), inspiration: photos
    });
    draftStore.keepOnLeave(collect);
    form.addEventListener('submit', event => {
        event.preventDefault();
        if (!chosen) {
            note.textContent = t('Choose a preferred date to continue.');
            document.getElementById('cal-month').focus();
            return;
        }
        const timeValue = checked('time');
        if (!timeValue || !checked('fulfilment'))
            return;
        const startHour = Number(timeValue.slice(0, 2));
        const requestedAt = new Date(chosen.getFullYear(), chosen.getMonth(), chosen.getDate(), startHour);
        if (requestedAt < minBookingAt) {
            note.textContent = t('Please choose a time at least {notice} from now, subject to availability.', { notice });
            return;
        }
        try {
            draftStore.update(collect());
        }
        catch (error) {
            note.textContent = t('This browser could not save your details. Remove some inspiration photos and try again.');
            return;
        }
        location.href = 'reserve-contact.html';
    });
})();
