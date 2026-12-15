"use strict";
(function () {
    // The business details live here. The owner's studio (admin/rules.html) can change the reservation rules,
    // and for now that change is only seen in the owner's own browser.
    const allSlots = window.SodamConstants.timeSlots;
    const current = {
        businessName: 'Sodam Pastry', phone: '+213 555 000 000', whatsappNumber: '',
        email: 'hello@sodam.example', address: 'Algiers, Algeria',
        hours: ['Sunday–Thursday · 10:00–18:00', 'Friday–Saturday · By arrangement'],
        noticeHours: 48, customCakeNoticeDays: 5, dailyLimit: 3, depositPercent: 30,
        timeSlots: [...allSlots], closedWeekdays: [], closedDates: []
    };
    const KEY = window.SodamConstants.keys.config;
    const isDay = (value) => typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value);
    const whole = (value, min, max) => Number.isInteger(value) && value >= min && value <= max;
    function rules() {
        const { noticeHours, customCakeNoticeDays, dailyLimit, depositPercent, timeSlots, closedWeekdays, closedDates } = current;
        return { noticeHours, customCakeNoticeDays, dailyLimit, depositPercent, timeSlots: [...timeSlots], closedWeekdays: [...closedWeekdays], closedDates: closedDates.map(period => ({ ...period })) };
    }
    /** The same checks for what the owner types and for what was saved before. */
    function problem(value) {
        if (!whole(value.dailyLimit, 1, 50))
            return 'Orders per day must be a whole number from 1 to 50.';
        if (!whole(value.noticeHours, 12, 168))
            return 'The standard notice must be from 12 to 168 hours.';
        if (!whole(value.customCakeNoticeDays, 2, 60))
            return 'The custom cake notice must be from 2 to 60 days.';
        if (!whole(value.depositPercent, 0, 100))
            return 'The deposit must be from 0 to 100%.';
        if (!Array.isArray(value.timeSlots) || !value.timeSlots.length || value.timeSlots.some(slot => !allSlots.includes(slot)))
            return 'Keep at least one time window open.';
        if (!Array.isArray(value.closedWeekdays) || value.closedWeekdays.some(day => !whole(day, 0, 6)))
            return 'Choose the days off again.';
        if (new Set(value.closedWeekdays).size >= 7)
            return 'Keep at least one day of the week open.';
        if (!Array.isArray(value.closedDates) || value.closedDates.some(period => !isDay(period?.from) || !isDay(period?.to) || period.to < period.from))
            return 'A closed period must end on or after the day it starts.';
        return null;
    }
    const saved = window.SodamStorage.read(KEY, null);
    if (saved && typeof saved === 'object') {
        // Older saves miss the rules added later: those keep their defaults
        const merged = { ...rules(), ...saved };
        if (!problem(merged))
            Object.assign(current, merged);
    }
    function get(key) { return current[key]; }
    function setRules(next) {
        const clean = {
            ...next,
            timeSlots: allSlots.filter(slot => next.timeSlots.includes(slot)),
            closedWeekdays: [...new Set(next.closedWeekdays)].sort(),
            closedDates: [...next.closedDates].sort((a, b) => a.from.localeCompare(b.from))
                .map(({ from, to, note }) => (note?.trim() ? { from, to, note: note.trim() } : { from, to }))
        };
        const error = problem(clean);
        if (error)
            throw new Error(error);
        try {
            window.SodamStorage.write(KEY, clean);
        }
        catch (error) {
            throw new Error('Could not save the rules in this browser.');
        }
        Object.assign(current, clean);
    }
    function closedReason(date, from = current) {
        const period = from.closedDates.find(item => item.from <= date && date <= item.to);
        if (period)
            return period.note || 'Closed';
        return from.closedWeekdays.includes(new Date(`${date}T12:00:00`).getDay()) ? 'Day off' : null;
    }
    function noticeFor(category) {
        const { t } = window.SodamI18n;
        const hours = category === 'custom-cakes' ? Math.max(current.noticeHours, current.customCakeNoticeDays * 24) : current.noticeHours;
        const inDays = hours > 48 && hours % 24 === 0;
        const label = inDays ? t('{count} days', { count: hours / 24 }) : t('{count} hours', { count: hours });
        return { hours, label, short: inDays ? label : t('{count}h', { count: hours }) };
    }
    window.SodamConfig = { get, rules, setRules, closedReason, noticeFor };
})();
