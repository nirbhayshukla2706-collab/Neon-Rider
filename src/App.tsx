/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect } from 'react';
import Game3D from './components/Game3D';
import { portalAds } from './utils/portalAds';

export default function App() {
  useEffect(() => {
    portalAds.gameReady();
  }, []);

  return (
    <main
      id="app-root"
      onContextMenu={(e) => e.preventDefault()}
      className="w-full h-full min-h-[100dvh] h-[100dvh] relative overflow-hidden bg-[#050510] select-none touch-none"
    >
      <Game3D />
    </main>
  );
}

