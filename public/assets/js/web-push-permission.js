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

/*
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

    const payload = {
      Status: status,
      Permission: current,
      Source: source,
      Browser: navigator.userAgent,
      Page: location.pathname,
    };

    window.clevertap.event.push(EVENT_NAME, payload);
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
*/

(function () {
  if (window.__ctPushTracking) return;
  window.__ctPushTracking = true;

  const EVENT_NAME = 'Web Push Permission';
  const STORAGE_KEY = 'ct_last_push_status';
  const TOKEN_RETRIES = 15;        // chờ subscription tối đa khoảng 15 giây
  const POLL_INTERVAL = 2000;

  let inFlight = false;

  function getPushStatus() {
    if (!('Notification' in window) || !('serviceWorker' in navigator)) {
      return 'unsupported';
    }
    return Notification.permission;
  }

  async function getPushToken() {
    try {
      for (let i = 0; i < TOKEN_RETRIES; i++) {
        const reg = await navigator.serviceWorker.getRegistration();
        const sub = reg && reg.pushManager && await reg.pushManager.getSubscription();
        if (sub) return sub.endpoint;
        await new Promise(resolve => setTimeout(resolve, 1000));
      }
    } catch (e) { }
    return null;
  }

  function readLastStatus() {
    try {
      return { ok: true, value: localStorage.getItem(STORAGE_KEY) };
    } catch (e) {
      return { ok: false, value: null };
    }
  }

  async function trackPushStatus(source) {
    const current = getPushStatus();
    if (current !== 'granted' && current !== 'denied') return;

    const before = readLastStatus();
    if (!before.ok || before.value === current) return;

    const token = current === 'granted' ? await getPushToken() : null;

    if (getPushStatus() !== current) return;
    const last = readLastStatus();
    if (!last.ok || last.value === current) return;
    if (!window.clevertap || !window.clevertap.event) return;

    try {
      localStorage.setItem(STORAGE_KEY, current);
    } catch (e) {
      return;
    }

    const status = (current === 'denied' && last.value === 'granted')
      ? 're-unsubscribed'
      : current;

    window.clevertap.event.push(EVENT_NAME, {
      Status: status,       // granted | denied | re-unsubscribed
      Permission: current,  // granted | denied
      Source: source,       // init | prompt | settings_change | return_to_page
      PushToken: token ? token.slice(-32) : 'none',
      Browser: navigator.userAgent,
      Page: location.pathname,
    });
  }

  // Tránh nhiều trigger chạy chồng nhau và bắn trùng event
  async function safeTrack(source) {
    if (inFlight) return;
    inFlight = true;
    try {
      await trackPushStatus(source);
    } catch (e) {
    } finally {
      inFlight = false;
    }
  }

  // Bắt kết quả ngay khi user bấm Cho phép / Chặn
  function hookRequestPermission() {
    if (!('Notification' in window) || !Notification.requestPermission) return;
    const original = Notification.requestPermission.bind(Notification);

    Notification.requestPermission = function (callback) {
      // Gọi ngay, không await trước đó, để giữ thao tác của người dùng (iOS yêu cầu)
      const result = original(callback);
      if (result && result.then) {
        result.then(() => safeTrack('prompt'), () => { });
      }
      return result;
    };
  }

  async function watchPermissionChange() {
    if (!navigator.permissions || !('Notification' in window)) return;
    try {
      let lastSeen = Notification.permission;
      const p = await navigator.permissions.query({ name: 'notifications' });
      p.onchange = () => {
        const source = lastSeen === 'default' ? 'prompt' : 'settings_change';
        lastSeen = Notification.permission;
        safeTrack(source);
      };
    } catch (e) { }
  }

  // Dự phòng cho iOS/WebKit không bắn onchange
  function pollPermission() {
    let lastSeen = getPushStatus();
    if (lastSeen === 'unsupported') return;

    setInterval(() => {
      if (document.visibilityState !== 'visible') return;
      const now = getPushStatus();
      const source = lastSeen === 'default' ? 'prompt' : 'settings_change';
      lastSeen = now;
      safeTrack(source);   // tự thoát nếu trạng thái này đã gửi rồi
    }, POLL_INTERVAL);
  }

  function init() {
    safeTrack('init');
    watchPermissionChange();
    pollPermission();

    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') safeTrack('return_to_page');
    });
    window.addEventListener('focus', () => safeTrack('return_to_page'));
  }

  // Gọi ngay, trước khi có nơi nào xin quyền
  hookRequestPermission();

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
