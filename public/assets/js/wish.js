let allWishesData = [];
let liveWishIndex = 0;
let liveWishInterval = null;
let isLiveWishesCollapsed = false;
let isWishFeedPaused = false;

async function loadLatestWishes() {
    const container = document.getElementById('wishesContainer');
    const liveFeed = document.getElementById('liveWishesFeed');
    if (!container && !liveFeed) return;

    try {
        const response = await fetch('https://uat1.akadigital.net/api/rsvp-list');
        const result = await response.json();

        let guestList = [];
        if (Array.isArray(result)) {
            guestList = result;
        } else if (result && Array.isArray(result.data)) {
            guestList = result.data;
        } else if (result && Array.isArray(result.list)) {
            guestList = result.list;
        }

        if (guestList.length > 0) {
            const sortedGuests = [...guestList].sort((a, b) => {
                const timeA = new Date(a.created_at || a.createdAt || a.id || 0);
                const timeB = new Date(b.created_at || b.createdAt || b.id || 0);
                return timeB - timeA;
            });

            const normalizedWishes = sortedGuests.map(guest => ({
                name: (guest.guest_name || guest.name || guest.fullname || 'Khách mời').trim(),
                message: (guest.note || guest.message || 'Đã gửi lời chúc phúc đến dâu rể!').trim(),
                timeAgo: formatTimeAgo(guest.created_at || guest.createdAt || new Date())
            }));

            initLiveWishesStream(normalizedWishes);

            if (container) {
                const latestThree = normalizedWishes.slice(0, 3);
                container.innerHTML = '';

                latestThree.forEach(wish => {
                    const isPinned = wish.name.toLowerCase() === 'gemma pham';
                    const pinBadge = isPinned ? `
                        <span class="inline-flex items-center gap-1 text-[9px] md:text-[10px] font-bold uppercase tracking-wider bg-[#F8E1E7] text-[#8B4A62] px-2 py-0.5 rounded-full border border-[#d4b8cc] shrink-0">
                            <i class="fas fa-thumbtack text-[8px] md:text-[9px]"></i> Pinned
                        </span>
                    ` : '';

                    const cardStyle = isPinned
                        ? 'bg-[#FFF9FA] border-2 border-[#8B4A62]/50 shadow-md'
                        : 'bg-white/90 border border-[#d4b8cc]/60 shadow-sm';

                    container.innerHTML += `
                        <div class="p-3.5 md:p-4 rounded-2xl ${cardStyle} transition hover:shadow-md">
                            <div class="flex flex-wrap items-center justify-between gap-1.5 mb-2">
                                <div class="flex items-center gap-2 min-w-0 flex-1">
                                    <span class="font-bold text-[#8B4A62] text-sm truncate">${escapeHtml(wish.name)}</span>
                                    ${pinBadge}
                                </div>
                                <span class="text-[11px] md:text-xs text-gray-400 shrink-0">${wish.timeAgo}</span>
                            </div>
                            <p class="text-gray-700 text-xs md:text-sm italic leading-relaxed break-words overflow-hidden">
                                "${escapeHtml(wish.message)}"
                            </p>
                        </div>
                    `;
                });
            }
        } else {
            const emptyText = 'Chưa có lời chúc nào được gửi. Hãy là người đầu tiên gửi lời chúc nhé!';
            if (container) {
                container.innerHTML = `<div class="p-4 text-center text-gray-500 text-sm">${emptyText}</div>`;
            }
            initLiveWishesStream([{ name: 'Dâu & Rể', message: emptyText }]);
        }
    } catch (error) {
        console.error('Lỗi khi fetch API lời chúc:', error);
        const fallbackWishes = [
            { name: 'Gemma Pham', message: 'Chúc hai em trăm năm hạnh phúc, sớm sinh quý tử nhé!' }
        ];
        initLiveWishesStream(fallbackWishes);

        if (container) {
            container.innerHTML = `
                <div class="p-4 rounded-2xl bg-[#FFF9FA] border-2 border-[#8B4A62]/50 shadow-md transition">
                    <div class="flex justify-between items-center mb-1">
                        <div class="flex items-center gap-2">
                            <span class="font-bold text-[#8B4A62] text-sm">Gemma Pham</span>
                            <span class="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider bg-[#F8E1E7] text-[#8B4A62] px-2.5 py-0.5 rounded-full border border-[#d4b8cc]">
                                <i class="fas fa-thumbtack"></i> Pinned
                            </span>
                        </div>
                        <span class="text-xs text-gray-400">Vừa xong</span>
                    </div>
                    <p class="text-gray-700 text-sm italic">"Chúc hai em trăm năm hạnh phúc, sớm sinh quý tử nhé!"</p>
                </div>
            `;
        }
    }
}

function formatTimeAgo(dateString) {
    if (!dateString) return 'Vừa xong';
    const now = new Date();
    const past = new Date(dateString);
    const diffInSeconds = Math.floor((now - past) / 1000);

    if (isNaN(diffInSeconds) || diffInSeconds < 60) return 'Vừa xong';
    const diffInMinutes = Math.floor(diffInSeconds / 60);
    if (diffInMinutes < 60) return `${diffInMinutes} phút trước`;
    const diffInHours = Math.floor(diffInMinutes / 60);
    if (diffInHours < 24) return `${diffInHours} giờ trước`;
    const diffInDays = Math.floor(diffInHours / 24);
    return `${diffInDays} ngày trước`;
}

function escapeHtml(text) {
    if (!text) return '';
    return String(text)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#039;');
}

function bindLiveWishPauseEvents() {
    const feedEl = document.getElementById('liveWishesFeed');
    if (!feedEl || feedEl.dataset.pauseBound === 'true') return;

    feedEl.dataset.pauseBound = 'true';
    feedEl.addEventListener('mouseenter', () => {
        isWishFeedPaused = true;
    });
    feedEl.addEventListener('mouseleave', () => {
        isWishFeedPaused = false;
    });
    feedEl.addEventListener('touchstart', () => {
        isWishFeedPaused = true;
    }, { passive: true });
    feedEl.addEventListener('touchend', () => {
        setTimeout(() => {
            isWishFeedPaused = false;
        }, 2500);
    }, { passive: true });
}

function initLiveWishesStream(wishesList) {
    bindLiveWishPauseEvents();

    allWishesData = Array.isArray(wishesList) ? wishesList : [];
    const countEl = document.getElementById('liveWishesCount');
    if (countEl) countEl.textContent = allWishesData.length;

    const feed = document.getElementById('liveWishesFeed');
    if (!feed || allWishesData.length === 0) return;

    feed.innerHTML = '';
    liveWishIndex = 0;

    const initialBatch = Math.min(5, allWishesData.length);
    for (let i = 0; i < initialBatch; i++) {
        appendLiveWishBubble(allWishesData[liveWishIndex]);
        liveWishIndex = (liveWishIndex + 1) % allWishesData.length;
    }

    if (liveWishInterval) clearInterval(liveWishInterval);
    liveWishInterval = setInterval(() => {
        if (isLiveWishesCollapsed || isWishFeedPaused || allWishesData.length === 0) return;
        appendLiveWishBubble(allWishesData[liveWishIndex]);
        liveWishIndex = (liveWishIndex + 1) % allWishesData.length;
    }, 3200);
}

function appendLiveWishBubble(wish) {
    const feed = document.getElementById('liveWishesFeed');
    if (!feed || !wish) return;

    const wishName = (wish.name || 'Khách mời').trim();
    const initialChar = wishName.charAt(0).toUpperCase() || 'K';
    const isPinned = wishName.toLowerCase() === 'gemma pham';

    const item = document.createElement('div');
    item.className = isPinned
        ? 'live-wish-item bg-[#FFF9FA]/95 backdrop-blur-md border-2 border-[#8B4A62]/60 rounded-2xl px-3.5 py-2.5 shadow-sm text-left'
        : 'live-wish-item bg-white/90 backdrop-blur-md border border-[#E5BAC5]/80 rounded-2xl px-3.5 py-2.5 shadow-sm text-left';

    const pinBadge = isPinned
        ? `<span class="inline-flex items-center gap-1 text-[9px] font-bold uppercase tracking-wider bg-[#F8E1E7] text-[#8B4A62] px-1.5 py-0.5 rounded-full border border-[#d4b8cc] shrink-0"><i class="fas fa-thumbtack text-[8px]"></i> Pinned</span>`
        : '';

    item.innerHTML = `
        <div class="flex items-start gap-2.5">
            <!-- Avatar chữ cái đầu -->
            <div class="w-7 h-7 rounded-full bg-[#8B4A62] text-white text-xs font-bold flex items-center justify-center shrink-0 mt-0.5 shadow-xs">
                ${escapeHtml(initialChar)}
            </div>

            <!-- Cột nội dung: Dòng 1 là Tên khách, Dòng 2 là Lời chúc -->
            <div class="min-w-0 flex-1">
                <!-- Dòng 1: Tên khách + Pinned -->
                <div class="flex items-center gap-1.5 mb-1">
                    <span class="text-xs font-bold text-[#8B4A62] truncate">${escapeHtml(wishName)}</span>
                    ${pinBadge}
                </div>

                <!-- Dòng 2: Nội dung lời chúc xuống dòng rõ ràng -->
                <p class="text-xs text-[#33222B] leading-relaxed break-words whitespace-pre-line">
                    ${escapeHtml(wish.message || wish.note || '')}
                </p>
            </div>
        </div>
    `;

    feed.appendChild(item);

    while (feed.children.length > 20) {
        feed.removeChild(feed.firstChild);
    }

    feed.scrollTop = feed.scrollHeight;
}

function pushNewWishToLiveStream(name, message) {
    const newWish = {
        name: (name || 'Khách mời').trim(),
        message: (message || '').trim()
    };
    allWishesData.unshift(newWish);

    const countEl = document.getElementById('liveWishesCount');
    if (countEl) countEl.textContent = allWishesData.length;

    appendLiveWishBubble(newWish);
}

function toggleLiveWishes() {
    const body = document.getElementById('liveWishesBody');
    const icon = document.getElementById('liveWishesToggleIcon');
    if (!body || !icon) return;

    isLiveWishesCollapsed = !isLiveWishesCollapsed;
    if (isLiveWishesCollapsed) {
        body.classList.add('hidden');
        icon.className = 'fas fa-chevron-up';
    } else {
        body.classList.remove('hidden');
        icon.className = 'fas fa-chevron-down';
        const feed = document.getElementById('liveWishesFeed');
        if (feed) feed.scrollTop = feed.scrollHeight;
    }
}

document.addEventListener('DOMContentLoaded', loadLatestWishes);