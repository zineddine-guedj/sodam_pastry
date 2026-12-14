"use strict";
(function () {
    const { t } = window.SodamI18n;
    const grid = document.getElementById('gallery-grid');
    if (!grid || !window.CreationsStore || !window.CreationTemplate)
        return;
    const count = document.getElementById('results-count');
    const empty = document.getElementById('gallery-empty');
    const labels = window.SodamConstants.categories;
    const filters = Object.entries({ all: t('All'), ...labels }).map(([value, name]) => {
        const chip = document.createElement('button');
        chip.className = 'chip';
        chip.type = 'button';
        chip.dataset.filter = value;
        chip.classList.toggle('is-active', value === 'all');
        chip.setAttribute('aria-pressed', String(value === 'all'));
        const number = document.createElement('span');
        number.className = 'chip__count';
        chip.append(t(name), number);
        return chip;
    });
    const row = document.getElementById('category-filters');
    row.append(...filters);
    let activeFilter = 'all';
    function render() {
        const published = window.CreationsStore.all().filter(item => item.status === 'published')
            .sort((a, b) => (b.date || '').localeCompare(a.date || ''));
        filters.forEach(chip => {
            const inside = published.filter(item => item.category === chip.dataset.filter).length;
            chip.querySelector('.chip__count').textContent = inside ? String(inside) : '';
        });
        const shown = published.filter(item => activeFilter === 'all' || item.category === activeFilter);
        grid.replaceChildren(...shown.map(item => window.CreationTemplate.galleryCard(item)));
        const categoryName = t(activeFilter === 'all' ? 'All creations' : labels[activeFilter] || activeFilter);
        count.textContent = `${t(shown.length === 1 ? '{count} little joy' : '{count} little joys', { count: shown.length })} · ${categoryName}`;
        empty.hidden = shown.length > 0;
        empty.innerHTML = t(published.length && activeFilter !== 'all'
            ? 'No creations in this category yet. <a href="reserve-pastry.html">Dream up something of your own</a>.'
            : 'No creations here yet. Check back soon, or <a href="reserve-pastry.html">dream up something of your own</a>.');
    }
    /* ---------- One line to slide, or all the categories ---------- */
    const bar = document.getElementById('filter-bar');
    const toggle = document.getElementById('filter-toggle');
    const isOpen = () => bar.classList.contains('is-open');
    // The chips fade out on the side where there are more of them
    function paintRow() {
        const hiddenWidth = row.scrollWidth - row.clientWidth;
        const slid = Math.abs(row.scrollLeft); // negative in Arabic
        row.classList.toggle('has-before', !isOpen() && slid > 4);
        row.classList.toggle('has-after', !isOpen() && hiddenWidth - slid > 4);
        toggle.hidden = !isOpen() && hiddenWidth <= 4;
    }
    function setOpen(open) {
        bar.classList.toggle('is-open', open);
        toggle.setAttribute('aria-expanded', String(open));
        toggle.setAttribute('aria-label', t(open ? 'Show one line of categories' : 'Show all categories'));
        if (!open)
            row.querySelector('.is-active')?.scrollIntoView({ inline: 'center', block: 'nearest' });
        paintRow();
    }
    toggle.addEventListener('click', () => setOpen(!isOpen()));
    row.addEventListener('scroll', paintRow, { passive: true });
    new ResizeObserver(paintRow).observe(row);
    filters.forEach(button => button.addEventListener('click', () => {
        activeFilter = button.dataset.filter;
        filters.forEach(item => {
            const selected = item === button;
            item.classList.toggle('is-active', selected);
            item.setAttribute('aria-pressed', String(selected));
        });
        render();
        setOpen(false);
    }));
    document.addEventListener('sodam:data-changed', event => {
        if (!event.detail?.key || event.detail.key === window.CreationsStore.key)
            render();
    });
    render();
})();
