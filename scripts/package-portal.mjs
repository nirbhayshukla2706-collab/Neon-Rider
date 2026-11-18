import { execSync } from 'child_process';
import { existsSync, rmSync, statSync } from 'fs';

console.log('📦 Building Neon Rider 3D for Web Game Portals (CrazyGames / Poki)...');
execSync('npm run build', { stdio: 'inherit' });

// Remove AI Studio attachment artifacts from dist so portal build stays clean & minimal
const aistudioAssets = 'dist/assets/aistudio';
if (existsSync(aistudioAssets)) {
  rmSync(aistudioAssets, { recursive: true, force: true });
  console.log('🧹 Cleaned temporary attachment assets from dist/');
}

console.log('🗜️ Packaging dist directory into neon-rider-3d.zip...');
execSync('python3 -c "import shutil; shutil.make_archive(\'neon-rider-3d\', \'zip\', \'dist\')"', { stdio: 'inherit' });

if (existsSync('neon-rider-3d.zip')) {
  const sizeMb = (statSync('neon-rider-3d.zip').size / (1024 * 1024)).toFixed(2);
  console.log(`✅ Success! Created neon-rider-3d.zip (${sizeMb} MB) ready for upload to CrazyGames / Poki / GameDistribution.`);
}
