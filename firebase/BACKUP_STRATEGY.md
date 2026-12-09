# Firestore Backup & Recovery Strategy

1. **Automated Scheduled Backups (GCP / Firebase Blaze Plan)**:
   Use Google Cloud Firestore managed backups or scheduled export via Cloud Scheduler + `gcloud`:
   ```bash
   gcloud firestore backups schedules create \
     --database='(default)' \
     --recurrence=daily \
     --retention=14d \
     --project=<YOUR_FIREBASE_PROJECT_ID>
   ```

2. **Point-in-Time Recovery (PITR)**:
   Enable PITR on `(default)` Firestore database for 7-day granular restore capability:
   ```bash
   gcloud firestore databases update --database='(default)' --enable-pitr --project=<YOUR_FIREBASE_PROJECT_ID>
   ```

3. **Weekly Cold Export to Cloud Storage (GCS)**:
   ```bash
   gcloud firestore export gs://<YOUR_PROJECT_BACKUP_BUCKET>/firestore-exports/$(date +%F) \
     --collection-ids=users,farms,prediction_history,notifications,market_records
   ```

4. **Rule & Index Deployment**:
   ```bash
   firebase deploy --only firestore:rules,firestore:indexes,storage
   ```
