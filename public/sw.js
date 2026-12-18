self.addEventListener("push", (event) => {
  if (!event.data) return;
  let data = { title: "Cicipin", body: "Ada pembaruan baru.", url: "/notifikasi" };
  try {
    const parsed = event.data.json();
    data = { ...data, ...parsed };
  } catch {
    data.body = event.data.text();
  }

  event.waitUntil(
    self.registration.showNotification(data.title, {
      body: data.body,
      icon: "/assets/logo_cicipin.png",
      badge: "/assets/logo_cicipin.png",
      data: { url: data.url || "/notifikasi" },
    }),
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const targetUrl = (event.notification.data && event.notification.data.url) || "/notifikasi";
  event.waitUntil(clients.openWindow(targetUrl));
});
