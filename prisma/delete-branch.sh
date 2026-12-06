#!/bin/bash
# Usage: ./prisma/delete-branch.sh <branch>. Deletes a branch only if origin/dev already contains its last commit.
b="$1"
[ -z "$b" ] && { echo "Usage: ./prisma/delete-branch.sh <branch>"; exit 1; }
git fetch origin --quiet
tip=$(git rev-parse --verify --quiet "$b") || { echo "No local branch $b"; exit 1; }
if git merge-base --is-ancestor "$tip" origin/dev; then
  git branch -D "$b" && git push origin --delete "$b" 2>/dev/null
  echo "Deleted $b (its last commit is in origin/dev)."
else
  echo "NOT deleted: the last commit of $b ($tip) is not in origin/dev yet. Merge its pull request on GitHub first."
  exit 1
fi
