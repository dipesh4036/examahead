self.addEventListener("install", (event) => {
  event.waitUntil(self.skipWaiting());
});

self.addEventListener("activate", (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener("push", (event) => {
  if (!event.data) return;

  let payload = {
    title: "ExamAhead Update",
    body: "A new Gujarat exam update is available.",
    url: "/updates",
    tag: "examahead-update",
  };

  try {
    const parsed = event.data.json();
    payload = {
      title: typeof parsed.title === "string" ? parsed.title : payload.title,
      body: typeof parsed.body === "string" ? parsed.body : payload.body,
      url:
        typeof parsed.url === "string" && parsed.url.startsWith("/")
          ? parsed.url
          : "/updates",
      tag: typeof parsed.tag === "string" ? parsed.tag : payload.tag,
    };
  } catch {
    // Fallback to text payload
    const text = event.data.text();
    if (text) payload.body = text.slice(0, 180);
  }

  event.waitUntil(
    self.registration.showNotification(payload.title, {
      body: payload.body,
      icon: "/icons/icon-192.png",
      badge: "/icons/icon-192.png",
      tag: payload.tag,
      data: { url: payload.url },
    })
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const targetUrl =
    event.notification.data && typeof event.notification.data.url === "string"
      ? event.notification.data.url
      : "/updates";
  const safePath = targetUrl.startsWith("/") ? targetUrl : "/updates";

  event.waitUntil(
    self.clients
      .matchAll({ type: "window", includeUncontrolled: true })
      .then((clients) => {
        for (const client of clients) {
          if ("focus" in client && client.url.includes(self.location.origin)) {
            client.navigate(safePath);
            return client.focus();
          }
        }
        return self.clients.openWindow(safePath);
      })
  );
});
