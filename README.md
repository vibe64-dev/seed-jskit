# JSKIT starters

Vibe64's JSKIT starters, one folder each. A new project made from one gets that folder's files at its root (Genesis's
official catalogue, `genesis-stack`'s `genesis.templates.json`, names each as a folder of `main`):

- `public`: JSKIT · Basic app. No accounts or database.
- `database`: JSKIT · App with no users, but a database.
- `accounts`: JSKIT · App with users.
- `accounts-hub`: JSKIT · Accounts hub.

Each folder is a complete app with its own `package.json`, lock, tests and `AGENTS.md`; work in one as in any JSKIT
app, from its folder.

After each JSKIT release, the Vibe64 Online session that moves Online's and public Vibe64's JSKIT pins moves these
too: this repository is one of Online's connected repositories, so the session runs `npm run jskit:update` in each
folder of its copy and saves them all with Online and public. Online's check of this connection fails when a starter's
JSKIT differs from Online's.

`.github/workflows/verify.yml` checks every folder as the starter checks itself.
