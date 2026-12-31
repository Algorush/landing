import {defineConfig} from 'vite';
import react from '@vitejs/plugin-react';
import {viteSingleFile} from 'vite-plugin-singlefile';

// "npm run build": cacheable chunks and separate textures, for a web server.
// "npm run build:single": one self-contained HTML file.
export default defineConfig(({mode})=>{
  const single=mode==='single';
  return {
    base:'./',
    assetsInclude:['**/*.glbz'],
    plugins:[react(),single&&viteSingleFile()].filter(Boolean),
    build:{
      target:['es2020','safari15','chrome90','firefox90','edge90'],
      chunkSizeWarningLimit:1000,
      assetsInlineLimit:single?1e8:4096,
      rollupOptions:single?{}:{output:{manualChunks:{react:['react','react-dom'],three:['three'],r3f:['@react-three/fiber','@react-three/drei','@react-three/postprocessing','postprocessing','n8ao']}}}
    }
  };
});
