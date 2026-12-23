// Adaptador de Cloud Firestore (SDK modular por CDN, sin compilación).
// Sin clave:  colección `notes`
// Con ?key=x: colección `boards/x/notes`  (la que protegen las reglas)

const CDN = 'https://www.gstatic.com/firebasejs/10.14.1';

export async function loadFirebase(config) {
  const [app, fs] = await Promise.all([
    import(`${CDN}/firebase-app.js`),
    import(`${CDN}/firebase-firestore.js`),
  ]);
  return { ...fs, db: fs.getFirestore(app.initializeApp(config)) };
}

export function createFirestoreAdapter(sdk, key, cleanNote) {
  const { db, collection, doc, setDoc, updateDoc, deleteDoc, onSnapshot, query, orderBy, limit, serverTimestamp, increment, arrayUnion } = sdk;
  const notes = key ? collection(db, 'boards', key, 'notes') : collection(db, 'notes');

  const fromDoc = (snapshot) => {
    // 'estimate': la hora del servidor aún no llegó para las notas recién creadas aquí
    const data = snapshot.data({ serverTimestamps: 'estimate' });
    return cleanNote({ ...data, id: snapshot.id, createdAt: data.createdAt?.toMillis?.() });
  };

  return {
    mode: 'firestore',
    subscribe(onNotes, onError) {
      return onSnapshot(
        query(notes, orderBy('createdAt', 'desc'), limit(1000)),
        { includeMetadataChanges: true },
        (result) => onNotes(result.docs.map(fromDoc).filter(Boolean), { fromCache: result.metadata.fromCache }),
        onError,
      );
    },
    // Las escrituras se ven al instante en este teléfono; `done` se resuelve
    // cuando el servidor confirma (sin conexión, queda pendiente).
    newId: () => doc(notes).id,
    add(note) {
      const { id, createdAt, ...data } = note; // el id es el nombre del documento
      return setDoc(doc(notes, id), { ...data, createdAt: serverTimestamp() });
    },
    react(id, kind) {
      return updateDoc(doc(notes, id), { [`reactions.${kind}`]: increment(1) });
    },
    // arrayUnion añade al final sin pisar lo que escriba el otro teléfono
    reply(id, reply) {
      return updateDoc(doc(notes, id), { replies: arrayUnion(reply) });
    },
    remove(id) {
      return deleteDoc(doc(notes, id));
    },
  };
}
