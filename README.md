# brvsk.pl

Cloudflare Workers serves the portfolio, CV and contact form. The production branch is main. Pushes to this branch trigger Cloudflare Workers Builds.

Run `node --test worker.test.mjs` and `npx wrangler@4 deploy --dry-run` to check a change locally. Wrangler runs `node build.mjs` to collect public files in .public. Only those files are served. Use `npx wrangler@4 dev` for local preview.

The production contact endpoint requires a Workers Secrets Store binding configured in wrangler.jsonc. Keep the Resend key outside Git. Tests simulate delivery without sending any email.
