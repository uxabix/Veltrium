# Lab backup slots

Three fixed JSON snapshot files (`slot-1.json` … `slot-3.json`) rotate automatically while the app runs. Deploy hosts that disallow creating new files can still overwrite these paths.

Placeholder content in git is an empty v2 snapshot. Runtime backups replace the file contents on the server only (you may see local diffs after running the app).

Restore is **manual** only: Settings → Automatic backups.