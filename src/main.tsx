import {createRoot} from 'react-dom/client';
import {registerSW} from 'virtual:pwa-register';
import App from './App.tsx';
import './index.css';

if (typeof window !== 'undefined') {
  const canonicalUrl = `${window.location.origin}${window.location.pathname}`;
  const setMeta = (attr: 'name' | 'property', key: string, content: string) => {
    let tag = document.head.querySelector(`meta[${attr}="${key}"]`) as HTMLMetaElement | null;
    if (!tag) {
      tag = document.createElement('meta');
      tag.setAttribute(attr, key);
      document.head.appendChild(tag);
    }
    tag.content = content;
  };

  let canonical = document.head.querySelector('link[rel="canonical"]') as HTMLLinkElement | null;
  if (!canonical) {
    canonical = document.createElement('link');
    canonical.rel = 'canonical';
    document.head.appendChild(canonical);
  }
  canonical.href = canonicalUrl;
  setMeta('property', 'og:url', canonicalUrl);
  setMeta('property', 'og:image', `${window.location.origin}/pwa-512x512.png`);
  setMeta('name', 'twitter:image', `${window.location.origin}/pwa-512x512.png`);

  if ('serviceWorker' in navigator) {
    registerSW({immediate: true});
  }
}

createRoot(document.getElementById('root')!).render(<App />);
