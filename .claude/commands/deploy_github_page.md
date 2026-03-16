# Deploy to GitHub Pages

Deploy the current Vite/React project to GitHub Pages and return the live URL.

## Steps

### 1. Pre-flight checks

Check if `gh` CLI is available:
```bash
which gh || echo "gh CLI not found"
```

If `gh` is missing, install it or use a GitHub Personal Access Token via `GITHUB_TOKEN` env var.

### 2. Authenticate with GitHub

```bash
gh auth status
```

If not authenticated, run: `gh auth login`

### 3. Determine the repo name

Use the project directory name as the repo name (kebab-case, lowercase):
```bash
basename $(pwd) | tr '[:upper:]' ' ' | tr ' ' '-' | tr -d '\n'
```

Get the GitHub username:
```bash
gh api user --jq '.login'
```

### 4. Install `gh-pages` dev dependency

```bash
npm install --save-dev gh-pages
```

### 5. Set the Vite `base` path for GitHub Pages

Edit `vite.config.ts` to add `base: '/<repo-name>/'` inside `defineConfig`. This is required so assets resolve correctly on GitHub Pages (which serves under a subpath).

### 6. Add deploy scripts to `package.json`

Add the following to the `scripts` section:
```json
"predeploy": "npm run build",
"deploy": "gh-pages -d build"
```

### 7. Create the GitHub repository (if it doesn't exist)

```bash
gh repo create <repo-name> --public --source=. --remote=origin --push
```

If the repo already exists, just ensure the remote is set:
```bash
git remote set-url origin https://github.com/<username>/<repo-name>.git
```

### 8. Push the source code to `main`

```bash
git add -A
git commit -m "chore: prepare for GitHub Pages deployment" --allow-empty
git push -u origin main
```

### 9. Build and deploy to `gh-pages` branch

```bash
npm run deploy
```

### 10. Enable GitHub Pages (if first deploy)

```bash
gh api repos/<username>/<repo-name>/pages \
  --method POST \
  -f source[branch]=gh-pages \
  -f source[path]=/
```

### 11. Return the live URL

The URL will be:
```
https://<username>.github.io/<repo-name>/
```

Print it clearly to the user.

## Notes

- The `base` config in `vite.config.ts` **must** match `/<repo-name>/` exactly
- If GitHub Pages takes a minute to go live, wait ~60 seconds and retry
- If build fails, stop and report — do not deploy broken code
- After deploy, confirm the URL is accessible with a quick HTTP check
