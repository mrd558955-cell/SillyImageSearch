'use strict';

const DIRECT_PARALLEL = 4;
const DIRECT_WAIT_MS = 3 * 60 * 1000;
const directFailed = new Set();
const waiting = [];
let running = 0;
let sitesCache = null;

function allowedSites() {
    if (!sitesCache) {
        sitesCache = browser.storage.local.get({ sites: [] }).then(stored => (Array.isArray(stored.sites) ? stored.sites : []), () => []);
    }
    return sitesCache;
}

browser.storage.onChanged.addListener(() => {
    sitesCache = null;
});

async function allowed(url) {
    let host;
    try {
        const parsed = new URL(url);
        if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
            return false;
        }
        host = parsed.hostname.toLowerCase().replace(/^www\./, '');
    } catch {
        return false;
    }
    if (host === 'pximg.net' || host.endsWith('.pximg.net')) {
        host = 'pixiv.net';
    }
    return (await allowedSites()).some(site => host === site || host.endsWith(`.${site}`));
}

function slot(job) {
    return new Promise(resolve => {
        const start = () => {
            running++;
            Promise.resolve().then(job).then(resolve, () => resolve(null)).finally(() => {
                running--;
                const next = waiting.shift();
                if (next) {
                    next();
                }
            });
        };
        if (running < DIRECT_PARALLEL) {
            start();
        } else {
            waiting.push(start);
        }
    });
}

async function directFetch(url) {
    const origin = new URL(url).origin;
    if (directFailed.has(origin)) {
        return null;
    }
    const stop = new AbortController();
    const timer = setTimeout(() => stop.abort(), DIRECT_WAIT_MS);
    try {
        const response = await fetch(url, { credentials: 'include', redirect: 'follow', headers: { Accept: 'image/*,video/*,*/*' }, signal: stop.signal });
        const type = response.headers.get('content-type') || '';
        if (response.ok && !/text\/html/i.test(type)) {
            return { ok: true, status: response.status, type, bytes: await response.arrayBuffer() };
        }
        if (response.status === 403 || response.status === 429 || response.status === 503 || /text\/html/i.test(type)) {
            directFailed.add(origin);
        }
        return null;
    } catch {
        return null;
    } finally {
        clearTimeout(timer);
    }
}

function answer(id, reply) {
    const message = { source: 'stis-fetcher', id, ...reply };
    try {
        window.postMessage(message, location.origin, reply.bytes instanceof ArrayBuffer ? [reply.bytes] : []);
    } catch {
        window.postMessage(message, location.origin);
    }
}

window.addEventListener('message', async event => {
    if (event.source !== window || event.origin !== location.origin) {
        return;
    }
    const message = event.data;
    if (!message || message.source !== 'stis-page' || typeof message.id !== 'string') {
        return;
    }
    if (message.type === 'fetch' && message.binary && await allowed(String(message.url || ''))) {
        const reply = await slot(() => directFetch(String(message.url)));
        if (reply) {
            answer(message.id, reply);
            return;
        }
    }
    browser.runtime.sendMessage({ ...message, page: location.origin }).then(reply => {
        answer(message.id, reply || {});
    }, error => {
        answer(message.id, { ok: false, error: String(error?.message || error) });
    });
});

window.postMessage({ source: 'stis-fetcher', id: 'ready', version: browser.runtime.getManifest().version }, location.origin);
