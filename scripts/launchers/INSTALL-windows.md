# Traxer — windows

1. Install **Bun 1.3+** from https://bun.sh if it is not on your machine yet.
2. Double-click **start-windows.bat** (or run it from a terminal). It starts the host API
   on port 8787 and opens http://127.0.0.1:8787 in your browser.
3. In the app, pick a source folder from the left tree and add a destination with `+`.

No installer writes to your system: everything stays inside this folder.
Your music is never uploaded anywhere — the server only reads the folders you select.

## iPad / mobile

There is no native iOS installer. On the iPad open **Safari** on the same network,
go to `http://<host-lan-ip>:8787`, tap **Share → Add to Home Screen**. Traxer then
launches as a standalone app (PWA manifest + icons are bundled). The host must stay
running on your computer.

The OS provides the drive/share mount; Traxer never asks you to type a path.
