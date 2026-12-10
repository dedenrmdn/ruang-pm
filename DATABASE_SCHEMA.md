# DATABASE_SCHEMA.md — Skema PostgreSQL Supabase RUANG PM (v3.0.0)

Skema lengkap didefinisikan secara idempotent pada [supabase/schema.sql](supabase/schema.sql). Seluruh tabel mengaktifkan **Row Level Security (RLS)** dan diakses server Next.js melalui `SUPABASE_SERVICE_ROLE_KEY`. Hanya `batch_live_state` yang memiliki kebijakan baca `anon` untuk sinyal WebSocket Realtime tanpa PII.

## Daftar 11 Tabel Utama

1. **`settings`** (`key` PK, `value` JSONB, `description`, `updated_at`) — pengaturan non-rahasia (`min_aggregate_responses = 1`, `risk_thresholds_json`, `org_parties_json`).
2. **`training_batches`** (`batch_id` UUID PK, `batch_code` UNIQUE, `batch_name`, `training_date`, `status`, `mode` [`production`|`demo`], `created_at`, `updated_at`, `archived_at`).
3. **`groups`** (`group_id` UUID PK, `batch_id` FK, `group_name`, `recorder_participant_id`, `created_at`, `updated_at`).
4. **`participants`** (`participant_id` UUID PK, `batch_id` FK, `participant_code`, `display_name_optional`, `group_id` FK, `participant_status`, `recovery_hash`, `joined_at`, `last_active_at`; `UNIQUE(batch_id, participant_code)`).
5. **`session_control`** (`batch_id`, `session_id`, `exercise_id` composite PK, `access_status` [`locked`|`open`|`closed`], `discussion_visible`, `aggregate_visible`, `timer_end_at`, `extra_config` JSONB, `updated_at`, `updated_by`).
6. **`batch_live_state`** (`batch_id` PK, `active_slide_id`, `active_session_id`, `active_exercise_id`, `access_status`, `aggregate_visible`, `discussion_visible`, `timer_end_at`, `extra_config`, `rev`, `updated_at`) — dipublikasikan ke `supabase_realtime`.
7. **`responses`** (`response_id` UUID PK, `batch_id`, `session_id`, `exercise_id`, `participant_id`, `group_id`, `response_scope`, `response_key` UNIQUE, `response_json`, `computed_result_json`, `response_status` [`draft`|`submitted`], `content_version`, `revision_number`, `created_at`, `updated_at`, `submitted_at`).
8. **`ideas`** (`idea_id` UUID PK, `batch_id`, `participant_id`, `category`, `idea_text`, `moderation_status` [`pending`|`approved`|`rejected`|`merged`], `merged_into_idea_id`, `created_at`, `updated_at`).
9. **`votes`** (`vote_id` UUID PK, `batch_id`, `idea_id`, `participant_id`, `vote_status` [`active`|`withdrawn`], `created_at`, `updated_at`; `UNIQUE(batch_id, idea_id, participant_id)`).
10. **`commitments`** (`commitment_id` UUID PK, `batch_id`, `participant_id`, `commitment_type`, `action_description`, `deadline`, `success_indicator`, `support_required`, `implementation_status`, `follow_up_note`, `updated_at`).
11. **`audit_log`** (`log_id` UUID PK, `batch_id`, `actor_type`, `actor_id`, `action_type`, `target_type`, `target_id`, `metadata_json`, `created_at`) — bebas token, kata sandi, dan teks refleksi pribadi.
