#!/bin/bash
# Usage: ./prisma/ship.sh "commit message"
[ -z "$1" ] && { echo 'Usage: ./prisma/ship.sh "commit message"'; exit 1; }
git add -A -- ':!public/org-logos' ':!public/state-logos' ':!prisma/org-logos.csv'
bad=$(git diff --cached --name-only | grep -iE '(^|/)\.env|\.pem$|\.key$|\.p12$|backup|credential|id_rsa' | grep -v '\.env\.example$')
if [ -n "$bad" ]; then
  echo "STOPPED: these staged files look like secrets or backups:"; echo "$bad"
  echo "Unstage with: git restore --staged <file>, and add the name to .gitignore."; exit 1
fi
echo "These files will be committed:"
git status --short
read -r -p "Commit these and push? (y/N) " ok
[ "$ok" = "y" ] || { echo "Nothing committed. The files stay staged."; exit 1; }
./prisma/check-all.sh || { echo "NOT committed: a check failed. The files stay staged."; exit 1; }
git commit -m "$1" && git push
