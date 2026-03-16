# Deploy to Vercel

Deploy the current project to Vercel and return the live URL.

## Steps

1. Build the project first to catch any errors:
   ```bash
   npm run build
   ```

2. Deploy to Vercel using the CLI (production deployment):
   ```bash
   vercel --prod --yes
   ```

3. Parse the output to extract the deployment URL and present it clearly to the user.

## Notes
- Use `--yes` to skip interactive prompts and use defaults
- Use `--prod` to deploy to the production URL (not a preview URL)
- If the build fails, report the error and stop — do not attempt to deploy
- After deployment, confirm the live URL for the user
