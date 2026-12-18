import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { BlockList, isIPv4 } from 'node:net';
import { networkInterfaces } from 'node:os';

const redPrivada = new BlockList();
redPrivada.addSubnet('10.0.0.0', 8);
redPrivada.addSubnet('172.16.0.0', 12);
redPrivada.addSubnet('192.168.0.0', 16);

function accesoLocal(req) {
  const cliente = req.socket.remoteAddress?.replace(/^::ffff:/, '');
  const servidor = req.socket.localAddress?.replace(/^::ffff:/, '');
  const origen = req.headers.origin;
  if (!origen || origen !== 'http://' + req.headers.host) return false;
  const host = req.headers.host.split(':')[0];
  if (cliente === '::1' || cliente === '127.0.0.1') {
    return host === 'localhost' || host === '127.0.0.1';
  }
  if (!isIPv4(cliente) || !redPrivada.check(cliente) || host !== servidor) return false;
  return Object.values(networkInterfaces()).flat().some(interfaz => {
    if (interfaz.address !== servidor || !interfaz.cidr || !redPrivada.check(servidor)) return false;
    const subred = new BlockList();
    subred.addSubnet(servidor, Number(interfaz.cidr.split('/')[1]));
    return subred.check(cliente);
  });
}

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    host: true,
    proxy: {
      // Solo el servidor de desarrollo representa a clientes de su propia subred.
      '^/api/auth/acceso-rapido(?:\\?|$)': {
        target: 'http://127.0.0.1:3001',
        changeOrigin: true,
        configure(proxy) {
          proxy.on('proxyReq', (salida, req) => {
            // El backend solo acepta el origen local del proxy de desarrollo.
            if (req.method === 'POST' && accesoLocal(req)) {
              salida.setHeader('Origin', 'http://localhost:5173');
            } else {
              salida.removeHeader('Origin');
            }
          });
        },
      },
      // Toda petición que empiece con /api se redirige al backend
      '/api': {
        target: 'http://localhost:3001',
        changeOrigin: true,  // Cambia el header 'Host' al del target
        secure: false,       // Permite HTTP en desarrollo
      },
      // Proxy para archivos subidos (fotos de perfil, etc.)
      '/uploads': {
        target: 'http://localhost:3001',
        changeOrigin: true,
        secure: false,
      },
    },
  },
});
