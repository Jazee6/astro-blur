import type {APIRoute} from 'astro';
import {buildRobotsTxt} from '../utils/seo';

export const GET: APIRoute = (context) => {
    const robotsTxt = buildRobotsTxt(context.site ?? import.meta.env.SITE);
    return new Response(robotsTxt, {
        headers: {
            'Content-Type': 'text/plain; charset=utf-8',
        },
    });
};
