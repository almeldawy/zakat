// Service Worker minimaliste pour permettre l'installation PWA
self.addEventListener('install', (event) => {
    console.log('Service Worker installé');
});

self.addEventListener('fetch', (event) => {
    // Nécessaire pour valider le critère d'installation
});
