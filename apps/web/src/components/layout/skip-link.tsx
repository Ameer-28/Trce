import * as React from 'react';

/**
 * SkipLink: Tautan aksesibilitas tersembunyi yang muncul saat ditekan tab (fokus keyboard),
 * memungkinkan pengguna pembaca layar melompati navigasi langsung ke konten utama #main-content.
 */
export function SkipLink() {
  return (
    <a
      href="#main-content"
      className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:px-4 focus:py-2 focus:bg-[#061716] focus:text-white focus:rounded-xl focus:shadow-lg focus:outline-hidden focus-visible:ring-2 focus-visible:ring-[#0F766E] font-bold text-sm"
    >
      Lewati ke konten utama
    </a>
  );
}
