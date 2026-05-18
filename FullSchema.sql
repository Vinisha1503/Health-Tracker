-- -------------------------------------------------------------------
-- Health Tracker — PostgreSQL Database Schema for Full Application
-- --------------------------------------------------------------------
-- Run this ENTIRE block in pgAdmin's Query Tool:
-- 1) Open pgAdmin (Make sure your connected to the VPN)
-- 2) Right click your database Query Tool
-- 3) Paste this entire file
-- 4) Click the Run button
--
-- This creates every table our app needs from scratch, with all 
-- relationships, constraints, and indexes. It also seeds some initial 
-- data for food items, exercises, and workout routines
-- 
-- Running it again will drop and recreate everything 
-- (useful but it will delete all existing data)
-- --------------------------------------------------------------------

-- Ensure schema exists and is selected
CREATE SCHEMA IF NOT EXISTS healthtracker;
SET search_path TO healthtracker;

-- Drop tables in reverse dependency order
-- This ensures that this script can be run multiple times without errors
DROP TABLE IF EXISTS post_comments CASCADE;
DROP TABLE IF EXISTS post_likes CASCADE;
DROP TABLE IF EXISTS social_posts CASCADE;
DROP TABLE IF EXISTS user_follows CASCADE;
DROP TABLE IF EXISTS personal_records CASCADE;
DROP TABLE IF EXISTS routine_exercises CASCADE;
DROP TABLE IF EXISTS workout_routines CASCADE;
DROP TABLE IF EXISTS exercise_library CASCADE;
DROP TABLE IF EXISTS group_members CASCADE;
DROP TABLE IF EXISTS groups CASCADE;
DROP TABLE IF EXISTS goals CASCADE;
DROP TABLE IF EXISTS diet_entries CASCADE;
DROP TABLE IF EXISTS food_items CASCADE;
DROP TABLE IF EXISTS exercise_entries CASCADE;
DROP TABLE IF EXISTS sessions CASCADE;
DROP TABLE IF EXISTS users CASCADE;

-- USERS 
-- This table stores user accounts with authentication details and basic profile info
CREATE TABLE users (
  id          SERIAL       PRIMARY KEY,
  username    VARCHAR(50)  UNIQUE NOT NULL,
  real_name   VARCHAR(100) NOT NULL,
  email       VARCHAR(150) UNIQUE NOT NULL,
  password    VARCHAR(255) NOT NULL,
  salt        VARCHAR(255) NOT NULL,
  height_cm   NUMERIC(5,2),
  weight_kg   NUMERIC(5,2),
  age         INTEGER,
  created_at  TIMESTAMP    DEFAULT NOW()
);

-- SESSIONS 
-- This table is used by connect-pg-simple to store session data for user authentication
CREATE TABLE sessions (
  sid    VARCHAR   NOT NULL PRIMARY KEY,
  sess   JSON      NOT NULL,
  expire TIMESTAMP NOT NULL
);

CREATE INDEX sessions_expire_idx ON sessions (expire);

-- EXERCISE ENTRIES
-- This table logs each workout session with detailed exercise data, allowing for tracking progress and personal records
CREATE TABLE exercise_entries (
  id                SERIAL       PRIMARY KEY,
  user_id           INTEGER      NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  activity_type     VARCHAR(50)  NOT NULL,
  activity_name     VARCHAR(100) NOT NULL,
  exercise_category VARCHAR(20)  NOT NULL CHECK (exercise_category IN ('cardio', 'strength')),
  duration_mins     INTEGER,
  distance_km       NUMERIC(6,2),
  sets              INTEGER,
  reps              INTEGER,
  weight_kg_used    NUMERIC(6,2),
  calories_burned   INTEGER,
  rpe               INTEGER CHECK (rpe >= 1 AND rpe <= 10),
  notes             TEXT,
  exercise_id       INTEGER,
  volume_kg         NUMERIC(8,2),
  routine_id        INTEGER,
  logged_at         TIMESTAMP    DEFAULT NOW()
);

-- FOOD ITEMS
-- This table stores nutritional information for food items, both common and custom user entries
CREATE TABLE food_items (
  id          SERIAL       PRIMARY KEY,
  name        VARCHAR(100) NOT NULL,
  calories    INTEGER      NOT NULL,
  protein_g   NUMERIC(6,2) DEFAULT 0,
  carbs_g     NUMERIC(6,2) DEFAULT 0,
  fat_g       NUMERIC(6,2) DEFAULT 0,
  fibre_g     NUMERIC(6,2) DEFAULT 0,
  created_by  INTEGER      REFERENCES users(id) ON DELETE SET NULL,
  is_custom   BOOLEAN      DEFAULT FALSE
);

-- DIET ENTRIES 
-- This table logs each food item consumed by users, allowing for tracking daily intake and nutrition
CREATE TABLE diet_entries (
  id           SERIAL       PRIMARY KEY,
  user_id      INTEGER      NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  food_item_id INTEGER      REFERENCES food_items(id) ON DELETE SET NULL,
  food_name    VARCHAR(100) NOT NULL,
  meal_type    VARCHAR(20)  NOT NULL CHECK (meal_type IN ('breakfast', 'lunch', 'dinner', 'snack')),
  calories     INTEGER      NOT NULL,
  quantity     NUMERIC(6,2) NOT NULL DEFAULT 1,
  logged_at    TIMESTAMP    DEFAULT NOW()
);

-- GOALS
-- This table allows users to set and track fitness goals, with fields for target values, progress tracking, and deadlines
CREATE TABLE goals (
  id            SERIAL       PRIMARY KEY,
  user_id       INTEGER      NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  goal_type     VARCHAR(50)  NOT NULL,
  description   TEXT,
  target_value  NUMERIC(8,2) NOT NULL,
  current_value NUMERIC(8,2) DEFAULT 0,
  target_date   DATE         NOT NULL,
  is_met        BOOLEAN      DEFAULT FALSE,
  created_at    TIMESTAMP    DEFAULT NOW()
);

-- GROUPS
-- This table allows users to create and join groups for social interaction, sharing workout routines, and posting within a community
CREATE TABLE groups (
  id          SERIAL       PRIMARY KEY,
  name        VARCHAR(100) UNIQUE NOT NULL,
  created_by  INTEGER      NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  invite_code VARCHAR(12)  UNIQUE NOT NULL,
  created_at  TIMESTAMP    DEFAULT NOW()
);

-- GROUP MEMBERS
-- This table manages the relationship between users and groups
CREATE TABLE group_members (
  group_id   INTEGER   NOT NULL REFERENCES groups(id) ON DELETE CASCADE,
  user_id    INTEGER   NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  joined_at  TIMESTAMP DEFAULT NOW(),
  PRIMARY KEY (group_id, user_id)
);

-- EXERCISE LIBRARY
-- This table serves as a master list of exercises that can be used in workout routines and logged in exercise entries with fields
CREATE TABLE exercise_library (
  id           SERIAL       PRIMARY KEY,
  name         VARCHAR(100) NOT NULL UNIQUE,
  muscle_group VARCHAR(50)  NOT NULL,
  equipment    VARCHAR(100),
  instructions TEXT,
  image_url    VARCHAR(255),
  difficulty   VARCHAR(20)  DEFAULT 'intermediate' CHECK (difficulty IN ('beginner', 'intermediate', 'advanced')),
  is_compound  BOOLEAN      DEFAULT TRUE,
  created_at   TIMESTAMP    DEFAULT NOW()
);

-- WORKOUT ROUTINES
-- This table allows users to create and manage their own workout routines
CREATE TABLE workout_routines (
  id              SERIAL       PRIMARY KEY,
  user_id         INTEGER      REFERENCES users(id) ON DELETE CASCADE,
  name            VARCHAR(100) NOT NULL,
  description     TEXT,
  difficulty      VARCHAR(20)  DEFAULT 'intermediate' CHECK (difficulty IN ('beginner', 'intermediate', 'advanced')),
  estimated_time  INTEGER,
  is_public       BOOLEAN      DEFAULT FALSE,
  created_at      TIMESTAMP    DEFAULT NOW(),
  updated_at      TIMESTAMP    DEFAULT NOW()
);

-- ROUTINE EXERCISES
-- This table manages the exercises included in each workout routine
CREATE TABLE routine_exercises (
  id              SERIAL  PRIMARY KEY,
  routine_id      INTEGER NOT NULL REFERENCES workout_routines(id) ON DELETE CASCADE,
  exercise_id     INTEGER REFERENCES exercise_library(id) ON DELETE SET NULL,
  custom_exercise VARCHAR(100),
  sets            INTEGER NOT NULL,
  reps            VARCHAR(20) NOT NULL,
  rest_seconds    INTEGER DEFAULT 90,
  notes           TEXT,
  order_position  INTEGER NOT NULL,
  UNIQUE(routine_id, order_position)
);

-- PERSONAL RECORDS
-- This table tracks users personal records for exercises - (weight, reps, volume, one rep max) 
CREATE TABLE personal_records (
  id              SERIAL       PRIMARY KEY,
  user_id         INTEGER      REFERENCES users(id) ON DELETE CASCADE,
  exercise_id     INTEGER      REFERENCES exercise_library(id) ON DELETE SET NULL,
  custom_exercise VARCHAR(100),
  record_type     VARCHAR(20)  NOT NULL CHECK (record_type IN ('weight', 'reps', 'volume', 'one_rep_max')),
  value           NUMERIC(8,2) NOT NULL,
  achieved_at     TIMESTAMP    NOT NULL,
  exercise_entry_id INTEGER    REFERENCES exercise_entries(id) ON DELETE SET NULL,
  created_at      TIMESTAMP    DEFAULT NOW(),
  UNIQUE(user_id, exercise_id, custom_exercise, record_type)
);

-- SOCIAL POSTS
-- This table allows users to create social posts to share workout updates and achievements within groups
CREATE TABLE social_posts (
  id           SERIAL       PRIMARY KEY,
  user_id      INTEGER      REFERENCES users(id) ON DELETE CASCADE,
  content      TEXT         NOT NULL,
  image_url    VARCHAR(255),
  workout_data JSONB,
  is_public    BOOLEAN      DEFAULT TRUE,
  group_id     INTEGER      REFERENCES groups(id) ON DELETE CASCADE,
  created_at   TIMESTAMP    DEFAULT NOW(),
  updated_at   TIMESTAMP    DEFAULT NOW()
);

-- POST LIKES
-- This table manages the likes on social posts, allowing users to like and unlike posts while ensuring they can only like a post once
CREATE TABLE post_likes (
  id         SERIAL  PRIMARY KEY,
  user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  post_id    INTEGER NOT NULL REFERENCES social_posts(id) ON DELETE CASCADE,
  created_at TIMESTAMP DEFAULT NOW(),
  UNIQUE(user_id, post_id)
);

-- POST COMMENTS
-- This table manages comments on social posts
CREATE TABLE post_comments (
  id         SERIAL  PRIMARY KEY,
  user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  post_id    INTEGER NOT NULL REFERENCES social_posts(id) ON DELETE CASCADE,
  content    TEXT    NOT NULL,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

-- USER FOLLOWS
-- This table manages the follower/following relationships between users
CREATE TABLE user_follows (
  id           SERIAL  PRIMARY KEY,
  follower_id  INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  following_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at   TIMESTAMP DEFAULT NOW(),
  CHECK (follower_id != following_id),
  UNIQUE(follower_id, following_id)
);

-- INDEXES FOR PERFORMANCE
-- These indexes are designed to optimise common queries, such as fetching a user's workout history, retrieving exercises by muscle group etc
CREATE INDEX IF NOT EXISTS idx_exercise_library_equipment ON exercise_library(equipment);
CREATE INDEX IF NOT EXISTS idx_workout_routines_user_id ON workout_routines(user_id);
CREATE INDEX IF NOT EXISTS idx_workout_routines_public ON workout_routines(is_public) WHERE is_public = true;
CREATE INDEX IF NOT EXISTS idx_personal_records_user_exercise ON personal_records(user_id, exercise_id);
CREATE INDEX IF NOT EXISTS idx_social_posts_user_id ON social_posts(user_id);
CREATE INDEX IF NOT EXISTS idx_social_posts_public ON social_posts(is_public) WHERE is_public = true;
CREATE INDEX IF NOT EXISTS idx_social_posts_created_at ON social_posts(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_social_posts_group_id ON social_posts(group_id) WHERE group_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_post_comments_post_id ON post_comments(post_id);
CREATE INDEX IF NOT EXISTS idx_user_follows_follower ON user_follows(follower_id);
CREATE INDEX IF NOT EXISTS idx_user_follows_following ON user_follows(following_id);

-- --------------------------------------------------------------------
-- SEED DATA - Pre-load common food items
-- ---------------------------------------------------------------------
-- This seed data includes a variety of common foods with their nutritional information
INSERT INTO food_items (name, calories, protein_g, carbs_g, fat_g, fibre_g, is_custom) VALUES
  ('Banana (medium)', 105, 1.3, 27.0, 0.4, 3.1, FALSE),
  ('Apple (medium)', 95, 0.5, 25.0, 0.3, 4.4, FALSE),
  ('Pear (medium)', 100, 0.6, 27.0, 0.2, 5.5, FALSE),
  ('Plum (medium)', 30, 0.4, 7.0, 0.1, 1.4, FALSE),
  ('Grapes (100g)', 69, 0.7, 18.0, 0.2, 0.9, FALSE),
  ('Orange (medium)', 62, 1.2, 15.4, 0.2, 3.1, FALSE),
  ('Strawberries (100g)', 32, 0.7, 7.7, 0.3, 2.0, FALSE),
  ('Blueberries (100g)', 57, 0.7, 14.5, 0.3, 2.4, FALSE),
  ('Broccoli (100g)', 34, 2.8, 7.0, 0.4, 2.6, FALSE),
  ('Cauliflower (100g)', 25, 2.0, 5.0, 0.3, 2.0, FALSE),
  ('Bell Pepper (medium)', 24, 1.0, 6.0, 0.2, 2.0, FALSE),
  ('Zucchini (100g)', 17, 1.2, 3.1, 0.3, 1.0, FALSE),
  ('Asparagus (100g)', 20, 2.2, 3.9, 0.1, 2.1, FALSE),
  ('Green Beans (100g)', 31, 1.8, 7.0, 0.2, 3.4, FALSE),
  ('Peas (100g)', 81, 5.4, 14.0, 0.4, 5.1, FALSE),
  ('Kale (100g)', 49, 4.3, 9.0, 0.9, 3.6, FALSE),
  ('Spinach (100g)', 23, 2.9, 3.6, 0.4, 2.2, FALSE),
  ('Sweet Potato (medium)', 112, 2.0, 26.0, 0.1, 3.8, FALSE),
  ('Carrot (medium)', 25, 0.6, 6.0, 0.1, 1.7, FALSE),
  ('Tomato (medium)', 22, 1.1, 4.8, 0.2, 1.5, FALSE),
  ('Chicken Breast (100g)', 165, 31.0, 0.0, 3.6, 0.0, FALSE),
  ('Chicken Thigh (100g)', 209, 25.0, 0.0, 11.0, 0.0, FALSE),
  ('Ground Beef (100g)', 250, 26.0, 0.0, 15.0, 0.0, FALSE),
  ('Pork Chop (100g)', 231, 25.0, 0.0, 14.0, 0.0, FALSE),
  ('Turkey Breast (100g)', 135, 29.0, 0.0, 1.0, 0.0, FALSE),
  ('Salami (100g)', 336, 22.0, 1.0, 28.0, 0.0, FALSE),
  ('Salmon (100g)', 208, 22.0, 0.0, 13.0, 0.0, FALSE),
  ('Cod (100g)', 82, 18.0, 0.0, 1.0, 0.0, FALSE),
  ('Shrimp (100g)', 99, 24.0, 0.0, 0.3, 0.0, FALSE),
  ('Tilapia (100g)', 96, 20.0, 0.0, 2.0, 0.0, FALSE),
  ('Trout (100g)', 148, 20.0, 0.0, 7.0, 0.0, FALSE),
  ('Tuna (canned, 100g)', 128, 29.0, 0.0, 1.0, 0.0, FALSE),
  ('Egg (large)', 78, 6.3, 0.6, 5.3, 0.0, FALSE),
  ('Greek Yogurt (150g)', 130, 12.0, 8.0, 5.0, 0.0, FALSE),
  ('Cottage Cheese (100g)', 98, 11.0, 3.4, 4.3, 0.0, FALSE),
  ('Milk (whole, 200ml)', 122, 6.1, 9.0, 6.5, 0.0, FALSE),
  ('Milk (skim, 200ml)', 83, 7.0, 10.0, 0.2, 0.0, FALSE),
  ('Yogurt (100g)', 59, 10.0, 3.6, 0.4, 0.0, FALSE),
  ('Cheese (100g)', 402, 25.0, 1.3, 33.0, 0.0, FALSE),
  ('Tofu (firm, 100g)', 76, 8.1, 1.9, 4.8, 0.3, FALSE),
  ('Lentils (cooked, 100g)', 116, 9.0, 20.0, 0.4, 7.9, FALSE),
  ('Chickpeas (cooked, 100g)', 164, 7.6, 27.0, 2.6, 7.6, FALSE),
  ('Black Beans (cooked, 100g)', 132, 8.9, 23.0, 0.5, 8.7, FALSE),
  ('Kidney Beans (cooked, 100g)', 127, 8.7, 22.0, 0.5, 6.4, FALSE),
  ('Quinoa (cooked, 100g)', 120, 4.1, 21.0, 1.9, 2.8, FALSE),
  ('White Rice (cooked, 100g)', 130, 2.7, 28.0, 0.3, 0.4, FALSE),
  ('Brown Rice (cooked, 100g)', 111, 2.6, 23.0, 0.9, 1.8, FALSE),
  ('Whole Wheat Pasta (cooked, 100g)', 157, 5.8, 31.0, 0.8, 6.3, FALSE),
  ('Whole Wheat Bread (slice)', 81, 3.6, 13.0, 1.0, 2.0, FALSE),
  ('Cheddar Cheese (30g)', 123, 7.0, 0.4, 10.0, 0.0, FALSE),
  ('Almonds (30g)', 173, 6.0, 6.0, 15.0, 3.5, FALSE),
  ('Peanut Butter (2 tbsp)', 188, 7.0, 6.0, 16.0, 2.0, FALSE),
  ('Avocado (half)', 120, 1.5, 6.0, 11.0, 5.0, FALSE),
  ('Olive Oil (1 tbsp)', 119, 0.0, 0.0, 13.5, 0.0, FALSE),
  ('Water (250ml)', 0, 0.0, 0.0, 0.0, 0.0, FALSE),
  ('Black Coffee (250ml)', 2, 0.3, 0.0, 0.0, 0.0, FALSE),
  ('Green Tea (250ml)', 2, 0.3, 0.0, 0.0, 0.0, FALSE),
  ('Orange Juice (250ml)', 110, 2.0, 26.0, 0.5, 0.5, FALSE),
  ('Protein Shake (30g powder)', 120, 24.0, 3.0, 1.5, 0.0, FALSE),
  ('Granola Bar', 150, 4.0, 20.0, 7.0, 2.0, FALSE),
  ('Energy Drink (250ml)', 110, 0.0, 28.0, 0.0, 0.0, FALSE),
  ('Fufu (100g)', 330, 1.0, 80.0, 0.5, 1.0, FALSE),
  ('Jollof Rice (100g)', 150, 3.0, 25.0, 5.0, 1.0, FALSE),
  ('Egusi Soup (100g)', 200, 10.0, 5.0, 15.0, 2.0, FALSE),
  ('Pounded Yam (100g)', 350, 2.0, 85.0, 0.5, 1.0, FALSE),
  ('Suya (100g)', 250, 20.0, 5.0, 15.0, 1.0, FALSE),
  ('Akara (100g)', 150, 8.0, 20.0, 5.0, 2.0, FALSE),
  ('Omutuo (100g)', 300, 5.0, 70.0, 0.5, 1.0, FALSE),
  ('Waakye (100g)', 180, 4.0, 30.0, 5.0, 1.0, FALSE),
  ('Kelewele (100g)', 250, 2.0, 30.0, 15.0, 3.0, FALSE),
  ('Banku (100g)', 320, 3.0, 75.0, 0.5, 1.0, FALSE),
  ('Kenkey (100g)', 300, 2.0, 70.0, 0.5, 1.0, FALSE),
  ('Gari (100g)', 360, 1.0, 90.0, 0.5, 1.0, FALSE),
  ('Fried Plantains (100g)', 150, 1.0, 35.0, 5.0, 2.0, FALSE),
  ('watermelon (100g)', 30, 0.6, 8.0, 0.2, 0.4, FALSE),
  ('Pineapple (100g)', 50, 0.5, 13.0, 0.1, 1.4, FALSE),
  ('Mango (100g)', 60, 0.8, 15.0, 0.2, 1.6, FALSE),
  ('Papaya (100g)', 43, 0.5, 11.0, 0.1, 1.7, FALSE),
  ('Coconut Water (250ml)', 45, 0.5, 11.0, 0.2, 2.6, FALSE);


-- --------------------------------------------------------------------
-- SEED DATA FOR EXERCISE LIBRARY
-- ---------------------------------------------------------------------
-- This seed data includes a variety of common exercises with their muscle group, equipment needed, instructions, and difficulty level
INSERT INTO exercise_library (name, muscle_group, equipment, instructions, difficulty, is_compound) VALUES
  ('Bench Press', 'Chest', 'Barbell', 'Lie on bench, grip bar shoulder-width, lower to chest, press up explosively', 'intermediate', true),
  ('Squat', 'Legs', 'Barbell', 'Stand with bar on shoulders, feet shoulder-width, lower until thighs parallel, drive up', 'intermediate', true),
  ('Deadlift', 'Back', 'Barbell', 'Stand over bar, grip shoulder-width, keep back straight, lift by driving hips forward', 'advanced', true),
  ('Overhead Press', 'Shoulders', 'Barbell', 'Stand with bar at shoulder height, press overhead until arms extended', 'intermediate', true),
  ('Bent-over Row', 'Back', 'Barbell', 'Hinge at hips, grip bar shoulder-width, pull to lower chest, squeeze shoulder blades', 'intermediate', true),
  ('Pull-ups', 'Back', 'Bodyweight', 'Hang from bar with overhand grip, pull up until chin over bar, lower controlled', 'intermediate', true),
  ('Lat Pulldowns', 'Back', 'Machine', 'Sit at machine, grip bar shoulder-width, pull down to chest', 'beginner', false),
  ('Chest Flyes', 'Chest', 'Dumbbell', 'Lie on bench, arms spread, bring dumbbells together in arc', 'beginner', false),
  ('Dumbbell Curls', 'Arms', 'Dumbbell', 'Stand with dumbbells, curl up to shoulders, lower controlled', 'beginner', false),
  ('Tricep Dips', 'Arms', 'Bodyweight', 'Support on parallel bars, lower until shoulders below elbows, press back up', 'intermediate', false),
  ('Lunges', 'Legs', 'Bodyweight', 'Step forward into lunge, lower until both knees 90 degrees, push back', 'beginner', false),
  ('Leg Press', 'Legs', 'Machine', 'Sit in machine, place feet on platform, push away until legs extended', 'beginner', true),
  ('Leg Curls', 'Legs', 'Machine', 'Lie on machine, curl legs up against resistance', 'beginner', false),
  ('Plank', 'Core', 'Bodyweight', 'Hold forearm plank position, keep body straight, engage core muscles', 'beginner', false),
  ('Crunches', 'Core', 'Bodyweight', 'Lie on back, hands behind head, curl upper body up', 'beginner', false),
  ('Running', 'Cardio', 'None', 'Steady pace cardio running on treadmill or track', 'beginner', false),
  ('Cycling', 'Cardio', 'Bike', 'Ride stationary or outdoor bike at steady pace', 'beginner', false),
  ('Swimming', 'Cardio', 'Pool', 'Full body cardio exercise in water', 'beginner', false),
  ('Rowing', 'Cardio', 'Rowing Machine', 'Full body cardio exercise on rowing machine', 'intermediate', true),
  ('Jump Rope', 'Cardio', 'Rope', 'High intensity cardio with rope', 'intermediate', false),
  ('Burpees', 'Cardio', 'Bodyweight', 'Full body cardio exercise with squat, jump, and push-up', 'advanced', true),
  ('Kettlebell Swings', 'Full Body', 'Kettlebell', 'Swing kettlebell between legs and up to shoulder height', 'intermediate', true),
  ('Box Jumps', 'Legs/Cardio', 'Box', 'Jump explosively onto box, step down controlled', 'advanced', true),
  ('Mountain Climbers', 'Core/Cardio', 'Bodyweight', 'In plank position, alternate driving knees to chest quickly', 'intermediate', false),
  ('Russian Twists', 'Core', 'Bodyweight or Medicine Ball', 'Sit with feet off ground, twist torso side to side', 'beginner', false),
  ('Leg Raises', 'Core', 'Bodyweight', 'Lie on back, lift legs to 90 degrees, lower controlled', 'beginner', false),
  ('Glute Bridges', 'Glutes', 'Bodyweight', 'Lie on back, feet flat, lift hips by squeezing glutes', 'beginner', false),
  ('Hip Thrusts', 'Glutes', 'Barbell or Bodyweight', 'Sit with upper back on bench, thrust hips upward against resistance', 'intermediate', true),
  ('Face Pulls', 'Shoulders', 'Cable Machine', 'Pull cable towards face with rope attachment, elbows high', 'intermediate', false),
  ('Dumbbell Shoulder Press', 'Shoulders', 'Dumbbells', 'Press dumbbells overhead from shoulder height', 'beginner', true),
  ('Cable Tricep Pushdowns', 'Arms', 'Cable Machine', 'Push cable down to straighten arms, keep elbows stationary', 'beginner', false),
  ('Hammer Curls', 'Arms', 'Dumbbells', 'Curl dumbbells with neutral grip (palms facing each other)', 'beginner', false),
  ('Seated Row', 'Back', 'Machine', 'Sit at machine, grip handles, pull towards torso while squeezing shoulder blades', 'beginner', true),
  ('Incline Bench Press', 'Chest', 'Barbell or Dumbbells', 'Lie on incline bench, press weight up from chest', 'intermediate', true),
  ('Decline Bench Press', 'Chest', 'Barbell or Dumbbells', 'Lie on decline bench, press weight up from chest', 'intermediate', true),
  ('Cable Bicep Curls', 'Arms', 'Cable Machine', 'Curl cable towards shoulders, keep elbows stationary', 'beginner', false),
  ('Tricep Kickbacks', 'Arms', 'Dumbbells', 'Hinge at hips, extend arms back with dumbbells', 'beginner', false),
  ('Leg Extensions', 'Legs', 'Machine', 'Sit in machine, extend legs against resistance', 'beginner', false),
  ('Calf Raises', 'Calves', 'Bodyweight or Machine', 'Raise heels off ground, squeeze calves at top', 'beginner', false);

-- --------------------------------------------------------------------
-- SEED DATA FOR PUBLIC WORKOUT ROUTINES
-- --------------------------------------------------------------------
-- This seed data includes a variety of workout routines with different focuses and difficulty levels
INSERT INTO workout_routines (name, description, difficulty, estimated_time, is_public, user_id) VALUES
  ('Beginner Full Body', 'Perfect for beginners - focuses on compound movements with light weights', 'beginner', 45, true, NULL),
  ('Upper Body Power', 'Chest, back, and shoulders focus. Great for building upper body strength', 'intermediate', 60, true, NULL),
  ('Lower Body Strength', 'Leg day focused on building power and muscle in quads, hamstrings, and glutes', 'intermediate', 55, true, NULL),
  ('Cardio Blast', '30-minute high-intensity cardio workout for time-crunched athletes', 'intermediate', 30, true, NULL),
  ('Core & Stability', 'Complete core strengthening routine with stability focus', 'beginner', 25, true, NULL),
  ('Full Body Strength', 'Advanced full body routine for building strength and muscle', 'advanced', 75, true, NULL),
  ('HIIT Circuit', 'High-intensity interval training circuit for fat loss and conditioning', 'advanced', 40, true, NULL),
  ('Bodyweight Basics', 'Beginner routine using only bodyweight exercises for strength and mobility', 'beginner', 30, true, NULL),
  ('Strength & Conditioning', 'Balanced routine combining strength training and conditioning work', 'intermediate', 60, true, NULL),
  ('Powerlifting Focus', 'Advanced routine focused on improving squat, bench press, and deadlift', 'advanced', 90, true, NULL),
  ('Endurance Builder', 'Cardio-focused routine designed to build endurance and stamina', 'intermediate', 45, true, NULL);

-- --------------------------------------------------------------------
-- SEED DATA FOR USERS
-- ---------------------------------------------------------------------
-- This seed data includes a variety of common exercises with their muscle group, equipment needed, instructions, and difficulty level
INSERT INTO users (username, real_name, email, password, salt) VALUES 
('Temi', 'Temi', 'temi@email.com', '4d21ed36dabddf4ecd18f7d3a7991a98d2cbbd4caa578bb14ea264a30b73cef5f210b9513b9516daee808a933fafd6a452e1dccf3030570d3ae48e9d52b65db2', 'fc1b9c4ba009f81850ac959e782a18b9'),
('Alex', 'Alex', 'alex@email.com', '0da1b17268b07b2b2ca202459de6308471317f69028c2de30b612c475f3f579c7f24f8aef7277d9e592d557067c0cf74471d8d830f49c1a438238866e20ffb8a', '63d84954a3e059a6e7d3076c2bcee6b3'),
('Tom', 'Tom', 'tom@email.com', '8be14d5c1bf0e18d0271dd100453a54cc3cc09cabcfa8f4e5c97e1d14ff1f7900ead2f2e5b49576d439e3af89fe57cbdd3bc6074402bee518800038a82ded442', 'bc93dd48314697f3b97928c92b248af0');

-- Add exercises to the Beginner Full Body routine
INSERT INTO routine_exercises (routine_id, exercise_id, sets, reps, rest_seconds, notes, order_position) 
SELECT (SELECT id FROM workout_routines WHERE name = 'Beginner Full Body'), 
       id, 3, 
       CASE 
         WHEN name = 'Bench Press' THEN '10'
         WHEN name = 'Squat' THEN '12'
         WHEN name = 'Bent-over Row' THEN '10'
         WHEN name = 'Plank' THEN '30 seconds'
       END,
       90, 'Use moderate weight, focus on form', 
       CASE name
         WHEN 'Bench Press' THEN 1
         WHEN 'Squat' THEN 2
         WHEN 'Bent-over Row' THEN 3
         WHEN 'Plank' THEN 4
       END
FROM exercise_library 
WHERE name IN ('Bench Press', 'Squat', 'Bent-over Row', 'Plank')
ON CONFLICT DO NOTHING;

-- Add exercises to Upper Body Power routine
INSERT INTO routine_exercises (routine_id, exercise_id, sets, reps, rest_seconds, notes, order_position) 
SELECT (SELECT id FROM workout_routines WHERE name = 'Upper Body Power'), 
       id, 
       CASE WHEN name = 'Bench Press' THEN 4 WHEN name = 'Bent-over Row' THEN 4 ELSE 3 END,
       CASE 
         WHEN name = 'Bench Press' THEN '8'
         WHEN name = 'Bent-over Row' THEN '8'
         WHEN name = 'Overhead Press' THEN '10'
         WHEN name = 'Pull-ups' THEN '6'
       END,
       CASE WHEN name IN ('Bench Press', 'Bent-over Row') THEN 120 ELSE 90 END,
       'Progressive overload - increase weight when ready',
       CASE name
         WHEN 'Bench Press' THEN 1
         WHEN 'Bent-over Row' THEN 2
         WHEN 'Overhead Press' THEN 3
         WHEN 'Pull-ups' THEN 4
       END
FROM exercise_library 
WHERE name IN ('Bench Press', 'Bent-over Row', 'Overhead Press', 'Pull-ups')
ON CONFLICT DO NOTHING;

-- Add exercises to Lower Body Strength routine
INSERT INTO routine_exercises (routine_id, exercise_id, sets, reps, rest_seconds, notes, order_position) 
SELECT (SELECT id FROM workout_routines WHERE name = 'Lower Body Strength'), 
       id, 
       CASE WHEN name IN ('Squat', 'Deadlift') THEN 4 ELSE 3 END,
       CASE 
         WHEN name = 'Squat' THEN '6'
         WHEN name = 'Deadlift' THEN '6'
         WHEN name = 'Lunges' THEN '10'
       END,
       CASE WHEN name IN ('Squat', 'Deadlift') THEN 150 ELSE 90 END,
       'Heavy compound movements - warm up properly',
       CASE name
         WHEN 'Squat' THEN 1
         WHEN 'Deadlift' THEN 2
         WHEN 'Lunges' THEN 3
       END
FROM exercise_library 
WHERE name IN ('Squat', 'Deadlift', 'Lunges')
ON CONFLICT DO NOTHING;

-- Add exercises to Cardio Blast routine
INSERT INTO routine_exercises (routine_id, exercise_id, sets, reps, rest_seconds, notes, order_position) 
SELECT (SELECT id FROM workout_routines WHERE name = 'Cardio Blast'), 
       id, 1,
       CASE 
         WHEN name = 'Running' THEN '20 minutes'
         WHEN name = 'Cycling' THEN '15 minutes'
         WHEN name = 'Jump Rope' THEN '10 minutes'
       END,
       60,
       'Complete this circuit 1-2 times',
       CASE name
         WHEN 'Running' THEN 1
         WHEN 'Cycling' THEN 2
         WHEN 'Jump Rope' THEN 3
       END
FROM exercise_library 
WHERE name IN ('Running', 'Cycling', 'Jump Rope')
ON CONFLICT DO NOTHING;

-- Add exercises to Core and Stability routine
INSERT INTO routine_exercises (routine_id, exercise_id, sets, reps, rest_seconds, notes, order_position) 
SELECT (SELECT id FROM workout_routines WHERE name = 'Core & Stability'), 
       id, 3,
       CASE 
         WHEN name = 'Plank' THEN '30-60 seconds'
         WHEN name = 'Crunches' THEN '20'
       END,
       60,
       'Focus on controlled movement and breathing',
       CASE name
         WHEN 'Plank' THEN 1
         WHEN 'Crunches' THEN 2
       END
FROM exercise_library 
WHERE name IN ('Plank', 'Crunches')
ON CONFLICT DO NOTHING;

-- Add exercises to Full Body Strength routine
INSERT INTO routine_exercises (routine_id, exercise_id, sets, reps, rest_seconds, notes, order_position) 
SELECT (SELECT id FROM workout_routines WHERE name = 'Full Body Strength'), 
       id, 4,
       CASE 
         WHEN name = 'Bench Press' THEN '5'
         WHEN name = 'Squat' THEN '5'
         WHEN name = 'Deadlift' THEN '5'
         WHEN name = 'Overhead Press' THEN '8'
         WHEN name = 'Bent-over Row' THEN '8'
       END,
       120,
       'Focus on heavy compound lifts with proper form',
       CASE name
         WHEN 'Bench Press' THEN 1
         WHEN 'Squat' THEN 2
         WHEN 'Deadlift' THEN 3
         WHEN 'Overhead Press' THEN 4
         WHEN 'Bent-over Row' THEN 5
       END
FROM exercise_library 
WHERE name IN ('Bench Press', 'Squat', 'Deadlift', 'Overhead Press', 'Bent-over Row')
ON CONFLICT DO NOTHING;

-- Add exercises to HIIT Circuit routine
INSERT INTO routine_exercises (routine_id, exercise_id, sets, reps, rest_seconds, notes, order_position) 
SELECT (SELECT id FROM workout_routines WHERE name = 'HIIT Circuit'), 
       id, 1,
       CASE 
         WHEN name = 'Jump Rope' THEN '1 minute'
         WHEN name = 'Burpees' THEN '15'
         WHEN name = 'Mountain Climbers' THEN '30 seconds'
       END,
       30,
       'Complete this circuit 3-4 times for maximum fat burn',
       CASE name
         WHEN 'Jump Rope' THEN 1
         WHEN 'Burpees' THEN 2
         WHEN 'Mountain Climbers' THEN 3
       END
FROM exercise_library 
WHERE name IN ('Jump Rope', 'Burpees', 'Mountain Climbers')
ON CONFLICT DO NOTHING;

-- Add exercises to Bodyweight Basics routine
INSERT INTO routine_exercises (routine_id, exercise_id, sets, reps, rest_seconds, notes, order_position) 
SELECT (SELECT id FROM workout_routines WHERE name = 'Bodyweight Basics'), 
       id, 3,
       CASE 
         WHEN name = 'Push-ups' THEN '10-15'
         WHEN name = 'Bodyweight Squats' THEN '15-20'
         WHEN name = 'Glute Bridges' THEN '15'
         WHEN name = 'Plank' THEN '30 seconds'
       END,
       60,
       'Great for beginners or when you have no equipment',
       CASE name
         WHEN 'Push-ups' THEN 1
         WHEN 'Bodyweight Squats' THEN 2
         WHEN 'Glute Bridges' THEN 3
         WHEN 'Plank' THEN 4
       END
FROM exercise_library 
WHERE name IN ('Push-ups', 'Bodyweight Squats', 'Glute Bridges', 'Plank')
ON CONFLICT DO NOTHING;

-- Add exercises to Strength and Conditioning routine
INSERT INTO routine_exercises (routine_id, exercise_id, sets, reps, rest_seconds, notes, order_position) 
SELECT (SELECT id FROM workout_routines WHERE name = 'Strength & Conditioning'), 
       id,
       CASE 
         WHEN name IN ('Bench Press', 'Squat', 'Deadlift') THEN 4
         ELSE 3 END,
       CASE 
         WHEN name = 'Bench Press' THEN '5'
         WHEN name = 'Squat' THEN '5'
         WHEN name = 'Deadlift' THEN '5'
         WHEN name = 'Overhead Press' THEN '8'
         WHEN name = 'Rowing' THEN '500m'
       END,
       CASE WHEN name IN ('Bench Press', 'Squat', 'Deadlift') THEN 120 ELSE 90 END,
       'Combine strength training with conditioning for overall fitness',
       CASE name
         WHEN 'Bench Press' THEN 1
         WHEN 'Squat' THEN 2
         WHEN 'Deadlift' THEN 3
         WHEN 'Overhead Press' THEN 4
         WHEN 'Rowing' THEN 5
       END
FROM exercise_library 
WHERE name IN ('Bench Press', 'Squat', 'Deadlift', 'Overhead Press', 'Rowing')
ON CONFLICT DO NOTHING;

-- Add exercises to Powerlifting Focus routine
INSERT INTO routine_exercises (routine_id, exercise_id, sets, reps, rest_seconds, notes, order_position) 
SELECT (SELECT id FROM workout_routines WHERE name = 'Powerlifting Focus'), 
       id, 5,
       CASE 
         WHEN name = 'Bench Press' THEN '5'
         WHEN name = 'Squat' THEN '5'
         WHEN name = 'Deadlift' THEN '5'
       END,
       180,
       'Focus on improving your squat, bench press, and deadlift with heavy weights and long rest periods',
       CASE name
         WHEN 'Bench Press' THEN 1
         WHEN 'Squat' THEN 2
         WHEN 'Deadlift' THEN 3
       END
FROM exercise_library 
WHERE name IN ('Bench Press', 'Squat', 'Deadlift')
ON CONFLICT DO NOTHING;

-- Add exercises to Endurance Builder routine
INSERT INTO routine_exercises (routine_id, exercise_id, sets, reps, rest_seconds, notes, order_position) 
SELECT (SELECT id FROM workout_routines WHERE name = 'Endurance Builder'), 
       id, 1,
       CASE 
         WHEN name = 'Running' THEN '30 minutes'
         WHEN name = 'Cycling' THEN '30 minutes'
         WHEN name = 'Swimming' THEN '30 minutes'
       END,
       60,
       'Steady-state cardio to build endurance and stamina',
       CASE name
         WHEN 'Running' THEN 1
         WHEN 'Cycling' THEN 2
         WHEN 'Swimming' THEN 3
       END
FROM exercise_library 
WHERE name IN ('Running', 'Cycling', 'Swimming')
ON CONFLICT DO NOTHING;


SELECT 'Database schema created successfully!' as status;
