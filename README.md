# Book Club Wheel

Spin a theme, then spin that theme's books to pick the month's read. The suggestion list is shared through a free Firebase database, so everyone with the link sees the same list.

## One-time setup (about 10 minutes)

1. **Create a Firebase project.** Go to https://console.firebase.google.com, click *Add project*, give it a name (e.g. `book-club`), and skip Google Analytics.
2. **Add a database.** In the left menu choose *Build → Firestore Database → Create database*. Pick a location near you and start in **production mode**.
3. **Set the rules.** In Firestore, open the *Rules* tab, replace everything with the contents of `firestore.rules` from this repo, and click *Publish*.
4. **Register a web app.** Go to *Project settings* (gear icon) → *Your apps* → the `</>` web icon. Name it anything; skip Firebase Hosting. Firebase shows a `firebaseConfig` object.
5. **Paste the config.** Open `firebase-config.js` in this repo on GitHub, click the pencil icon, and replace only the values inside the `{ ... }` with yours. Keep the `export const firebaseConfig =` line, and don't paste Firebase's `import` or `initializeApp` lines. Commit.
6. **Turn on GitHub Pages.** In the repo go to *Settings → Pages*, set *Source* to *Deploy from a branch*, choose `main` and `/ (root)`, and save. The site appears at `https://<your-username>.github.io/<repo-name>/` within a minute or two.

## Good to know

- Anyone with the link can add, remove and lock in books. Keep the link among friends.
- The Firebase free (Spark) plan is far more than a book club needs.
- A theme joins the wheel once it has 3 books. Every theme on the list also has a "Spin this theme" button if you'd rather choose the theme yourselves.
