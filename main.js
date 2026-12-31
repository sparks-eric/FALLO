const { app, BrowserWindow, Menu } = require('electron');
const path = require('path');

async function createWindow() {
    const win = new BrowserWindow({
        width: 1280,
        height: 860,
        minWidth: 900,
        minHeight: 600,
        useContentSize: true,
        backgroundColor: '#1a1520',
        title: `F.A.L.L.O. v${app.getVersion()}`,
        webPreferences: {
            contextIsolation: true,
            nodeIntegration: false
        }
    });

    Menu.setApplicationMenu(null);

    // Purga cualquier Service Worker/caché que pudiera haber quedado activo de
    // una versión anterior de la app. Si un Service Worker antiguo intercepta la
    // navegación, la ventana se queda en blanco sin ninguna pista (la app nunca
    // llega a ejecutar su propio código de limpieza, porque ese código vive en
    // la página que el propio Service Worker está bloqueando). Purgarlo aquí, en
    // el proceso principal, rompe ese bloqueo mutuo.
    await win.webContents.session.clearStorageData({
        storages: ['serviceworkers', 'cachestorage']
    });

    win.loadFile(path.join(__dirname, 'FALLO.html'));
}

app.whenReady().then(() => {
    createWindow();

    app.on('activate', () => {
        if (BrowserWindow.getAllWindows().length === 0) createWindow();
    });
});

app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') app.quit();
});
