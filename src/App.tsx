/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import Game3D from './components/Game3D';

export default function App() {
  return (
    <main
      id="app-root"
      className="w-full h-full min-h-[100dvh] h-[100dvh] relative overflow-hidden bg-[#050510] select-none touch-none"
    >
      <Game3D />
    </main>
  );
}

