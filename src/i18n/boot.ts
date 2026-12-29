import { LANG_STORAGE_KEY } from './storage';

// Runs inline before hydration so <html lang> reflects the persisted locale
// before first paint. Only the two valid locale values are accepted, and
// hi-IN requires the reviewed bundle to be available for this build. The
// body stays hidden only while the reviewed Hindi UI hydrates, with a timeout
// fallback so a failed script still reveals the static English page.
export const LOCALE_BOOT_SCRIPT = `(function(){var doc=document.documentElement;var locale='en-IN';try{var stored=window.localStorage.getItem('${LANG_STORAGE_KEY}');if(stored==='hi-IN'&&doc.getAttribute('data-hi-available')==='true'){locale='hi-IN';}else if(stored==='en-IN'){locale='en-IN';}}catch(e){}doc.lang=locale==='hi-IN'?'hi':'en';if(locale==='hi-IN'){doc.setAttribute('data-locale-booting','true');window.setTimeout(function(){if(doc.getAttribute('data-locale-booting')==='true'){doc.removeAttribute('data-locale-booting');doc.lang='en';}},1500);}})();`;
