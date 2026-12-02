async function loadLatestWishes() {
    const container = document.getElementById('wishesContainer');
    if (!container) return;

    try {
        console.log('Đang gọi API lấy danh sách RSVP...');
        const response = await fetch('https://uat1.akadigital.net/api/rsvp-list');
        const result = await response.json();
        
        // In dữ liệu ra Console để kiểm tra cấu trúc chính xác
        console.log('Dữ liệu thô nhận từ API:', result);

        // Xử lý linh hoạt mọi cấu trúc trả về từ API (dù là mảng trực tiếp hay nằm trong object)
        let guestList = [];
        if (Array.isArray(result)) {
            guestList = result;
        } else if (result.data && Array.isArray(result.data)) {
            guestList = result.data;
        } else if (result.list && Array.isArray(result.list)) {
            guestList = result.list;
        }

        if (guestList.length > 0) {
            // Sắp xếp theo thời gian mới nhất (hỗ trợ cả trường created_at hoặc thời gian khác)
            const sortedGuests = guestList.sort((a, b) => {
                const timeA = new Date(a.created_at || a.createdAt || a.id || 0);
                const timeB = new Date(b.created_at || b.createdAt || b.id || 0);
                return timeB - timeA;
            });
            
            const latestThree = sortedGuests.slice(0, 3);
            container.innerHTML = ''; 

            latestThree.forEach(guest => {
                // Hỗ trợ linh hoạt tên trường dữ liệu từ database (guest_name hoặc name, note hoặc message)
                const noteText = guest.note || guest.message || guest. lời_chúc || 'Đã gửi lời chúc phúc đến dâu rể!';
                const timeRaw = guest.created_at || guest.createdAt || new Date();
                const timeAgo = formatTimeAgo(timeRaw);
                const guestName = (guest.guest_name || guest.name || guest.fullname || 'Khách mời').trim();

                const isPinned = guestName.toLowerCase() === 'gemma pham';

                const pinBadge = isPinned ? `
                    <span class="inline-flex items-center gap-1 text-[9px] md:text-[10px] font-bold uppercase tracking-wider bg-[#F8E1E7] text-[#8B4A62] px-2 py-0.5 rounded-full border border-[#d4b8cc] shrink-0">
                        <i class="fas fa-thumbtack text-[8px] md:text-[9px]"></i> Pinned
                    </span>
                ` : '';

                const cardStyle = isPinned 
                    ? 'bg-[#FFF9FA] border-2 border-[#8B4A62]/50 shadow-md' 
                    : 'bg-white/90 border border-[#d4b8cc]/60 shadow-sm';

                const wishCard = `
                    <div class="p-3.5 md:p-4 rounded-2xl ${cardStyle} transition hover:shadow-md">
                        <!-- Header: Tên + Pinned + Thời gian -->
                        <div class="flex flex-wrap items-center justify-between gap-1.5 mb-2">
                            <div class="flex items-center gap-2 min-w-0 flex-1">
                                <span class="font-bold text-[#8B4A62] text-sm truncate">${escapeHtml(guestName)}</span>
                                ${pinBadge}
                            </div>
                            <span class="text-[11px] md:text-xs text-gray-400 shrink-0">${timeAgo}</span>
                        </div>
                        <!-- Nội dung lời chúc: Tự động xuống dòng mượt mà, không tràn khung -->
                        <p class="text-gray-700 text-xs md:text-sm italic leading-relaxed break-words overflow-hidden">
                            "${escapeHtml(noteText)}"
                        </p>
                    </div>
                `;
                container.innerHTML += wishCard;
            });
        } else {
            container.innerHTML = `<div class="p-4 text-center text-gray-500 text-sm">Chưa có lời chúc nào được gửi. Hãy là người đầu tiên gửi lời chúc nhé!</div>`;
        }
    } catch (error) {
        console.error('Lỗi khi fetch API lời chúc:', error);
        // Fallback hiển thị mẫu nếu fetch lỗi hoặc mạng treo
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
    return String(text).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#039;");
}

document.addEventListener('DOMContentLoaded', loadLatestWishes);

let allWishesData = [];
let liveWishIndex = 0;
let liveWishInterval = null;
let isLiveWishesCollapsed = false;

// Khởi tạo luồng chat lời chúc từ mảng dữ liệu [{ name, message }, ...]
function initLiveWishesStream(wishesList) {
    allWishesData = Array.isArray(wishesList) ? wishesList : [];
    const countEl = document.getElementById('liveWishesCount');
    if (countEl) countEl.textContent = allWishesData.length;

    const feed = document.getElementById('liveWishesFeed');
    if (!feed || allWishesData.length === 0) return;

    feed.innerHTML = '';
    liveWishIndex = 0;

    // Hiển thị sẵn 3 lời chúc đầu tiên để khung không bị trống lúc mới mở
    const initialBatch = Math.min(3, allWishesData.length);
    for (let i = 0; i < initialBatch; i++) {
        appendLiveWishBubble(allWishesData[liveWishIndex]);
        liveWishIndex = (liveWishIndex + 1) % allWishesData.length;
    }

    // Tự động đẩy lời chúc tiếp theo mỗi 3.2 giây
    if (liveWishInterval) clearInterval(liveWishInterval);
    liveWishInterval = setInterval(() => {
        if (isLiveWishesCollapsed || allWishesData.length === 0) return;
        appendLiveWishBubble(allWishesData[liveWishIndex]);
        liveWishIndex = (liveWishIndex + 1) % allWishesData.length;
    }, 3200);
}

// Tạo và chèn 1 bong bóng lời chúc vào luồng chat
function appendLiveWishBubble(wish) {
    const feed = document.getElementById('liveWishesFeed');
    if (!feed || !wish) return;

    const initialChar = (wish.name || 'K').trim().charAt(0).toUpperCase();

    const item = document.createElement('div');
    item.className = 'live-wish-item bg-white/85 backdrop-blur-md border border-[#E5BAC5]/80 rounded-2xl px-3 py-2 shadow-sm text-left';
    item.innerHTML = `
        <div class="flex items-start gap-2">
            <div class="w-6 h-6 rounded-full bg-[#8B4A62] text-white text-[11px] font-bold flex items-center justify-center shrink-0 mt-0.5">
                ${escapeHtml(initialChar)}
            </div>
            <div class="min-w-0 flex-1">
                <span class="text-xs font-bold text-[#8B4A62] mr-1.5">${escapeHtml(wish.name || 'Khách mời')}</span>
                <span class="text-xs text-[#33222B] leading-snug break-words">${escapeHtml(wish.message || wish.note || '')}</span>
            </div>
        </div>
    `;

    feed.appendChild(item);

    // Giữ tối đa 15 tin nhắn trong DOM để trang luôn nhẹ và mượt
    while (feed.children.length > 15) {
        feed.removeChild(feed.firstChild);
    }

    // Tự động cuộn xuống tin nhắn mới nhất
    feed.scrollTop = feed.scrollHeight;
}

// Khi khách vừa gửi thêm lời chúc mới ở form RSVP, đẩy ngay lên đầu luồng chat
function pushNewWishToLiveStream(name, message) {
    const newWish = { name, message };
    allWishesData.unshift(newWish);
    const countEl = document.getElementById('liveWishesCount');
    if (countEl) countEl.textContent = allWishesData.length;
    appendLiveWishBubble(newWish);
}

// Thu gọn / Mở rộng khung chat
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

function escapeHtml(str) {
    return String(str)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
}