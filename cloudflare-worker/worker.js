const SECRET_KEY = 'PUT-YOUR-OWN-PASSWORD-HERE';

const CORS = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, HEAD, OPTIONS',
    'Access-Control-Allow-Headers': '*',
    'Access-Control-Expose-Headers': 'Content-Length, Content-Range, Accept-Ranges, Content-Type',
};

const PASSED = ['content-length', 'content-range', 'accept-ranges', 'last-modified', 'etag'];

function reply(status, message) {
    return new Response(message, { status, headers: { ...CORS, 'Content-Type': 'text/plain' } });
}

export default {
    async fetch(request) {
        if (request.method === 'OPTIONS') {
            return new Response(null, { headers: CORS });
        }
        const params = new URL(request.url).searchParams;
        if (params.get('key') !== SECRET_KEY) {
            return reply(403, 'Wrong key');
        }
        let target;
        try {
            target = new URL(params.get('url') || '');
        } catch {
            return reply(400, 'Missing or invalid url');
        }
        if (target.protocol !== 'https:' && target.protocol !== 'http:') {
            return reply(400, 'Only http and https links');
        }
        const site = target.hostname.split('.').slice(-2).join('.');
        const headers = {
            'Referer': `https://${site}/`,
            'User-Agent': 'Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Mobile Safari/537.36',
            'Accept': 'image/avif,image/webp,image/apng,image/*,video/*,*/*;q=0.8',
        };
        const range = request.headers.get('range');
        if (range) {
            headers.Range = range;
        }
        let upstream;
        try {
            upstream = await fetch(target.toString(), { method: request.method === 'HEAD' ? 'HEAD' : 'GET', headers, redirect: 'follow' });
        } catch (error) {
            return reply(502, `Could not reach the image server: ${error}`);
        }
        const type = (upstream.headers.get('content-type') || '').toLowerCase();
        if (!upstream.ok || !(type.startsWith('image/') || type.startsWith('video/'))) {
            return reply(502, `The image server answered ${upstream.status} with ${type || 'no type'}`);
        }
        const out = { ...CORS, 'Content-Type': type, 'Cache-Control': 'public, max-age=86400' };
        for (const name of PASSED) {
            const value = upstream.headers.get(name);
            if (value) {
                out[name] = value;
            }
        }
        return new Response(upstream.body, { status: upstream.status, headers: out });
    },
};
