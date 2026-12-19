import {build} from 'esbuild';
await build({
 entryPoints:['scripts/club-stage-renderer.mjs'],bundle:true,format:'esm',platform:'browser',
 target:['safari16','chrome105'],minify:true,legalComments:'inline',
 outfile:'public/club-media/club-stage-renderer.bundle.mjs'
});
