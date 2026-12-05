(function () {
    'use strict';

    const $ = (selector, root = document) => root.querySelector(selector);
    const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));
    const propertyCards = $$('.property-card');
    const favoritesKey = 'abims-saved-properties';
    const whatsappNumber = '2347062944139';

    if (window.AOS) {
        window.AOS.init({
            duration: 650,
            once: true,
            offset: 50
        });
    } else {
        $$('[data-aos]').forEach(element => element.removeAttribute('data-aos'));
    }

    // Mobile navigation
    const mobileMenuBtn = $('.mobile-menu-btn');
    const navLinks = $('.nav-links');

    function closeMobileMenu() {
        if (!mobileMenuBtn || !navLinks) return;
        navLinks.classList.remove('active');
        mobileMenuBtn.setAttribute('aria-expanded', 'false');
    }

    if (mobileMenuBtn && navLinks) {
        mobileMenuBtn.addEventListener('click', () => {
            const isOpen = navLinks.classList.toggle('active');
            mobileMenuBtn.setAttribute('aria-expanded', String(isOpen));
        });

        $$('.nav-links a').forEach(link => link.addEventListener('click', closeMobileMenu));
        document.addEventListener('click', event => {
            if (!navLinks.contains(event.target) && !mobileMenuBtn.contains(event.target)) {
                closeMobileMenu();
            }
        });
    }

    // Hero carousel
    const slides = $$('.hero-slide');
    const slideButtons = $$('.hero-slider-nav button');
    const heroSlider = $('.hero-slider');
    let currentSlide = 0;
    let slideTimer;
    let carouselPaused = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    function showSlide(index) {
        if (!slides.length) return;
        currentSlide = (index + slides.length) % slides.length;

        slides.forEach((slide, slideIndex) => {
            const isActive = slideIndex === currentSlide;
            slide.classList.toggle('active', isActive);
            slide.setAttribute('aria-hidden', String(!isActive));
            slide.toggleAttribute('inert', !isActive);
        });

        slideButtons.forEach((button, buttonIndex) => {
            const isActive = buttonIndex === currentSlide;
            button.classList.toggle('active', isActive);
            button.setAttribute('aria-pressed', String(isActive));
        });
    }

    function stopCarousel() {
        window.clearInterval(slideTimer);
    }

    function startCarousel() {
        stopCarousel();
        if (carouselPaused || slides.length < 2 || heroSlider?.contains(document.activeElement)) return;
        slideTimer = window.setInterval(() => showSlide(currentSlide + 1), 6500);
    }

    window.changeSlide = direction => {
        showSlide(currentSlide + direction);
        startCarousel();
    };

    slideButtons.forEach((button, index) => {
        button.addEventListener('click', () => {
            showSlide(index);
            startCarousel();
        });
    });

    if (heroSlider) {
        heroSlider.addEventListener('mouseenter', stopCarousel);
        heroSlider.addEventListener('mouseleave', startCarousel);
        heroSlider.addEventListener('focusin', stopCarousel);
        heroSlider.addEventListener('focusout', event => {
            if (!heroSlider.contains(event.relatedTarget)) startCarousel();
        });
    }

    document.addEventListener('visibilitychange', () => {
        if (document.hidden) stopCarousel();
        else startCarousel();
    });
    showSlide(0);
    startCarousel();

    // Sticky property search
    const stickySearch = $('#stickySearch');
    const heroSection = $('.hero-slider');
    let searchDismissed = false;

    function updateStickySearch() {
        if (!stickySearch || !heroSection) return;
        const shouldShow = window.scrollY > heroSection.offsetTop + heroSection.offsetHeight - 100;
        if (!shouldShow) searchDismissed = false;
        stickySearch.classList.toggle('visible', shouldShow && !searchDismissed);
    }

    if (stickySearch && heroSection) {
        window.addEventListener('scroll', updateStickySearch, { passive: true });
        window.addEventListener('resize', updateStickySearch);
        $('#closeSearchBtn')?.addEventListener('click', () => {
            searchDismissed = true;
            stickySearch.classList.remove('visible');
        });
        updateStickySearch();
    }

    // Property search and filters
    const searchInput = $('#searchInput');
    const typeFilter = $('#propertyType');
    const priceFilter = $('#priceRange');
    const resultsSummary = $('#propertyResultsSummary');
    const emptyState = $('#propertyEmptyState');
    const clearFiltersButton = $('#clearPropertyFilters');

    function matchesPrice(price, range) {
        if (!range) return true;
        if (!Number.isFinite(price) || price <= 0) return false;
        const openRange = range.match(/^(\d+)\+$/);
        if (openRange) return price >= Number(openRange[1]);

        const closedRange = range.match(/^(\d+)-(\d+)$/);
        if (!closedRange) return true;
        return price >= Number(closedRange[1]) && price <= Number(closedRange[2]);
    }

    window.filterProperties = function () {
        const term = searchInput ? searchInput.value.trim().toLocaleLowerCase() : '';
        const selectedType = typeFilter ? typeFilter.value : '';
        const selectedPrice = priceFilter ? priceFilter.value : '';
        let visibleCount = 0;

        propertyCards.forEach(card => {
            const title = $('.property-info h3', card)?.textContent.toLocaleLowerCase() || '';
            const location = $('.property-location', card)?.textContent.toLocaleLowerCase() || '';
            const cardType = card.dataset.type || '';
            const cardPrice = Number(card.dataset.price);
            const isVisible = (!term || title.includes(term) || location.includes(term)) &&
                (!selectedType || cardType === selectedType) &&
                matchesPrice(cardPrice, selectedPrice);

            card.hidden = !isVisible;
            if (isVisible) visibleCount += 1;
        });

        if (resultsSummary) {
            resultsSummary.textContent = `Showing ${visibleCount} of ${propertyCards.length} properties`;
        }
        if (emptyState) emptyState.hidden = visibleCount > 0;
        if (clearFiltersButton) {
            clearFiltersButton.hidden = !term && !selectedType && !selectedPrice;
        }
    };

    searchInput?.addEventListener('input', window.filterProperties);
    typeFilter?.addEventListener('change', window.filterProperties);
    priceFilter?.addEventListener('change', window.filterProperties);
    clearFiltersButton?.addEventListener('click', () => {
        if (searchInput) searchInput.value = '';
        if (typeFilter) typeFilter.value = '';
        if (priceFilter) priceFilter.value = '';
        window.filterProperties();
        searchInput?.focus();
    });
    window.filterProperties();

    // Saved properties
    function readFavorites() {
        try {
            const saved = JSON.parse(window.localStorage.getItem(favoritesKey) || '[]');
            return Array.isArray(saved) ? saved.filter(item => typeof item === 'string') : [];
        } catch (error) {
            console.warn('Saved properties could not be loaded.', error);
            return [];
        }
    }

    let favorites = readFavorites();

    function saveFavorites() {
        try {
            window.localStorage.setItem(favoritesKey, JSON.stringify(favorites));
        } catch (error) {
            console.warn('Saved properties could not be stored in this browser.', error);
        }
    }

    function setFavoriteState(button, isSaved) {
        const title = $('.property-info h3', button.closest('.property-card'))?.textContent.trim() || 'property';
        const icon = $('i', button);
        button.classList.toggle('saved', isSaved);
        button.setAttribute('aria-pressed', String(isSaved));
        button.setAttribute('aria-label', `${isSaved ? 'Remove' : 'Save'} ${title} ${isSaved ? 'from' : 'to'} saved properties`);
        if (icon) icon.className = isSaved ? 'fas fa-heart' : 'far fa-heart';
    }

    propertyCards.forEach(card => {
        const button = $('.property-actions button', card);
        const title = $('.property-info h3', card)?.textContent.trim();
        if (button && title) {
            setFavoriteState(button, favorites.includes(title));
        }
    });

    window.toggleFavorite = function (button) {
        const card = button.closest('.property-card');
        const title = $('.property-info h3', card)?.textContent.trim();
        if (!title) return;

        const isSaved = favorites.includes(title);
        favorites = isSaved ? favorites.filter(item => item !== title) : [...favorites, title];
        setFavoriteState(button, !isSaved);
        saveFavorites();
    };

    // Property photos open a keyboard-accessible image preview.
    const imageModal = $('#imageModal');
    const modalImage = $('#modalImage');
    const videoModal = $('#videoModal');
    const modalVideo = $('#modalVideo');
    const cleaningModal = $('#cleaningModal');
    let activeModal = null;
    let modalReturnFocus = null;

    function openModal(modal, focusTarget) {
        if (!modal) return;
        activeModal = modal;
        modalReturnFocus = document.activeElement;
        modal.style.display = 'flex';
        document.body.classList.add('modal-open');
        focusTarget?.focus();
    }

    function closeModal(modal) {
        if (!modal) return;
        modal.style.display = 'none';
        if (modal === videoModal && modalVideo) {
            modalVideo.pause();
            modalVideo.removeAttribute('src');
            modalVideo.load();
        }
        if (modal === cleaningModal) $('#cleaningBookingForm')?.reset();
        if (activeModal === modal) {
            activeModal = null;
            document.body.classList.remove('modal-open');
            modalReturnFocus?.focus();
            modalReturnFocus = null;
        }
    }

    function showPropertyImage(card) {
        const imageSource = card.dataset.image;
        if (!imageSource || !modalImage || !imageModal) return;
        modalImage.src = imageSource;
        modalImage.alt = $('.property-info h3', card)?.textContent.trim() || 'Property photograph';
        openModal(imageModal, $('#closeImageModal'));
    }

    propertyCards.forEach(card => {
        const previewButton = $('.property-image-preview', card);
        const title = $('.property-info h3', card)?.textContent.trim() || 'property';
        if (!previewButton) return;
        previewButton.setAttribute('aria-label', `View ${title} photo`);
        previewButton.addEventListener('click', () => showPropertyImage(card));
    });

    $('#closeImageModal')?.addEventListener('click', () => closeModal(imageModal));
    $('#closeVideoModal')?.addEventListener('click', () => closeModal(videoModal));
    $('#closeCleaningModal')?.addEventListener('click', () => closeModal(cleaningModal));

    [imageModal, videoModal, cleaningModal].forEach(modal => {
        modal?.addEventListener('click', event => {
            if (event.target === modal) closeModal(modal);
        });
    });

    document.addEventListener('keydown', event => {
        if (!activeModal) return;
        if (event.key === 'Escape') {
            closeModal(activeModal);
            return;
        }
        if (event.key !== 'Tab') return;

        const focusable = $$('button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), video[controls]', activeModal)
            .filter(element => element.getClientRects().length > 0);
        if (!focusable.length) {
            event.preventDefault();
            activeModal.focus();
            return;
        }

        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (event.shiftKey && document.activeElement === first) {
            event.preventDefault();
            last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
            event.preventDefault();
            first.focus();
        }
    });

    $$('.property-card[data-video]').forEach(card => {
        card.addEventListener('click', event => {
            if (event.target.closest('a, button')) return;
            const videoSource = card.dataset.video;
            if (!videoSource || !modalVideo) return;
            modalVideo.src = videoSource;
            openModal(videoModal, $('#closeVideoModal'));
            modalVideo.play().catch(error => console.warn('Property video could not start.', error));
        });
    });

    // Cleaning bookings
    const cleaningServiceName = $('#cleaningServiceName');
    const cleanDate = $('#cleanDate');

    if (cleanDate) {
        cleanDate.min = new Date(Date.now() - new Date().getTimezoneOffset() * 60000)
            .toISOString()
            .slice(0, 10);
    }

    window.openCleaningBooking = function (serviceName) {
        if (cleaningServiceName) cleaningServiceName.value = serviceName || 'General Cleaning';
        openModal(cleaningModal, $('#cleanName'));
    };

    function openWhatsAppMessage(message) {
        const url = `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(message)}`;
        window.open(url, '_blank', 'noopener,noreferrer');
    }

    $('#cleaningBookingForm')?.addEventListener('submit', event => {
        event.preventDefault();
        const form = event.currentTarget;
        const fieldValue = id => $(`#${id}`, form)?.value.trim() || '';
        const message = [
            'New Cleaning Booking:',
            '',
            `Service: ${fieldValue('cleaningServiceName')}`,
            `Name: ${fieldValue('cleanName')}`,
            `Phone: ${fieldValue('cleanPhone')}`,
            `Email: ${fieldValue('cleanEmail')}`,
            `Address: ${fieldValue('cleanAddress')}`,
            `Preferred date: ${fieldValue('cleanDate')}`,
            `Notes: ${fieldValue('cleanNotes') || 'None'}`
        ].join('\n');

        openWhatsAppMessage(message);
        closeModal(cleaningModal);
    });

    // Inquiry links preselect the relevant property in the contact form.
    const propertySelect = $('#property');
    $$('.property-card .property-info > a[href="#contact"]').forEach(link => {
        link.addEventListener('click', () => {
            if (!propertySelect) return;
            const title = $('.property-info h3', link.closest('.property-card'))?.textContent.trim() || '';
            const matchingOption = Array.from(propertySelect.options).find(option =>
                option.value && title.toLocaleLowerCase().startsWith(option.value.toLocaleLowerCase())
            );
            if (matchingOption) propertySelect.value = matchingOption.value;
        });
    });

    // Contact form sends a readable, correctly encoded WhatsApp message.
    $('#contactForm')?.addEventListener('submit', event => {
        event.preventDefault();
        const form = event.currentTarget;
        const value = id => $(`#${id}`, form)?.value.trim() || '';
        const message = [
            'New Inquiry from Abims Prime Property Website:',
            '',
            `Name: ${value('name')}`,
            `Email: ${value('email')}`,
            `Phone: ${value('phone')}`,
            `Property interest: ${value('property') || 'Not specified'}`,
            `Message: ${value('message')}`
        ].join('\n');

        openWhatsAppMessage(message);
        form.reset();
    });

    // Header treatment on scroll
    const header = $('header');
    if (header) {
        const updateHeader = () => header.classList.toggle('is-scrolled', window.scrollY > 24);
        window.addEventListener('scroll', updateHeader, { passive: true });
        updateHeader();
    }
})();
