import { execSync } from 'child_process';
import { existsSync, statSync } from 'fs';

console.log('📦 Building Neon Rider 3D for Web Game Portals (CrazyGames / Poki)...');
execSync('npm run build', { stdio: 'inherit' });

console.log('🗜️ Packaging dist directory into neon-rider-3d.zip...');
execSync('python3 -c "import shutil; shutil.make_archive(\'neon-rider-3d\', \'zip\', \'dist\')"', { stdio: 'inherit' });

if (existsSync('neon-rider-3d.zip')) {
  const sizeMb = (statSync('neon-rider-3d.zip').size / (1024 * 1024)).toFixed(2);
  console.log(`✅ Success! Created neon-rider-3d.zip (${sizeMb} MB) ready for upload to CrazyGames / Poki / GameDistribution.`);
}
