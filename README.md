# Cybersecurity project

This project is a small website with sign-in (React, Express, SQLite) with an admin page. It has seven flaws from the OWASP Top 10 2021 list: Broken Access Control, Cryptographic Failures, Injection, Identification and Authentication Failures, and Security Logging and Monitoring Failures, Security Misconfiguration, and Vulnerable and Outdated Components. 

## Install guide

Requires **Node.js 20 or newer** 

- **Windows / macOS:** download the installer from https://nodejs.org 
- macOS also: `brew install node`.
- **Linux:** `sudo apt install nodejs npm`, or the installer from https://nodejs.org 

run in desired location

`npm install`

Start the app in two terminals, both in the project folder:

`npm run server`   
- terminal 1: backend, http://localhost:3001

`npm run dev`
- terminal 2: frontend, open the address it prints (should be http://localhost:5173)

The backend creates `users.db` and the admin account on first start.

Admin login: `admin` / `adminpass1`. 

Other users can be created with "Create account".

To reset the database, stop the backend (Ctrl+C), run `rm users.db` and start it again.
- Linux / macOS: `rm users.db`
- Windows: `del users.db`

This is required after applying the Flaw 2 fix.

## Applying the fixes

Each flaw is marked `FLAW n` in `server.js`, with its fix commented out below it. To apply a fix, uncomment it, comment out the line it replaces, stop the backend (Ctrl+C) and run `npm run server` again.
Flaw 7's fix is in package.json instead: change "express": "4.17.1" to "express": "^5.3.0", then run npm install again.

Checking flaws 6 and 7

Flaw 6: curl -X POST http://localhost:3001/api/login -H 'Content-Type: application/json' -d '{bad json'

Flaw 7: npm audit (run before and after changing the express version)