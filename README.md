# Python Practice Lab

A static, interactive Python roadmap with 20 missions, 200 exercises, worked
solutions, a browser-based Python runner, and per-topic progress.

## Run locally

No npm install, build step, database, or API key is required.

1. Open a terminal in the extracted folder.
2. Run `python -m http.server 8000 --bind 127.0.0.1`.
   On Windows, use `py -m http.server 8000 --bind 127.0.0.1` if needed.
3. Open http://127.0.0.1:8000 in your browser.

The Python runner downloads Pyodide from jsDelivr when first used, so you need
internet access to run Python. Progress and drafts live in browser storage,
not in these source files. A new site or browser will have its own progress.

## Files

- `index.html`: page structure and dialogs.
- `lab.css`: roadmap, themes, topic statuses, and responsive styling.
- `lab.js`: roadmap interactions, saved progress, and exercise workspace.
- `content.js`: curriculum, exercises, and synthetic sample CSV data.
- `solutions.js`: worked answers.
- `runner.js`: browser Python runner and output handling.

## Put it on GitHub

1. Create an empty **private** repository, such as `python-practice-lab`.
2. In the extracted folder, run these commands. Replace OWNER with your
   GitHub username or organization and replace the repository name if needed.

```sh
git init -b main
git add .
git commit -m "Add Python Practice Lab"
git remote add origin https://github.com/OWNER/python-practice-lab.git
git push -u origin main
```

Do not run those commands against an existing repository with files or commits
without first cloning it and reviewing what would change. A push stores the
source on GitHub; it does not change or replace the existing private live site.
