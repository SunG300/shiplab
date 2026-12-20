# ShipLab

A store wants to lower its free shipping minimum from $75 to $50. This training app shows how pull request checks and a GitHub Pages release work together.

## Run the completed project

Use Node.js 24. Run the following from this directory after adding the shipping module, test file and workflow from the build guide.

```sh
npm ci
npm run verify
```

Open `dist/index.html` and select **View store** to check the shipping policy in this build. The **Pipeline** tab always begins with a simulated failure so you can replay the lesson. For real logs, open **Actions** in the GitHub repository.

## Where to look

- `src/shipping.mjs` calculates a fee in integer cents.
- `test/shipping.test.mjs` checks the threshold, its neighbors and invalid input.
- `.github/workflows/pipeline.yml` defines which jobs run and when a release can publish.
- `scripts/build.mjs` packages the site and embeds the workflow and commit ID.
- `scripts/smoke.mjs` checks the packaged page and embedded script syntax.
- `npm run demo:bug` and `npm run demo:fix` apply the two edits in the exercise. Run each once on the feature branch, in that order.
