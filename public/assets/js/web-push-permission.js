/*
const EVENT_NAME = 'Web Push Permission';

// 1. Lấy trạng thái hiện tại
function getPushStatus() {
  if (!('Notification' in window) || !('serviceWorker' in navigator)) {
    return 'unsupported';
  }
  return Notification.permission; // 'granted' | 'denied' | 'default'
}

function trackPushStatus(status, source) {
  const key = 'ct_last_push_status';
  try {
    if (localStorage.getItem(key) === status) return;
    localStorage.setItem(key, status);
  } catch (e) {}

  clevertap.event.push(EVENT_NAME, {
    Status: status, // granted | denied | default | unsupported
    Source: source, // init | prompt | settings_change
    Browser: navigator.userAgent,
    Page: location.pathname,
  });
}

// 4. Theo dõi khi người dùng đổi quyền trong cài đặt trình duyệt
async function watchPermissionChange() {
  if (!navigator.permissions) return;
  try {
    const p = await navigator.permissions.query({ name: 'notifications' });
    p.onchange = () => {
      const s = getPushStatus();
      trackPushStatus(s, 'settings_change');
    };
  } catch (e) {}
}

document.addEventListener('DOMContentLoaded', () => {
  trackPushStatus(getPushStatus(), 'init'); // ghi nhận trạng thái ban đầu
  watchPermissionChange();
});
*/

(function () {
  // Chặn trường hợp script bị nhúng 2 lần (vd: vừa gắn trong code, vừa qua GTM)
  if (window.__ctPushTracking) return;
  window.__ctPushTracking = true;

  const EVENT_NAME = 'Web Push Permission';
  const STORAGE_KEY = 'ct_last_push_status'; // giữ key cũ để không gửi lại cho user đã ghi nhận

  function getPushStatus() {
    if (!('Notification' in window) || !('serviceWorker' in navigator)) {
      return 'unsupported';
    }
    return Notification.permission; // 'granted' | 'denied' | 'default'
  }

  function trackPushStatus(source) {
    const current = getPushStatus();

    // Chỉ quan tâm granted / denied. Bỏ qua default, unsupported và KHÔNG ghi đè giá trị đã lưu
    if (current !== 'granted' && current !== 'denied') return;

    // SDK chưa sẵn sàng thì không lưu, để lần sau còn gửi được
    if (!window.clevertap || !window.clevertap.event) return;

    let previous;
    try {
      previous = localStorage.getItem(STORAGE_KEY);
      if (previous === current) return; // không đổi thì không gửi
      localStorage.setItem(STORAGE_KEY, current);
    } catch (e) {
      return; // không lưu được thì không gửi, tránh bắn event mỗi lần tải trang
    }

    let status = current; // lần đầu: 'granted' hoặc 'denied'
    if (previous === 'denied' && current === 'granted') status = 're-subscribed';
    if (previous === 'granted' && current === 'denied') status = 're-unsubscribed';

    window.clevertap.event.push(EVENT_NAME, {
      Status: status,       // granted | denied | re-subscribed | re-unsubscribed
      Permission: current,  // granted | denied
      Source: source,       // init | prompt | settings_change
      Browser: navigator.userAgent,
      Page: location.pathname,
    });

    window.dispatchEvent(new CustomEvent('ct:push-permission', { detail: { event: EVENT_NAME, ...payload } }));
  }

  async function watchPermissionChange() {
    if (!navigator.permissions || !('Notification' in window)) return;
    try {
      let lastSeen = Notification.permission;
      const p = await navigator.permissions.query({ name: 'notifications' });
      p.onchange = () => {
        const source = lastSeen === 'default' ? 'prompt' : 'settings_change';
        lastSeen = Notification.permission;
        trackPushStatus(source);
      };
    } catch (e) { }
  }

  function init() {
    trackPushStatus('init');
    watchPermissionChange();
  }

  // Chạy được cả khi script được nạp sau DOMContentLoaded
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
