-- ================================================================
-- EXAM SYSTEM — canonical PostgreSQL schema for Neon
-- Fresh database only. Do not run over an existing database.
-- Managed schemas/roles (neon_auth, pg_*) are intentionally excluded.
-- PostgreSQL 15+ recommended.
-- ================================================================

CREATE SCHEMA IF NOT EXISTS public;
SET search_path TO public;

-- Initial application schema. Managed Neon Auth objects and provider roles are intentionally excluded.
CREATE SEQUENCE participant_number_seq START WITH 1;

CREATE TYPE "content_status" AS ENUM('DRAFT', 'PUBLISHED', 'ARCHIVED');
CREATE TYPE "attempt_status" AS ENUM('IN_PROGRESS', 'COMPLETED', 'EXPIRED', 'CANCELLED');
CREATE TYPE "process_status" AS ENUM('PENDING', 'PROCESSING', 'COMPLETED', 'FAILED');
CREATE TYPE "remedial_status" AS ENUM('AUTHORIZED', 'CONSUMED', 'REVOKED', 'EXPIRED');
CREATE TYPE "pdf_template_status" AS ENUM('DRAFT', 'PUBLISHED', 'ARCHIVED');

CREATE TABLE "db_admin" (
	"admin_id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"admin_slot" smallint DEFAULT 1 NOT NULL CONSTRAINT "db_admin_admin_slot_key" UNIQUE,
	"username" varchar(80) NOT NULL CONSTRAINT "db_admin_username_key" UNIQUE,
	"password_hash" text NOT NULL,
	"failed_attempts" smallint DEFAULT 0 NOT NULL,
	"lock_stage" smallint DEFAULT 0 NOT NULL,
	"locked_until" timestamp with time zone,
	"is_permanently_locked" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "db_admin_admin_slot_check" CHECK ((admin_slot = 1)),
	CONSTRAINT "db_admin_check" CHECK (((NOT is_permanently_locked) OR (locked_until IS NULL))),
	CONSTRAINT "db_admin_failed_attempts_check" CHECK (((failed_attempts >= 0) AND (failed_attempts <= 3))),
	CONSTRAINT "db_admin_lock_stage_check" CHECK (((lock_stage >= 0) AND (lock_stage <= 3))),
	CONSTRAINT "db_admin_password_hash_check" CHECK ((btrim(password_hash) <> ''::text)),
	CONSTRAINT "db_admin_username_check" CHECK ((btrim((username)::text) <> ''::text))
);
CREATE TABLE "db_analizes" (
	"analize_id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"result_id" uuid NOT NULL,
	"category_id" varchar(6),
	"subcat_id" varchar(15),
	"score_point" numeric(5, 2) NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "db_analizes_check" CHECK ((((category_id IS NOT NULL) AND (subcat_id IS NULL)) OR ((category_id IS NULL) AND (subcat_id IS NOT NULL)))),
	CONSTRAINT "db_analizes_score_point_check" CHECK (((score_point >= (0)::numeric) AND (score_point <= (100)::numeric)))
);
CREATE TABLE "db_answer" (
	"answer_id" varchar(15) PRIMARY KEY,
	"question_id" varchar(10) NOT NULL,
	"answer_text" text NOT NULL,
	"answer_url" text,
	"is_true" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "db_answer_question_id_answer_id_key" UNIQUE("question_id","answer_id"),
	CONSTRAINT "db_answer_answer_id_check" CHECK ((btrim((answer_id)::text) <> ''::text)),
	CONSTRAINT "db_answer_answer_text_check" CHECK ((btrim(answer_text) <> ''::text))
);
CREATE TABLE "db_answer_value" (
	"answer_id" varchar(15),
	"subcat_id" varchar(15),
	"subcat_value" numeric(8, 2) NOT NULL,
	CONSTRAINT "db_answer_value_pkey" PRIMARY KEY("answer_id","subcat_id"),
	CONSTRAINT "db_answer_value_subcat_value_check" CHECK ((subcat_value >= (0)::numeric))
);
CREATE TABLE "db_area" (
	"area_id" varchar(6) PRIMARY KEY,
	"area_name" varchar(120) NOT NULL,
	"regency_name" varchar(120),
	"province_name" varchar(120) NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "db_area_area_id_check" CHECK (((area_id)::text ~ '^[0-9]{6}$'::text)),
	CONSTRAINT "db_area_area_name_check" CHECK ((btrim((area_name)::text) <> ''::text)),
	CONSTRAINT "db_area_province_name_check" CHECK ((btrim((province_name)::text) <> ''::text))
);
CREATE TABLE "db_category" (
	"category_id" varchar(6) PRIMARY KEY,
	"category_name" varchar(120) NOT NULL CONSTRAINT "db_category_category_name_key" UNIQUE,
	"description" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "db_category_category_id_check" CHECK ((btrim((category_id)::text) <> ''::text)),
	CONSTRAINT "db_category_category_name_check" CHECK ((btrim((category_name)::text) <> ''::text))
);
CREATE TABLE "db_disc" (
	"disc_id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"result_id" uuid NOT NULL CONSTRAINT "db_disc_result_id_key" UNIQUE,
	"d_percent" numeric(5, 2) NOT NULL,
	"i_percent" numeric(5, 2) NOT NULL,
	"s_percent" numeric(5, 2) NOT NULL,
	"c_percent" numeric(5, 2) NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "db_disc_c_percent_check" CHECK (((c_percent >= (0)::numeric) AND (c_percent <= (100)::numeric))),
	CONSTRAINT "db_disc_check" CHECK (((((d_percent + i_percent) + s_percent) + c_percent) = 100.00)),
	CONSTRAINT "db_disc_d_percent_check" CHECK (((d_percent >= (0)::numeric) AND (d_percent <= (100)::numeric))),
	CONSTRAINT "db_disc_i_percent_check" CHECK (((i_percent >= (0)::numeric) AND (i_percent <= (100)::numeric))),
	CONSTRAINT "db_disc_s_percent_check" CHECK (((s_percent >= (0)::numeric) AND (s_percent <= (100)::numeric)))
);
CREATE TABLE "db_exam_claims" (
	"participant_id" varchar(10) PRIMARY KEY,
	"initial_attempt_id" uuid CONSTRAINT "db_exam_claims_initial_attempt_id_key" UNIQUE,
	"claimed_at" timestamp with time zone DEFAULT now() NOT NULL
);
CREATE TABLE "db_exam_violations" (
	"violation_id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"attempt_id" uuid NOT NULL,
	"client_event_id" uuid NOT NULL,
	"violation_type" varchar(40) NOT NULL,
	"penalty_seconds" integer DEFAULT 300 NOT NULL,
	"occurred_at_client" timestamp with time zone,
	"received_at_server" timestamp with time zone DEFAULT now() NOT NULL,
	"metadata" jsonb DEFAULT '{}' NOT NULL,
	CONSTRAINT "db_exam_violations_attempt_id_client_event_id_key" UNIQUE("attempt_id","client_event_id"),
	CONSTRAINT "db_exam_violations_metadata_check" CHECK ((jsonb_typeof(metadata) = 'object'::text)),
	CONSTRAINT "db_exam_violations_penalty_seconds_check" CHECK ((penalty_seconds >= 0)),
	CONSTRAINT "db_exam_violations_violation_type_check" CHECK ((btrim((violation_type)::text) <> ''::text))
);
CREATE TABLE "db_participant_test" (
	"attempt_id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"participant_id" varchar(10) NOT NULL,
	"previous_attempt_id" uuid,
	"remedial_authorization_id" uuid CONSTRAINT "db_participant_test_remedial_authorization_id_key" UNIQUE,
	"attempt_number" smallint NOT NULL,
	"attempt_status" attempt_status DEFAULT 'IN_PROGRESS' NOT NULL,
	"started_at" timestamp with time zone DEFAULT now() NOT NULL,
	"deadline_at" timestamp with time zone NOT NULL,
	"completed_at" timestamp with time zone,
	"global_duration_seconds" integer NOT NULL,
	"question_duration_seconds" integer NOT NULL,
	"violation_penalty_seconds" integer DEFAULT 300 NOT NULL,
	"formula_version" varchar(40) NOT NULL,
	"scoring_config_snapshot" jsonb NOT NULL,
	"question_snapshot" jsonb NOT NULL,
	"snapshot_hash" char(64) NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "db_participant_test_participant_id_attempt_number_key" UNIQUE("participant_id","attempt_number"),
	CONSTRAINT "db_participant_test_attempt_number_check" CHECK ((attempt_number >= 1)),
	CONSTRAINT "db_participant_test_check" CHECK ((deadline_at > started_at)),
	CONSTRAINT "db_participant_test_check1" CHECK (((completed_at IS NULL) OR (completed_at >= started_at))),
	CONSTRAINT "db_participant_test_check2" CHECK ((((attempt_status = 'COMPLETED'::attempt_status) AND (completed_at IS NOT NULL)) OR (attempt_status <> 'COMPLETED'::attempt_status))),
	CONSTRAINT "db_participant_test_check3" CHECK ((((attempt_number = 1) AND (previous_attempt_id IS NULL) AND (remedial_authorization_id IS NULL)) OR ((attempt_number > 1) AND (previous_attempt_id IS NOT NULL) AND (remedial_authorization_id IS NOT NULL)))),
	CONSTRAINT "db_participant_test_formula_version_check" CHECK ((btrim((formula_version)::text) <> ''::text)),
	CONSTRAINT "db_participant_test_global_duration_seconds_check" CHECK ((global_duration_seconds > 0)),
	CONSTRAINT "db_participant_test_question_duration_seconds_check" CHECK ((question_duration_seconds > 0)),
	CONSTRAINT "db_participant_test_question_snapshot_check" CHECK ((jsonb_typeof(question_snapshot) = 'object'::text)),
	CONSTRAINT "db_participant_test_scoring_config_snapshot_check" CHECK ((jsonb_typeof(scoring_config_snapshot) = 'object'::text)),
	CONSTRAINT "db_participant_test_snapshot_hash_check" CHECK ((snapshot_hash ~ '^[a-f0-9]{64}$'::text)),
	CONSTRAINT "db_participant_test_violation_penalty_seconds_check" CHECK ((violation_penalty_seconds >= 0))
);
CREATE TABLE "db_participants" (
	"participant_id" varchar(10) PRIMARY KEY DEFAULT ('P'::text || lpad((nextval('participant_number_seq'::regclass))::text, 9, '0'::text)),
	"full_name" varchar(160) NOT NULL,
	"nik" varchar(16) NOT NULL CONSTRAINT "db_participants_nik_key" UNIQUE,
	"birth_place" varchar(120) NOT NULL,
	"full_address" text NOT NULL,
	"phone" varchar(14) NOT NULL CONSTRAINT "db_participants_phone_key" UNIQUE,
	"email" varchar(254) NOT NULL,
	"date_of_birth" date NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "db_participants_birth_place_check" CHECK ((btrim((birth_place)::text) <> ''::text)),
	CONSTRAINT "db_participants_date_of_birth_check" CHECK ((date_of_birth <= CURRENT_DATE)),
	CONSTRAINT "db_participants_email_check" CHECK (((email)::text ~* '^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$'::text)),
	CONSTRAINT "db_participants_full_address_check" CHECK ((btrim(full_address) <> ''::text)),
	CONSTRAINT "db_participants_full_name_check" CHECK ((btrim((full_name)::text) <> ''::text)),
	CONSTRAINT "db_participants_nik_check" CHECK (((nik)::text ~ '^[0-9]{16}$'::text)),
	CONSTRAINT "db_participants_phone_check" CHECK (((phone)::text ~ '^62[0-9]{9,12}$'::text))
);
CREATE TABLE "db_participants_answer" (
	"attempt_id" uuid,
	"question_id" varchar(10),
	"answer_id" varchar(15),
	"essay_answer" text,
	"is_true" boolean,
	"is_skipped" boolean DEFAULT false NOT NULL,
	"answered_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "db_participants_answer_pkey" PRIMARY KEY("attempt_id","question_id"),
	CONSTRAINT "db_participants_answer_check" CHECK ((((is_skipped = false) AND (answer_id IS NOT NULL) AND (essay_answer IS NULL)) OR ((is_skipped = false) AND (answer_id IS NULL) AND (essay_answer IS NOT NULL) AND (btrim(essay_answer) <> ''::text)) OR ((is_skipped = true) AND (answer_id IS NULL) AND (essay_answer IS NULL) AND (is_true IS NULL)))),
	CONSTRAINT "db_participants_answer_check1" CHECK (((is_true IS NULL) OR (answer_id IS NOT NULL)))
);
CREATE TABLE "db_pdf_templates" (
	"template_id" bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "db_pdf_templates_template_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"version_number" integer NOT NULL CONSTRAINT "db_pdf_templates_version_number_key" UNIQUE,
	"template_name" varchar(120) NOT NULL,
	"html_template" text NOT NULL,
	"css_template" text NOT NULL,
	"template_status" pdf_template_status DEFAULT 'DRAFT' NOT NULL,
	"created_by" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"published_at" timestamp with time zone,
	CONSTRAINT "db_pdf_templates_check" CHECK (((template_status <> 'PUBLISHED'::pdf_template_status) OR (published_at IS NOT NULL))),
	CONSTRAINT "db_pdf_templates_html_template_check" CHECK ((btrim(html_template) <> ''::text)),
	CONSTRAINT "db_pdf_templates_template_name_check" CHECK ((btrim((template_name)::text) <> ''::text)),
	CONSTRAINT "db_pdf_templates_version_number_check" CHECK ((version_number > 0))
);
CREATE TABLE "db_question" (
	"question_id" varchar(10) PRIMARY KEY,
	"type_id" varchar(20) NOT NULL,
	"question_text" text NOT NULL,
	"question_url" text,
	"is_scored" boolean DEFAULT true NOT NULL,
	"content_status" content_status DEFAULT 'DRAFT' NOT NULL,
	"published_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "db_question_check1" CHECK (((content_status <> 'PUBLISHED'::content_status) OR (published_at IS NOT NULL))),
	CONSTRAINT "db_question_question_id_check" CHECK ((btrim((question_id)::text) <> ''::text)),
	CONSTRAINT "db_question_question_text_check" CHECK ((btrim(question_text) <> ''::text))
);
CREATE TABLE "db_question_type" (
	"type_id" varchar(20) PRIMARY KEY,
	"type_name" varchar(80) NOT NULL CONSTRAINT "db_question_type_type_name_key" UNIQUE,
	"description" text,
	CONSTRAINT "db_question_type_type_id_check" CHECK ((btrim((type_id)::text) <> ''::text)),
	CONSTRAINT "db_question_type_type_name_check" CHECK ((btrim((type_name)::text) <> ''::text))
);
CREATE TABLE "db_remedial_authorizations" (
	"authorization_id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"participant_id" varchar(10) NOT NULL,
	"previous_attempt_id" uuid NOT NULL,
	"authorized_by" uuid NOT NULL,
	"reason" text NOT NULL,
	"authorization_status" remedial_status DEFAULT 'AUTHORIZED' NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"consumed_attempt_id" uuid CONSTRAINT "db_remedial_authorizations_consumed_attempt_id_key" UNIQUE,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"consumed_at" timestamp with time zone,
	CONSTRAINT "db_remedial_authorizations_check" CHECK ((expires_at > created_at)),
	CONSTRAINT "db_remedial_authorizations_check1" CHECK ((((authorization_status = 'CONSUMED'::remedial_status) AND (consumed_attempt_id IS NOT NULL) AND (consumed_at IS NOT NULL)) OR ((authorization_status <> 'CONSUMED'::remedial_status) AND (consumed_attempt_id IS NULL) AND (consumed_at IS NULL)))),
	CONSTRAINT "db_remedial_authorizations_reason_check" CHECK ((btrim(reason) <> ''::text))
);
CREATE TABLE "db_results" (
	"result_id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"attempt_id" uuid NOT NULL CONSTRAINT "db_results_attempt_id_key" UNIQUE,
	"final_score" numeric(5, 2),
	"status_result" varchar(10),
	"scoring_status" process_status DEFAULT 'PENDING' NOT NULL,
	"ai_analysis" jsonb,
	"ai_analysis_status" process_status DEFAULT 'PENDING' NOT NULL,
	"ai_model" varchar(120),
	"ai_prompt_version" varchar(40),
	"ai_generated_at" timestamp with time zone,
	"pdf_template_id" bigint,
	"pdf_storage_key" text,
	"pdf_hash" char(64),
	"pdf_generated_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "db_results_ai_analysis_check" CHECK (((ai_analysis IS NULL) OR (jsonb_typeof(ai_analysis) = 'object'::text))),
	CONSTRAINT "db_results_check" CHECK ((((final_score IS NULL) AND (status_result IS NULL)) OR ((final_score IS NOT NULL) AND (status_result IS NOT NULL)))),
	CONSTRAINT "db_results_check1" CHECK ((((pdf_storage_key IS NULL) AND (pdf_hash IS NULL) AND (pdf_generated_at IS NULL)) OR ((pdf_storage_key IS NOT NULL) AND (pdf_hash IS NOT NULL) AND (pdf_generated_at IS NOT NULL)))),
	CONSTRAINT "db_results_final_score_check" CHECK (((final_score IS NULL) OR ((final_score >= (0)::numeric) AND (final_score <= (100)::numeric)))),
	CONSTRAINT "db_results_pdf_hash_check" CHECK (((pdf_hash IS NULL) OR (pdf_hash ~ '^[a-f0-9]{64}$'::text))),
	CONSTRAINT "db_results_status_result_check" CHECK (((status_result IS NULL) OR ((status_result)::text = ANY ((ARRAY['LULUS'::character varying, 'GAGAL'::character varying])::text[]))))
);
CREATE TABLE "db_subcat" (
	"subcat_id" varchar(15) PRIMARY KEY,
	"category_id" varchar(6) NOT NULL,
	"subcat_name" varchar(120) NOT NULL,
	"description" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "db_subcat_category_id_subcat_name_key" UNIQUE("category_id","subcat_name"),
	CONSTRAINT "db_subcat_subcat_id_category_id_key" UNIQUE("subcat_id","category_id"),
	CONSTRAINT "db_subcat_subcat_id_check" CHECK ((btrim((subcat_id)::text) <> ''::text)),
	CONSTRAINT "db_subcat_subcat_name_check" CHECK ((btrim((subcat_name)::text) <> ''::text))
);

CREATE INDEX "idx_analizes_result" ON "db_analizes" ("result_id");
CREATE UNIQUE INDEX "uq_analize_result_category" ON "db_analizes" ("result_id","category_id");
CREATE UNIQUE INDEX "uq_analize_result_subcat" ON "db_analizes" ("result_id","subcat_id");
CREATE INDEX "idx_db_answer_question" ON "db_answer" ("question_id");
CREATE INDEX "idx_db_answer_value_subcat" ON "db_answer_value" ("subcat_id");
CREATE INDEX "idx_exam_violations_attempt" ON "db_exam_violations" ("attempt_id","received_at_server");
CREATE INDEX "idx_attempt_participant" ON "db_participant_test" ("participant_id","started_at");
CREATE INDEX "idx_attempt_status_deadline" ON "db_participant_test" ("attempt_status","deadline_at");
CREATE UNIQUE INDEX "uq_db_participants_email_lower" ON "db_participants" ("lower(btrim((email)::text))");
CREATE INDEX "idx_answers_attempt" ON "db_participants_answer" ("attempt_id");
CREATE UNIQUE INDEX "uq_one_published_pdf_template" ON "db_pdf_templates" ("template_status") WHERE "template_status" = 'PUBLISHED';
CREATE INDEX "idx_db_question_status_type" ON "db_question" ("content_status","type_id");
CREATE INDEX "idx_remedial_participant_status" ON "db_remedial_authorizations" ("participant_id","authorization_status");
CREATE INDEX "idx_results_created" ON "db_results" ("created_at");
CREATE INDEX "idx_results_pending_jobs" ON "db_results" ("scoring_status","ai_analysis_status");
CREATE INDEX "idx_db_subcat_category" ON "db_subcat" ("category_id");

ALTER TABLE "db_analizes" ADD CONSTRAINT "db_analizes_category_id_fkey" FOREIGN KEY ("category_id") REFERENCES "db_category"("category_id") ON DELETE RESTRICT;
ALTER TABLE "db_analizes" ADD CONSTRAINT "db_analizes_result_id_fkey" FOREIGN KEY ("result_id") REFERENCES "db_results"("result_id") ON DELETE CASCADE;
ALTER TABLE "db_analizes" ADD CONSTRAINT "db_analizes_subcat_id_fkey" FOREIGN KEY ("subcat_id") REFERENCES "db_subcat"("subcat_id") ON DELETE RESTRICT;
ALTER TABLE "db_answer" ADD CONSTRAINT "db_answer_question_id_fkey" FOREIGN KEY ("question_id") REFERENCES "db_question"("question_id") ON DELETE RESTRICT;
ALTER TABLE "db_answer_value" ADD CONSTRAINT "db_answer_value_answer_id_fkey" FOREIGN KEY ("answer_id") REFERENCES "db_answer"("answer_id") ON DELETE CASCADE;
ALTER TABLE "db_answer_value" ADD CONSTRAINT "db_answer_value_subcat_id_fkey" FOREIGN KEY ("subcat_id") REFERENCES "db_subcat"("subcat_id") ON DELETE RESTRICT;
ALTER TABLE "db_disc" ADD CONSTRAINT "db_disc_result_id_fkey" FOREIGN KEY ("result_id") REFERENCES "db_results"("result_id") ON DELETE CASCADE;
ALTER TABLE "db_exam_claims" ADD CONSTRAINT "db_exam_claims_participant_id_fkey" FOREIGN KEY ("participant_id") REFERENCES "db_participants"("participant_id") ON DELETE RESTRICT;
ALTER TABLE "db_exam_claims" ADD CONSTRAINT "fk_exam_claim_initial_attempt" FOREIGN KEY ("initial_attempt_id") REFERENCES "db_participant_test"("attempt_id") ON DELETE RESTRICT;
ALTER TABLE "db_exam_violations" ADD CONSTRAINT "db_exam_violations_attempt_id_fkey" FOREIGN KEY ("attempt_id") REFERENCES "db_participant_test"("attempt_id") ON DELETE CASCADE;
ALTER TABLE "db_participant_test" ADD CONSTRAINT "db_participant_test_participant_id_fkey" FOREIGN KEY ("participant_id") REFERENCES "db_participants"("participant_id") ON DELETE RESTRICT;
ALTER TABLE "db_participant_test" ADD CONSTRAINT "db_participant_test_previous_attempt_id_fkey" FOREIGN KEY ("previous_attempt_id") REFERENCES "db_participant_test"("attempt_id") ON DELETE RESTRICT;
ALTER TABLE "db_participant_test" ADD CONSTRAINT "db_participant_test_remedial_authorization_id_fkey" FOREIGN KEY ("remedial_authorization_id") REFERENCES "db_remedial_authorizations"("authorization_id") ON DELETE RESTRICT;
ALTER TABLE "db_participants_answer" ADD CONSTRAINT "db_participants_answer_attempt_id_fkey" FOREIGN KEY ("attempt_id") REFERENCES "db_participant_test"("attempt_id") ON DELETE CASCADE;
ALTER TABLE "db_participants_answer" ADD CONSTRAINT "db_participants_answer_question_id_answer_id_fkey" FOREIGN KEY ("question_id","answer_id") REFERENCES "db_answer"("question_id","answer_id") ON DELETE RESTRICT;
ALTER TABLE "db_participants_answer" ADD CONSTRAINT "db_participants_answer_question_id_fkey" FOREIGN KEY ("question_id") REFERENCES "db_question"("question_id") ON DELETE RESTRICT;
ALTER TABLE "db_pdf_templates" ADD CONSTRAINT "db_pdf_templates_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "db_admin"("admin_id") ON DELETE RESTRICT;
ALTER TABLE "db_question" ADD CONSTRAINT "db_question_type_id_fkey" FOREIGN KEY ("type_id") REFERENCES "db_question_type"("type_id") ON DELETE RESTRICT;
ALTER TABLE "db_remedial_authorizations" ADD CONSTRAINT "db_remedial_authorizations_authorized_by_fkey" FOREIGN KEY ("authorized_by") REFERENCES "db_admin"("admin_id") ON DELETE RESTRICT;
ALTER TABLE "db_remedial_authorizations" ADD CONSTRAINT "db_remedial_authorizations_participant_id_fkey" FOREIGN KEY ("participant_id") REFERENCES "db_participants"("participant_id") ON DELETE RESTRICT;
ALTER TABLE "db_remedial_authorizations" ADD CONSTRAINT "fk_remedial_consumed_attempt" FOREIGN KEY ("consumed_attempt_id") REFERENCES "db_participant_test"("attempt_id") ON DELETE RESTRICT;
ALTER TABLE "db_remedial_authorizations" ADD CONSTRAINT "fk_remedial_previous_attempt" FOREIGN KEY ("previous_attempt_id") REFERENCES "db_participant_test"("attempt_id") ON DELETE RESTRICT;
ALTER TABLE "db_results" ADD CONSTRAINT "db_results_attempt_id_fkey" FOREIGN KEY ("attempt_id") REFERENCES "db_participant_test"("attempt_id") ON DELETE RESTRICT;
ALTER TABLE "db_results" ADD CONSTRAINT "db_results_pdf_template_id_fkey" FOREIGN KEY ("pdf_template_id") REFERENCES "db_pdf_templates"("template_id") ON DELETE RESTRICT;
ALTER TABLE "db_subcat" ADD CONSTRAINT "db_subcat_category_id_fkey" FOREIGN KEY ("category_id") REFERENCES "db_category"("category_id") ON DELETE RESTRICT;


-- Prevent concurrent active attempts for the same participant.
CREATE UNIQUE INDEX uq_one_active_attempt_per_participant
  ON public.db_participant_test (participant_id)
  WHERE attempt_status = 'IN_PROGRESS';

-- Stable lookup for latest result and report retrieval.
CREATE INDEX IF NOT EXISTS idx_attempt_latest_per_participant
  ON public.db_participant_test (participant_id, attempt_number DESC, started_at DESC);

-- The question type identifiers used by the application are fixed.
INSERT INTO public.db_question_type (type_id, type_name, description) VALUES
  ('QT001', 'Single Choice', 'Pertanyaan pilihan tunggal'),
  ('QT002', 'Essay', 'Pertanyaan esai'),
  ('QT003', 'Likert Scale', 'Pertanyaan skala psikometri'),
  ('QT004', 'DISC', 'Pertanyaan dimensi DISC')
ON CONFLICT (type_id) DO UPDATE
SET type_name = EXCLUDED.type_name, description = EXCLUDED.description;

