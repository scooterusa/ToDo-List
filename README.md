# To-Do Lists for Meta Ray-Ban Display

This is a project I made using Claude Code. This provides a ToDo List for the Meta Ray-Ban display glasses. 

This ToDo List web app contains the following features:
- Can be hosted locally with a Portainer Stack or using GitHub Pages.
- Cloudflare tunnel support
- Secure access using a special key (alphanumberic only, case sensative)
- Catagory with list creation.. Add a catagory, and then add todo items for that catagory
- Access your lists with your computer or mobile phone browser as well as your meta ray-ban display glasses

**This project is unofficial and not affiliated with Meta or Ray-Ban**


## Important Files
- `index.html` – glasses app (lists → tasks, switches, voice/handwriting entry, Help).
- `manage.html` – phone/computer page (add, tick, delete, ← → arrows, Help).
- `worker/worker.js` – Cloudflare Worker that stores your lists, keyed by your access key.


## Your access key
Pick 20–35 letters/digits (case-sensitive), e.g. `fghrd543gbnFHBF34df7Qa`. Open the app once with it on the address:

    https://{yourgithubname}.github.io/mylist/?key=YOURKEY
    https://{yourgithubname}.github.io/mylist/manage.html?key=YOURKEY

(`/key/YOURKEY` and `?=YOURKEY` also work.) It is saved on that device and removed from the address bar.
Without a key the app shows a locked screen. The key is also the name your data is stored under on the
Worker, so no one can read your list without it. Treat the address like a password.


## Host on GitHub Pages
1. Create the repo, push this folder to `main`.
2. Settings → Pages → Source: **GitHub Actions**. The workflow in `.github/workflows` builds with the right repo path.
3. Sync (optional, recommended): Cloudflare dashboard → Workers → paste `worker/worker.js`; create a KV namespace and bind it as **TODO**.
   Optional secret **ALLOWED_KEYS** (comma-separated) restricts which keys may store data.
4. Repo → Settings → Secrets and variables → Actions → Variables → add **SYNC_URL** = your Worker URL, then re-run the workflow.
   (Or leave it unset and type the URL under Sync.)

Without a Worker, each device keeps its own copy in local storage.

## Alternative: self-host with Portainer + Cloudflare Tunnel (no GitHub Pages / Worker)
`server/server.mjs` serves the app and the sync API from one container and keeps lists in the `todo-data` volume.
1. Push this folder to a Git repo Portainer can read (GitHub/Gitea; private is fine with a token).
2. Portainer → Stacks → Add stack → **Repository**, compose path `docker-compose.yml`.
3. Environment variables: `TUNNEL_TOKEN` (from Cloudflare Zero Trust → Networks → Tunnels), optional `ALLOWED_KEYS`.
4. Tunnel → Public hostname, e.g. `lists.example.com` → service `http://todo:8080`.
5. Open `https://lists.example.com/?key=YOURKEY` on each device (manage page: `/manage.html?key=YOURKEY`).

Cloudflare Access: browsers and the glasses can't send a service token when loading a page, so don't put a
service-token-only policy on the whole hostname. Either leave the hostname public (the key protects the data),
or use a normal Access policy for people and add a **Bypass**/Service Auth rule for `/api/*` only. If the API sits
behind a service-token policy, enter the client ID/secret under Sync; the app sends them as
`CF-Access-Client-Id/Secret` headers (enable "Bypass OPTIONS requests to origin" in the Access app's CORS settings).


# License for use/distribution
You are free to use my code here for your own so long as you adhere to these conditions:
- You will not paywall this code or access to the code (whether you host the code, completed project, public project or distribute the code). 
- You must also include that I created this web app and provide a link to this repository.
- You shall not attempt to pass it off as your own work. 
- You may make alterations to the code for your own use requirements, but the above requirements are still mandatory.
