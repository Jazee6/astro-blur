import type {APIRoute} from "astro";
import {buildWebManifest} from "../utils/seo";

export const GET: APIRoute = () => {
    return new Response(JSON.stringify(buildWebManifest(), null, 2) + "\n", {
        headers: {
            "Content-Type": "application/manifest+json; charset=utf-8",
        },
    });
};
