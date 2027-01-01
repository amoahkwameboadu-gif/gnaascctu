import { useEffect, useState } from 'react';
import { LOGO_SRC } from '../data/site';
import { fetchSiteBranding } from '../lib/supabaseContent';

/** Resolves the chapter's current logo, falling back to the original site asset. */
export function useSiteLogo() {
  const [logo, setLogo] = useState(LOGO_SRC);
  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        const branding = await fetchSiteBranding();
        if (active && branding.logoUrl) setLogo(branding.logoUrl);
      } catch (error) {
        console.warn('Site branding could not be loaded:', error);
      }
    };
    load();
    const interval = window.setInterval(load, 60_000);
    return () => { active = false; window.clearInterval(interval); };
  }, []);
  return logo;
}
