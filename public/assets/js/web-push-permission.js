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