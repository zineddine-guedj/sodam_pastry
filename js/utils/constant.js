"use strict";
(function () {
    window.SodamConstants = Object.freeze({
        storagePrefix: 'sodam:',
        events: Object.freeze({ dataChanged: 'sodam:data-changed' }),
        keys: Object.freeze({
            creations: 'sodam:creations', reservations: 'sodam:reservations',
            messages: 'sodam:messages', reservationDraft: 'sodam:reservation-draft',
            adminSession: 'sodam:admin-session', lastReservation: 'sodam:last-reservation', config: 'sodam:config',
            demoAdded: 'sodam:demo-added', samplesAdded: 'sodam:samples-added', lastBackup: 'sodam:last-backup'
        }),
        categories: Object.freeze({
            pavlova: 'Pavlova', 'dome-cakes': 'Dome cakes', 'custom-cakes': 'Custom cakes',
            'fruit-cakes': 'Fruit cakes', tarts: 'Tarts', choux: 'Éclairs & choux', macarons: 'Macarons',
            cookies: 'Cookies & brownies', 'dessert-boxes': 'Dessert boxes', seasonal: 'Seasonal'
        }),
        categoriesByPiece: Object.freeze(['choux', 'macarons', 'cookies']),
        timeSlots: Object.freeze(['10:00-12:00', '14:00-16:00', '16:00-18:00']),
        reservationStatuses: Object.freeze({
            new: 'New', confirmed: 'Confirmed', 'deposit-paid': 'Deposit paid', ready: 'Ready', completed: 'Completed', cancelled: 'Cancelled'
        })
    });
})();
