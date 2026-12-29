CREATE TABLE app_users (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
   created_at TIMESTAMP(6) NOT NULL,
   updated_at TIMESTAMP(6) NOT NULL,
   version BIGINT NOT NULL,
   email VARCHAR(254) NOT NULL,
   password_hash VARCHAR(255) NOT NULL,
   name VARCHAR(120) NOT NULL,
   role VARCHAR(20) NOT NULL,
   status VARCHAR(20) NOT NULL,
   token_version BIGINT NOT NULL,
   CONSTRAINT uk_user_email UNIQUE(email),
   CONSTRAINT ck_user_role CHECK(role IN ('STUDENT','COMPANY','SUPERVISOR','ADMIN')),
   CONSTRAINT ck_user_status CHECK(status IN ('PENDING','ACTIVE','REJECTED','DISABLED')));

CREATE INDEX ix_user_role_status ON app_users(role,
  status);

CREATE TABLE student_profile (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
   created_at TIMESTAMP(6) NOT NULL,
   updated_at TIMESTAMP(6) NOT NULL,
   version BIGINT NOT NULL,
   user_id BIGINT NOT NULL UNIQUE,
   school VARCHAR(255),
   specialization VARCHAR(255),
   FOREIGN KEY(user_id) REFERENCES app_users(id));

CREATE TABLE company_profile (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
   created_at TIMESTAMP(6) NOT NULL,
   updated_at TIMESTAMP(6) NOT NULL,
   version BIGINT NOT NULL,
   user_id BIGINT NOT NULL UNIQUE,
   sector VARCHAR(255),
   website VARCHAR(255),
   address VARCHAR(255),
   FOREIGN KEY(user_id) REFERENCES app_users(id));

CREATE TABLE supervisor_profile (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
   created_at TIMESTAMP(6) NOT NULL,
   updated_at TIMESTAMP(6) NOT NULL,
   version BIGINT NOT NULL,
   user_id BIGINT NOT NULL UNIQUE,
   department VARCHAR(255),
   FOREIGN KEY(user_id) REFERENCES app_users(id));

CREATE TABLE internship_offer (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
   created_at TIMESTAMP(6) NOT NULL,
   updated_at TIMESTAMP(6) NOT NULL,
   version BIGINT NOT NULL,
   company_id BIGINT NOT NULL,
   title VARCHAR(160) NOT NULL,
   description VARCHAR(10000) NOT NULL,
   location VARCHAR(120) NOT NULL,
   specialization VARCHAR(120) NOT NULL,
   deadline DATE NOT NULL,
   status VARCHAR(20) NOT NULL,
   FOREIGN KEY(company_id) REFERENCES app_users(id),
   CONSTRAINT ck_offer_status CHECK(status IN ('PENDING','PUBLISHED','REJECTED','CLOSED')));

CREATE INDEX ix_offer_status_deadline ON internship_offer(status,
  deadline);

CREATE INDEX ix_offer_company ON internship_offer(company_id);

CREATE TABLE applications (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
   created_at TIMESTAMP(6) NOT NULL,
   updated_at TIMESTAMP(6) NOT NULL,
   version BIGINT NOT NULL,
   student_id BIGINT NOT NULL,
   offer_id BIGINT NOT NULL,
   motivation VARCHAR(4000),
   status VARCHAR(20) NOT NULL,
   CONSTRAINT uk_student_offer UNIQUE(student_id,offer_id),
   FOREIGN KEY(student_id) REFERENCES app_users(id),
   FOREIGN KEY(offer_id) REFERENCES internship_offer(id),
   CONSTRAINT ck_application_status CHECK(status IN ('PENDING','ACCEPTED','REJECTED','WITHDRAWN')));

CREATE INDEX ix_application_offer_status ON applications(offer_id,
  status);

CREATE INDEX ix_application_status ON applications(status);

CREATE TABLE internship (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
   created_at TIMESTAMP(6) NOT NULL,
   updated_at TIMESTAMP(6) NOT NULL,
   version BIGINT NOT NULL,
   application_id BIGINT NOT NULL UNIQUE,
   student_id BIGINT NOT NULL,
   supervisor_id BIGINT,
   active_student_id BIGINT UNIQUE,
   status VARCHAR(20) NOT NULL,
   FOREIGN KEY(application_id) REFERENCES applications(id),
   FOREIGN KEY(student_id) REFERENCES app_users(id),
   FOREIGN KEY(supervisor_id) REFERENCES app_users(id),
   FOREIGN KEY(active_student_id) REFERENCES app_users(id),
   CONSTRAINT ck_internship_status CHECK(status IN ('NOT_STARTED','IN_PROGRESS','COMPLETED')),
   CONSTRAINT ck_active_student CHECK((status='COMPLETED' AND active_student_id IS NULL) OR (status IN ('NOT_STARTED','IN_PROGRESS') AND active_student_id=student_id AND active_student_id IS NOT NULL)));

CREATE INDEX ix_internship_student ON internship(student_id);

CREATE INDEX ix_internship_supervisor_status ON internship(supervisor_id,
  status);

CREATE TABLE internship_follow_up (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
   created_at TIMESTAMP(6) NOT NULL,
   updated_at TIMESTAMP(6) NOT NULL,
   version BIGINT NOT NULL,
   internship_id BIGINT NOT NULL,
   author_id BIGINT NOT NULL,
   observation VARCHAR(4000) NOT NULL,
   FOREIGN KEY(internship_id) REFERENCES internship(id),
   FOREIGN KEY(author_id) REFERENCES app_users(id));

CREATE INDEX ix_follow_up_internship ON internship_follow_up(internship_id);

CREATE TABLE resume (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
   created_at TIMESTAMP(6) NOT NULL,
   updated_at TIMESTAMP(6) NOT NULL,
   version BIGINT NOT NULL,
   student_id BIGINT NOT NULL UNIQUE,
   storage_key VARCHAR(255) NOT NULL UNIQUE,
   size BIGINT NOT NULL,
   original_name VARCHAR(255) NOT NULL,
   FOREIGN KEY(student_id) REFERENCES app_users(id),
   CONSTRAINT ck_resume_size CHECK(size>0 AND size<=5242880));

