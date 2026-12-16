#!/bin/bash
# Shows the SQL that db push would run. Pushes only if nothing is dropped, renamed or changed.
sql=$(npx prisma migrate diff --from-config-datasource --to-schema prisma/schema.prisma --script 2>&1) || { echo "$sql"; echo "Could not work out the difference. Nothing was pushed."; exit 1; }
echo "$sql"
if echo "$sql" | grep -qiE 'DROP|ALTER COLUMN|TRUNCATE|DELETE|RENAME|SET NOT NULL|SET DATA TYPE'; then
  echo "STOPPED: the change above drops or alters existing data. Nothing was pushed."; exit 1
fi
if echo "$sql" | grep -qi "empty migration"; then echo "The database already matches the schema."; exit 0; fi
read -r -p "Push only the additions above? (y/N) " ok
[ "$ok" = "y" ] || { echo "Nothing pushed."; exit 1; }
npx prisma db push && npx prisma generate
