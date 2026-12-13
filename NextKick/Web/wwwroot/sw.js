// Retire earlier installations when browsers check the old worker URL for updates.
self.addEventListener('install', event => event.waitUntil(self.skipWaiting()));
self.addEventListener('activate', event => event.waitUntil(Promise.all([
  caches.delete('nextkick-offline-v1'),
  self.registration.unregister()
])));
