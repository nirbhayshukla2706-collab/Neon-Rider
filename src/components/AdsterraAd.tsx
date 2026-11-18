import React, { useEffect, useRef } from 'react';

export const ADSTERRA_DIRECT_LINK = 'https://araplhn.org/4/6b6d21be25abe1fb97e3df6343d6675f';

declare global {
  interface Window {
    atOptions?: {
      key: string;
      format: string;
      height: number;
      width: number;
      params: Record<string, unknown>;
    };
  }
}

// Sequential queue so global window.atOptions never collides when multiple banners mount together
let bannerQueue: Promise<void> = Promise.resolve();

function enqueueBannerLoad(
  container: HTMLDivElement,
  options: { key: string; format: string; height: number; width: number; params: Record<string, unknown> },
  scriptUrl: string,
  isCancelled: () => boolean
) {
  bannerQueue = bannerQueue.then(
    () =>
      new Promise<void>((resolve) => {
        if (isCancelled() || !container.isConnected) {
          resolve();
          return;
        }

        container.innerHTML = '';
        window.atOptions = { ...options };

        const script = document.createElement('script');
        script.type = 'text/javascript';
        script.src = scriptUrl;
        script.async = true;

        const finish = () => resolve();
        script.onload = finish;
        script.onerror = finish;

        // Safety timeout so queue never stalls if network/adblocker blocks script
        setTimeout(finish, 3000);
        container.appendChild(script);
      })
  );
}

/**
 * Adsterra 468x60 Leaderboard Banner
 */
export function AdsterraBanner468x60({ className = '' }: { className?: string }) {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    let cancelled = false;

    enqueueBannerLoad(
      el,
      {
        key: '6d0f06ee00cbe57a415cdeed6f646229',
        format: 'iframe',
        height: 60,
        width: 468,
        params: {},
      },
      'https://bauval.org/22/6d0f06ee00cbe57a415cdeed6f646229',
      () => cancelled
    );

    return () => {
      cancelled = true;
      el.innerHTML = '';
    };
  }, []);

  return (
    <div className={`w-full flex justify-center overflow-hidden ${className}`}>
      <div
        ref={containerRef}
        className="min-h-[60px] w-[468px] max-w-full flex items-center justify-center rounded-xl bg-black/40 border border-cyan-500/20 overflow-hidden"
      />
    </div>
  );
}

/**
 * Adsterra 160x300 Vertical Banner (Best for desktop sidebars)
 */
export function AdsterraBanner160x300({ className = '' }: { className?: string }) {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    let cancelled = false;

    enqueueBannerLoad(
      el,
      {
        key: '1c196a3a9bf21d5e03afd7848bad001d',
        format: 'iframe',
        height: 300,
        width: 160,
        params: {},
      },
      'https://bauval.org/22/1c196a3a9bf21d5e03afd7848bad001d',
      () => cancelled
    );

    return () => {
      cancelled = true;
      el.innerHTML = '';
    };
  }, []);

  return (
    <div className={`flex justify-center ${className}`}>
      <div
        ref={containerRef}
        className="w-[160px] min-h-[300px] flex items-center justify-center rounded-xl bg-black/50 border border-cyan-500/25 backdrop-blur-sm overflow-hidden shadow-[0_0_20px_rgba(0,240,255,0.15)]"
      />
    </div>
  );
}

/**
 * Adsterra Native Banner
 */
export function AdsterraNativeBanner({ className = '' }: { className?: string }) {
  const wrapperRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const wrapper = wrapperRef.current;
    if (!wrapper) return;

    const script = document.createElement('script');
    script.async = true;
    script.setAttribute('data-cfasync', 'false');
    script.src = 'https://bauval.org/21/047d826d44ed5869cb611265a1890a77';
    wrapper.appendChild(script);

    return () => {
      if (script.parentNode === wrapper) {
        wrapper.removeChild(script);
      }
      const container = document.getElementById('container-047d826d44ed5869cb611265a1890a77');
      if (container) container.innerHTML = '';
    };
  }, []);

  return (
    <div ref={wrapperRef} className={`w-full flex flex-col items-center justify-center overflow-hidden ${className}`}>
      <div
        id="container-047d826d44ed5869cb611265a1890a77"
        className="w-full max-w-2xl flex items-center justify-center rounded-xl overflow-hidden"
      />
    </div>
  );
}
