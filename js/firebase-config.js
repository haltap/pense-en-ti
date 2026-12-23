// Pega aquí las credenciales de tu app web:
// Firebase Console → ⚙ Configuración del proyecto → Tus apps → SDK → Config.
//
// Mientras sigan los valores YOUR_…, la app guarda todo en localStorage.
// Estas claves son públicas por diseño: lo que protege tus datos son las reglas
// de Firestore (archivo firestore.rules).

export const firebaseConfig = {
  apiKey: 'AIzaSyCKi5DByTSbZu5EcKYNCIKa5qhpUysRkkI',
  authDomain: 'pentu-b6858.firebaseapp.com',
  projectId: 'pentu-b6858',
  storageBucket: 'pentu-b6858.firebasestorage.app',
  messagingSenderId: '705385910681',
  appId: '1:705385910681:web:63ffcebb580492c0d24308',
};

export const isFirebaseConfigured = (config = firebaseConfig) =>
  ['apiKey', 'projectId', 'appId'].every((k) => config[k] && !config[k].includes('YOUR_'));
