// CREATE SCHEMA lfb;


// CREATE TABLE lfb.roles (
//     role_id SERIAL PRIMARY KEY,
//     name VARCHAR(50) UNIQUE NOT NULL CHECK (name IN ('super_admin', 'org_admin', 'org_user')),
//     created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
//     updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
// );


// INSERT INTO lfb.roles (role_id, name, created_at, updated_at)
// VALUES
//   (500, 'super_admin', NOW(), NOW()),
//   (549, 'org_admin', NOW(), NOW()),
//   (599, 'org_user', NOW(), NOW());



// CREATE EXTENSION IF NOT EXISTS "pgcrypto";



// CREATE TABLE lfb.organizations (
//     organization_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

//     name VARCHAR(150) NOT NULL,
//     domain VARCHAR(150) NOT NULL UNIQUE,

//     logo_url VARCHAR(255),
//     description TEXT,
//     status INT DEFAULT 0,

//     created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
//     updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
// );


// CREATE TABLE lfb.users (
//     user_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

//     organization_id UUID NULL,
//     role_id INT NULL,

//     name VARCHAR(150) NOT NULL,
//     email VARCHAR(150) UNIQUE,
//     profile_url VARCHAR(255),

//     is_active INT NOT NULL DEFAULT 0,
//     password_hash VARCHAR(255),
//     is_deleted BOOLEAN NOT NULL DEFAULT FALSE,

//     created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
//     updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,

//     CONSTRAINT fk_user_org FOREIGN KEY (organization_id) REFERENCES lfb.organizations(organization_id),
//     CONSTRAINT fk_user_role FOREIGN KEY (role_id) REFERENCES lfb.roles(role_id)
// );

// CREATE INDEX idx_users_org_user
// ON lfb.users (organization_id, user_id);


// CREATE TABLE lfb.categories (
//     category_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
//     category_name VARCHAR(150) NOT NULL,
//     icon_url VARCHAR(255),
//     description VARCHAR(255),
//     status INT,

//     created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
//     updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
// );



// CREATE TABLE lfb.posts (
//     post_id UUID NOT NULL DEFAULT gen_random_uuid(),
//     organization_id UUID NOT NULL,
//     user_id UUID NOT NULL,
//     category_id UUID,

//     content TEXT NOT NULL,
//     image_url VARCHAR(245),
//     audio_url VARCHAR(245),

//     created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
//     updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,

//     CONSTRAINT pk_posts PRIMARY KEY (organization_id, post_id),

//     CONSTRAINT fk_post_user FOREIGN KEY (user_id) REFERENCES lfb.users(user_id),
//     CONSTRAINT fk_post_category FOREIGN KEY (category_id) REFERENCES lfb.categories(category_id) 
//         ON UPDATE CASCADE ON DELETE SET NULL
// ) PARTITION BY LIST (organization_id);


// CREATE INDEX idx_post_org_user_created
// ON lfb.posts(organization_id, user_id, created_at DESC);







// CREATE TABLE lfb.post_likes (
//     like_id UUID NOT NULL DEFAULT gen_random_uuid(),
//     post_id UUID NOT NULL,
//     organization_id UUID NOT NULL,   -- partition key
//     user_id UUID NOT NULL,
//     created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
//     PRIMARY KEY (like_id, organization_id),
//     FOREIGN KEY (post_id, organization_id) REFERENCES lfb.posts(post_id, organization_id) ON DELETE CASCADE,
//     UNIQUE (post_id, user_id, organization_id)  -- prevent double-like
// ) PARTITION BY LIST (organization_id);

// CREATE INDEX idx_post_likes_post_user
// ON lfb.post_likes(post_id, user_id);



// CREATE TABLE lfb.post_comments (
//     comment_id UUID NOT NULL DEFAULT gen_random_uuid(),
//     post_id UUID NOT NULL,
//     organization_id UUID NOT NULL,   -- must carry partition key
//     user_id UUID NOT NULL,
//     comment TEXT NOT NULL,
//     reply_comment_id UUID NULL,
//     created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
//     PRIMARY KEY (comment_id, organization_id),
//     FOREIGN KEY (post_id, organization_id) REFERENCES lfb.posts(post_id, organization_id) ON DELETE CASCADE,
//     FOREIGN KEY (reply_comment_id, organization_id) REFERENCES lfb.post_comments(comment_id, organization_id) ON DELETE CASCADE
// ) PARTITION BY LIST (organization_id);

// CREATE INDEX idx_post_comments_parent
// ON lfb.post_comments(post_id)
// WHERE reply_comment_id IS NULL;





// CREATE TABLE lfb.questions (
//     question_id UUID NOT NULL DEFAULT gen_random_uuid(),
//     organization_id UUID NOT NULL,
//     category_id UUID NOT NULL,
//     question_text TEXT NOT NULL,
//     is_active BOOLEAN DEFAULT TRUE NOT NULL,
//     created_at TIMESTAMP DEFAULT NOW() NOT NULL,
//     updated_at TIMESTAMP DEFAULT NOW() NOT NULL,

//     -- Foreign keys
//     CONSTRAINT fk_questions_organization FOREIGN KEY (organization_id) REFERENCES lfb.organizations(organization_id),
//     CONSTRAINT fk_questions_category FOREIGN KEY (category_id) REFERENCES lfb.categories(category_id),

//     -- Primary key including partition key
//     CONSTRAINT pk_questions PRIMARY KEY (question_id, organization_id)
// )
// PARTITION BY LIST (organization_id);



// CREATE TABLE lfb.question_options (
//     option_id UUID NOT NULL DEFAULT gen_random_uuid(),
//     question_id UUID NOT NULL,
//     organization_id UUID NOT NULL,
//     option_text TEXT NOT NULL,
//     created_at TIMESTAMP DEFAULT NOW() NOT NULL,
//     updated_at TIMESTAMP DEFAULT NOW() NOT NULL,

//     -- Foreign keys
//     CONSTRAINT fk_question_options_question FOREIGN KEY (question_id, organization_id)
//         REFERENCES lfb.questions(question_id, organization_id),
//     CONSTRAINT fk_question_options_organization FOREIGN KEY (organization_id)
//         REFERENCES lfb.organizations(organization_id),

//     -- Primary key including partition key
//     CONSTRAINT pk_question_options PRIMARY KEY (option_id, organization_id)
// )
// PARTITION BY LIST (organization_id);




// CREATE TABLE lfb.assigned_questions (
//     assignment_id UUID NOT NULL DEFAULT gen_random_uuid(),
//     user_id UUID NOT NULL,
//     question_id UUID NOT NULL,
//     organization_id UUID NOT NULL,
//     status VARCHAR(20) DEFAULT 'pending' NOT NULL,
//     assigned_at TIMESTAMP DEFAULT NOW() NOT NULL,
//     completed_at TIMESTAMP NULL,
//     expired_at TIMESTAMP DEFAULT null NOT NULL,


//     CONSTRAINT fk_assigned_org FOREIGN KEY (organization_id) REFERENCES lfb.organizations(organization_id),
//     CONSTRAINT fk_assigned_user FOREIGN KEY (user_id) REFERENCES lfb.users(user_id),
//     CONSTRAINT fk_assigned_question FOREIGN KEY (question_id, organization_id) REFERENCES lfb.questions(question_id, organization_id),


//     CONSTRAINT pk_assigned PRIMARY KEY (assignment_id, organization_id),

//     CONSTRAINT uq_assigned_user_question_org UNIQUE (user_id, question_id, organization_id)
// )
// PARTITION BY LIST (organization_id);


// CREATE INDEX idx_assigned_questions_user_org_status
// ON lfb.assigned_questions (user_id, organization_id, status);



// CREATE TABLE lfb.user_answers (
//     answer_id UUID NOT NULL DEFAULT gen_random_uuid(),
//     user_id UUID NOT NULL,
//     question_id UUID NOT NULL,
//     option_id UUID NOT NULL,
//     organization_id UUID NOT NULL,
//     answered_at TIMESTAMP DEFAULT NOW() NOT NULL,

//     CONSTRAINT fk_user_answers_org FOREIGN KEY (organization_id) REFERENCES lfb.organizations(organization_id),
//     CONSTRAINT fk_user_answers_user FOREIGN KEY (user_id) REFERENCES lfb.users(user_id),
//     CONSTRAINT fk_user_answers_question FOREIGN KEY (question_id, organization_id) REFERENCES lfb.questions(question_id, organization_id),
//     CONSTRAINT fk_user_answers_option FOREIGN KEY (option_id, organization_id) REFERENCES lfb.question_options(option_id, organization_id),

//     CONSTRAINT pk_user_answers PRIMARY KEY (answer_id, organization_id),

//     CONSTRAINT uq_user_answers_user_question_org UNIQUE (user_id, question_id, organization_id)
// )
// PARTITION BY LIST (organization_id);
