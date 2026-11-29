/**
 * Google Reviews Integration for Giulia Celli
 * Author: Antigravity AI
 * Date: 2026-11-29
 */

const GOOGLE_CONFIG = {
    apiKey: 'AIzaSyCu4fy7DW8mnfseR6x1R5BX3CIo9j6ZXho',
    placeId: 'ChIJ99Gn-2yLxZQR3OiF7PViSSU', // Place ID for Nutricionista Giulia Celli
    maxReviews: 5,
    timeoutMs: 2500 // Fallback safety timer
};

let hasRenderedReviews = false;
let fallbackTimer = null;

// Fallback universal: exibe os depoimentos fixos + card Ver Mais
function fallbackTestimonials() {
    if (hasRenderedReviews) return;
    hasRenderedReviews = true;

    if (fallbackTimer) clearTimeout(fallbackTimer);

    const testimonialsGrid = document.getElementById('testimonialsGrid');
    if (!testimonialsGrid) return;

    // Garante que o card "Ver Mais" seja adicionado ao final
    if (!testimonialsGrid.querySelector('.google-see-more')) {
        const seeMoreCard = createSeeMoreCard();
        testimonialsGrid.appendChild(seeMoreCard);
    }

    if (typeof window.initTestimonialsCarousel === 'function') {
        window.initTestimonialsCarousel();
    }
    testimonialsGrid.classList.add('ready');
}

// Google Maps Auth Failure Handler (disparado pelo Google quando dá erro de chave/referer)
window.gm_authFailure = function () {
    console.warn('Google Maps Auth Error (Referer/Chave). Ativando fallback.');
    fallbackTestimonials();
};

function initGoogleReviews() {
    const testimonialsGrid = document.getElementById('testimonialsGrid');
    if (!testimonialsGrid) return;

    // Timeout de segurança: se a API do Google demorar ou falhar, ativa fallback
    fallbackTimer = setTimeout(() => {
        console.warn('Google Reviews timeout excedido. Exibindo depoimentos fixos.');
        fallbackTestimonials();
    }, GOOGLE_CONFIG.timeoutMs);

    try {
        const script = document.createElement('script');
        script.src = `https://maps.googleapis.com/maps/api/js?key=${GOOGLE_CONFIG.apiKey}&libraries=places&callback=loadReviews`;
        script.async = true;
        script.defer = true;
        script.onerror = () => {
            console.warn('Falha ao carregar script do Google Maps. Ativando fallback.');
            fallbackTestimonials();
        };
        document.head.appendChild(script);
    } catch (e) {
        console.error('Erro ao injetar script do Google:', e);
        fallbackTestimonials();
    }
}

window.loadReviews = function () {
    const testimonialsGrid = document.getElementById('testimonialsGrid');
    if (!testimonialsGrid || hasRenderedReviews) return;

    try {
        if (!window.google || !google.maps || !google.maps.places) {
            fallbackTestimonials();
            return;
        }

        const service = new google.maps.places.PlacesService(document.createElement('div'));

        service.getDetails({
            placeId: GOOGLE_CONFIG.placeId,
            fields: ['reviews', 'user_ratings_total', 'rating']
        }, (place, status) => {
            if (hasRenderedReviews) return;

            let googleCards = [];
            const fixedCards = Array.from(testimonialsGrid.querySelectorAll('.testimonial-card:not(.google-review):not(.google-see-more)'));

            try {
                if (status === google.maps.places.PlacesServiceStatus.OK && place && place.reviews) {
                    const filteredReviews = place.reviews.filter(r => r.rating === 5 && r.text && r.text.trim().length > 0);
                    googleCards = filteredReviews.slice(0, GOOGLE_CONFIG.maxReviews).map(review => createReviewCard(review));
                }
            } catch (error) {
                console.error('Erro ao processar avaliações:', error);
            } finally {
                hasRenderedReviews = true;
                if (fallbackTimer) clearTimeout(fallbackTimer);

                const mainCards = [...fixedCards, ...googleCards];

                // Embaralha fixos e google
                if (mainCards.length > 0) {
                    for (let i = mainCards.length - 1; i > 0; i--) {
                        const j = Math.floor(Math.random() * (i + 1));
                        [mainCards[i], mainCards[j]] = [mainCards[j], mainCards[i]];
                    }
                }

                const seeMoreCard = createSeeMoreCard();

                testimonialsGrid.innerHTML = '';
                mainCards.forEach(card => testimonialsGrid.appendChild(card));
                testimonialsGrid.appendChild(seeMoreCard);

                if (typeof window.initTestimonialsCarousel === 'function') {
                    window.initTestimonialsCarousel();
                }
                testimonialsGrid.classList.add('ready');
            }
        });
    } catch (err) {
        console.error('Erro na chamada PlacesService:', err);
        fallbackTestimonials();
    }
};

function createReviewCard(review) {
    const card = document.createElement('div');
    card.className = 'testimonial-card google-review';

    const badge = document.createElement('div');
    badge.className = 'google-badge';
    badge.innerHTML = '<i class="fa fa-google"></i> Google Review';
    card.appendChild(badge);

    const imgContainer = document.createElement('div');
    imgContainer.className = 'testimonial-img';
    const img = document.createElement('img');
    img.src = review.profile_photo_url || 'https://lh3.googleusercontent.com/a/default-user=s80-p';
    img.alt = review.author_name;
    img.loading = 'lazy';
    imgContainer.appendChild(img);
    card.appendChild(imgContainer);

    const content = document.createElement('div');
    content.className = 'testimonial-content';

    const name = document.createElement('h4');
    name.textContent = review.author_name;
    content.appendChild(name);

    const stars = document.createElement('div');
    stars.className = 'testimonial-stars';
    for (let i = 0; i < 5; i++) {
        const star = document.createElement('i');
        star.className = i < review.rating ? 'fa fa-star' : 'fa fa-star-o';
        stars.appendChild(star);
    }
    content.appendChild(stars);

    const text = document.createElement('p');
    const maxLength = 180;
    let reviewText = review.text;
    if (reviewText.length > maxLength) {
        reviewText = reviewText.substring(0, maxLength) + '...';
    }
    text.textContent = `"${reviewText}"`;
    content.appendChild(text);

    const date = document.createElement('span');
    date.className = 'testimonial-date';
    date.textContent = timeSince(review.time * 1000);
    content.appendChild(date);

    card.appendChild(content);

    card.style.cursor = 'pointer';
    card.title = 'Ver avaliação original no Google';
    const googleMapUrl = 'https://www.google.com/maps/place/Nutricionista+Giulia+Celli/@-23.5089947,-47.4603543,17z/data=!4m8!3m7!1s0x94c58b6cfba7d1f7:0x254962f5ec85e8dc!8m2!3d-23.5089947!4d-47.4603543!9m1!1b1!16s%2Fg%2F11vwdr40y0';
    card.onclick = () => window.open(googleMapUrl, '_blank');

    return card;
}

function createSeeMoreCard() {
    const card = document.createElement('div');
    card.className = 'testimonial-card google-see-more';

    card.innerHTML = `
        <i class="fa fa-google"></i>
        <h4>Gostou?</h4>
        <p>Veja todos os depoimentos de quem já transformou a saúde comigo.</p>
        <span class="btn-small">Ver mais avaliações</span>
    `;

    card.style.cursor = 'pointer';
    const googleMapUrl = 'https://www.google.com/maps/place/Nutricionista+Giulia+Celli/@-23.5089947,-47.4603543,17z/data=!4m8!3m7!1s0x94c58b6cfba7d1f7:0x254962f5ec85e8dc!8m2!3d-23.5089947!4d-47.4603543!9m1!1b1!16s%2Fg%2F11vwdr40y0';
    card.onclick = () => window.open(googleMapUrl, '_blank');

    return card;
}

function timeSince(date) {
    const seconds = Math.floor((new Date() - date) / 1000);
    let interval = seconds / 31536000;
    if (interval > 1) return Math.floor(interval) + (Math.floor(interval) === 1 ? " ano atrás" : " anos atrás");
    interval = seconds / 2592000;
    if (interval > 1) return Math.floor(interval) + (Math.floor(interval) === 1 ? " mês atrás" : " meses atrás");
    interval = seconds / 86400;
    if (interval > 1) return Math.floor(interval) + (Math.floor(interval) === 1 ? " dia atrás" : " dias atrás");
    return "recentemente";
}

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initGoogleReviews);
} else {
    initGoogleReviews();
}
