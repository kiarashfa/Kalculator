import site from './site.config.ts';
import { defineE2E } from './standards/config.ts';

// Chrome always. Safari's engine at iPhone size when E2E_BROWSERS=mobile-webkit, which CI sets
// (locally run `npx playwright install webkit` once first).
const config = defineE2E(site, { engines: ['mobile-webkit'] });

export default {
  ...config,
  projects: config.projects?.map((project) =>
    project.name === 'mobile-webkit'
      ? {
          ...project,
          // In WebKit the site's service worker stands between the page and the stubs of the cloud
          // services, so the fake cloud would never answer.
          use: { ...project.use, serviceWorkers: 'block' as const },
        }
      : project,
  ),
};
