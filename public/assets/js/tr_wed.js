        // COUNTDOWN TIMER LOGIC
        const weddingDate = new Date("Jan 16, 2027 09:00:00").getTime();

        function updateCountdown() {
            const countdownEl = document.getElementById("countdown");
            if (!countdownEl) return;

            const now = new Date().getTime();
            const distance = weddingDate - now;

            if (distance < 0) {
                countdownEl.innerHTML = "<div class='text-gold text-2xl font-serif col-span-4'>Hôm nay là Ngày Trọng Đại!</div>";
                return;
            }

            const days = Math.floor(distance / (1000 * 60 * 60 * 24));
            const hours = Math.floor((distance % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
            const minutes = Math.floor((distance % (1000 * 60 * 60)) / (1000 * 60));
            const seconds = Math.floor((distance % (1000 * 60)) / 1000);

            const daysEl = document.getElementById("days");
            const hoursEl = document.getElementById("hours");
            const minutesEl = document.getElementById("minutes");
            const secondsEl = document.getElementById("seconds");

            if (daysEl) daysEl.innerText = days < 10 ? '0' + days : days;
            if (hoursEl) hoursEl.innerText = hours < 10 ? '0' + hours : hours;
            if (minutesEl) minutesEl.innerText = minutes < 10 ? '0' + minutes : minutes;
            if (secondsEl) secondsEl.innerText = seconds < 10 ? '0' + seconds : seconds;
        }

        // Đợi DOM load xong rồi mới chạy đếm ngược
        document.addEventListener("DOMContentLoaded", function() {
            updateCountdown();
            setInterval(updateCountdown, 1000);
        });

        setInterval(updateCountdown, 1000);
        updateCountdown();

        // LIGHTBOX LOGIC
        function openLightbox(imgSrc) {
            document.getElementById('lightboxImg').src = imgSrc;
            document.getElementById('lightbox').classList.remove('hidden');
        }

        function closeLightbox() {
            document.getElementById('lightbox').classList.add('hidden');
        }

        // AUDIO TOGGLE LOGIC
        let isPlaying = false;
        const audio = document.getElementById('weddingAudio');
        const icon = document.getElementById('musicIcon');

        function toggleAudio() {
            if (isPlaying) {
                audio.pause();
                icon.className = 'fas fa-music';
            } else {
                audio.play().catch(e => console.log("Audio play blocked by browser."));
                icon.className = 'fas fa-pause';
            }
            isPlaying = !isPlaying;
}
        
// Ẩn/hiện toàn bộ cụm trường thông tin đi lại khi chọn "Không thể tham dự"
function toggleAttendanceFields() {
    const attendance = document.getElementById('attendance').value;
    const attendingFields = document.getElementById('attendingFields');
    const phoneInput = document.getElementById('guestPhone');

    if (attendance === 'no') {
        attendingFields.classList.add('hidden');
        phoneInput.removeAttribute('required'); // Không bắt buộc sđt nếu không đi
    } else {
        attendingFields.classList.remove('hidden');
        toggleTransportOptions(); // Check lại điều kiện xe khách
    }
}

// Ẩn/hiện ô SĐT và Điểm đón dựa vào phương tiện
function toggleTransportOptions() {
    const transport = document.getElementById('transport').value;
    const busGroup = document.getElementById('busTransportGroup');
    const phoneInput = document.getElementById('guestPhone');
    const attendance = document.getElementById('attendance').value;

    if (attendance === 'yes' && transport === 'xe_khach') {
        busGroup.classList.remove('hidden');
        phoneInput.setAttribute('required', 'true');
    } else {
        busGroup.classList.add('hidden');
        phoneInput.removeAttribute('required');
    }
}

// Khởi chạy trạng thái ban đầu khi load trang
document.addEventListener('DOMContentLoaded', function() {
    toggleAttendanceFields();
});

// Bật/tắt menu sổ xuống
function toggleCustomSelect(wrapperId) {
    const targetWrapper = document.getElementById(wrapperId);
    const isOpen = targetWrapper.classList.contains('open');
    
    // Đóng tất cả các dropdown khác đang mở
    document.querySelectorAll('.custom-select-wrapper').forEach(w => w.classList.remove('open'));
    
    if (!isOpen) {
        targetWrapper.classList.add('open');
    }
}

// Xử lý khi người dùng chọn 1 option
function selectOption(fieldKey, value, textLabel, element) {
    // 1. Cập nhật value cho hidden input
    document.getElementById(fieldKey === 'pickup' ? 'pickupLocation' : fieldKey).value = value;
    
    // 2. Cập nhật label hiển thị
    document.getElementById(`label-${fieldKey}`).innerText = textLabel;
    
    // 3. Đổi trạng thái active/selected cho option
    const optionsContainer = element.parentElement;
    optionsContainer.querySelectorAll('.custom-option').forEach(opt => opt.classList.remove('selected'));
    element.classList.add('selected');
    
    // 4. Đóng menu
    element.closest('.custom-select-wrapper').classList.remove('open');
    
    // 5. Trigger lại logic ẩn/hiện form của bạn
    if (fieldKey === 'attendance') {
        toggleAttendanceFields();
    } else if (fieldKey === 'transport') {
        toggleTransportOptions();
    }
}

const NON_SCROLL_SELECTORS = [
    'button',
    'input',
    'select',
    'textarea',
    'a',
    'form',
    'nav',
    'footer',
    '.glass-card',
    '.custom-select-wrapper',
    '.fan-gallery-container',
    '.fan-image',
    '#gift-box',
    '.gift-card',
    '[onclick*="openGiftModal"]',
    '#gallery',
    '#lightbox',
    '#giftQrModal',
    '#liveWishesWrapper'
].join(',');

document.body.addEventListener('click', (e) => {
    // Đang khóa phong bì mở thiệp thì không xử lý
    if (document.body.classList.contains('envelope-locked')) return;

    // Bấm vào các block xem nội dung hoặc thành phần tương tác thì bỏ qua auto-scroll
    if (e.target.closest(NON_SCROLL_SELECTORS)) return;

    if (isAutoScrolling) {
        stopAutoScroll();
    } else {
        startAutoScrollToFooter();
    }
});

function toggleFan(cardElement, event) {
    // Nếu bấm trúng tấm ảnh thì không đóng/mở quạt nữa
    if (event.target.classList.contains('fan-image')) return;

    const isOpen = cardElement.classList.contains('fan-active');

    // Đóng tất cả các card đang xòe khác
    document.querySelectorAll('.glass-card').forEach(card => card.classList.remove('fan-active'));

    // Mở card hiện tại nếu chưa mở
    if (!isOpen) {
        cardElement.classList.add('fan-active');
    }
}

// Bấm vào từng tấm ảnh trong quạt xòe để phóng to (Lightbox)
function zoomImage(imgElement, event) {
    event.stopPropagation(); // Ngăn sự kiện click lan ra ngoài card
    
    const imgSrc = imgElement.getAttribute('src');
    const lightbox = document.getElementById('lightbox');
    const lightboxImg = document.getElementById('lightboxImg');

    if (lightbox && lightboxImg) {
        lightboxImg.src = imgSrc;
        lightbox.classList.remove('hidden');
    }
}

// Đóng khung phóng to ảnh
function closeLightbox() {
    const lightbox = document.getElementById('lightbox');
    if (lightbox) {
        lightbox.classList.add('hidden');
    }
}

const GIFT_ACCOUNTS = {
    groom: {
        title: 'Mừng Chú Rể Xuân Trúc',
        bank: 'Shinhan Bank - NGUYEN THIEN LE XUAN TRUC',
        account: '0326733572',
        qr: './assets/images/QRTruc.jpg'
    },
    bride: {
        title: 'Mừng Cô Dâu Bảo Trân',
        bank: 'Vietcombank - PHAM THI BAO TRAN',
        account: '0631000499594',
        qr: './assets/images/QRTran.jpg'
    }
};

let currentCopiedAccount = '';

function openGiftModal(type) {
    const data = GIFT_ACCOUNTS[type];
    const modal = document.getElementById('giftQrModal');
    if (!data || !modal) return;

    document.getElementById('qrRecipientTitle').textContent = data.title;
    document.getElementById('qrBankInfo').textContent = data.bank;
    document.getElementById('qrAccountNumber').textContent = data.account;
    document.getElementById('qrCodeImg').src = data.qr;
    currentCopiedAccount = data.account;

    modal.classList.remove('hidden');
}

function closeGiftModal() {
    const modal = document.getElementById('giftQrModal');
    if (modal) modal.classList.add('hidden');
}

function copyAccountNumber() {
    if (!currentCopiedAccount || !navigator.clipboard) return;
    navigator.clipboard.writeText(currentCopiedAccount);
}

function syncScrollButtonIcon(scrolling) {
    const scrollIcon = document.getElementById('scrollIcon');
    if (!scrollIcon) return;
    scrollIcon.className = scrolling ? 'fas fa-pause' : 'fas fa-chevron-down';
}

function startAutoScrollToFooter() {
    isAutoScrolling = true;
    syncScrollButtonIcon(true);
    if (scrollAnimationId) cancelAnimationFrame(scrollAnimationId);

    let currentScroll = window.pageYOffset || document.documentElement.scrollTop;

    function step() {
        if (!isAutoScrolling) return;

        currentScroll += 2;
        window.scrollTo(0, currentScroll);

        const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
        if (currentScroll >= maxScroll || (window.innerHeight + window.scrollY) >= document.body.scrollHeight - 5) {
            stopAutoScroll();
            return;
        }

        scrollAnimationId = requestAnimationFrame(step);
    }

    scrollAnimationId = requestAnimationFrame(step);
}

function stopAutoScroll() {
    isAutoScrolling = false;
    syncScrollButtonIcon(false);
    if (scrollAnimationId) {
        cancelAnimationFrame(scrollAnimationId);
        scrollAnimationId = null;
    }
}

function toggleAutoScroll() {
    if (isAutoScrolling) {
        stopAutoScroll();
    } else {
        startAutoScrollToFooter();
    }
}

function scrollToTop() {
    // Dừng auto-scroll nếu đang bật để tránh bị kéo ngược xuống ngay sau đó
    if (typeof stopAutoScroll === 'function') {
        stopAutoScroll();
    } else if (typeof isAutoScrolling !== 'undefined') {
        isAutoScrolling = false;
    }

    window.scrollTo({
        top: 0,
        behavior: 'smooth'
    });
}