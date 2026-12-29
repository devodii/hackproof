ALTER TABLE projects DROP COLUMN hackathon;

ALTER TABLE projects
ADD CONSTRAINT projects_pkey PRIMARY KEY (project_id);

DROP INDEX IF EXISTS projects_hackathon;

ALTER TABLE repos DROP COLUMN hackathon;

DROP INDEX IF EXISTS repos_hackathon;
