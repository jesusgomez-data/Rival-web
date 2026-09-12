-- Migration: 20260816_fitness_identity_profile.sql
-- Description: Adds tables and columns for the Athlete Fitness Identity (Passports, PRs, Competitions, Visited Gyms, Linked Professionals)

-- 1. Extend profiles table with Sports Modalities, Level, Primary Discipline
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='profiles' AND column_name='sports_modalities') THEN
        ALTER TABLE public.profiles ADD COLUMN sports_modalities TEXT[] DEFAULT ARRAY['Fitness'];
    END IF;
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='profiles' AND column_name='athlete_level') THEN
        ALTER TABLE public.profiles ADD COLUMN athlete_level TEXT DEFAULT 'Rx';
    END IF;
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='profiles' AND column_name='primary_discipline') THEN
        ALTER TABLE public.profiles ADD COLUMN primary_discipline TEXT DEFAULT 'Functional Training';
    END IF;
END $$;

-- 2. Structured Athlete Personal Records (PRs) Table
CREATE TABLE IF NOT EXISTS public.athlete_personal_records (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    category TEXT NOT NULL CHECK (category IN ('endurance', 'olympic_lifting', 'powerlifting', 'functional', 'hyrox', 'benchmark_wod')),
    exercise_name TEXT NOT NULL,
    numeric_value NUMERIC,
    unit TEXT DEFAULT 'kg',
    formatted_value TEXT NOT NULL,
    is_verified BOOLEAN DEFAULT FALSE,
    proof_url TEXT,
    workout_id UUID,
    competition_result_id UUID,
    achieved_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 3. Official Athlete Competition Results Table
CREATE TABLE IF NOT EXISTS public.athlete_competition_results (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    competition_id UUID,
    event_name TEXT NOT NULL,
    division TEXT,
    finish_time_seconds NUMERIC,
    formatted_result TEXT NOT NULL,
    overall_rank INT,
    category_rank INT,
    total_participants INT,
    certificate_url TEXT,
    event_date DATE DEFAULT CURRENT_DATE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 4. Visited Gyms & Box Passport Table
CREATE TABLE IF NOT EXISTS public.athlete_gym_stamps (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    organization_id UUID,
    gym_name TEXT NOT NULL,
    location TEXT,
    stamp_type TEXT DEFAULT 'visited' CHECK (stamp_type IN ('home_box', 'visited', 'seminar', 'guest')),
    visit_count INT DEFAULT 1,
    first_visited_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    last_visited_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 5. Linked Professionals (Coach, PT, Nutritionist, Physio) Table
CREATE TABLE IF NOT EXISTS public.athlete_professional_links (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    professional_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    role TEXT NOT NULL CHECK (role IN ('coach', 'personal_trainer', 'nutritionist', 'physiotherapist')),
    status TEXT DEFAULT 'active' CHECK (status IN ('active', 'pending', 'declined')),
    linked_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    CONSTRAINT unique_user_prof_role UNIQUE (user_id, professional_id, role)
);

-- Indices for rapid querying
CREATE INDEX IF NOT EXISTS idx_athlete_prs_user ON public.athlete_personal_records(user_id, category);
CREATE INDEX IF NOT EXISTS idx_athlete_comps_user ON public.athlete_competition_results(user_id, event_date DESC);
CREATE INDEX IF NOT EXISTS idx_athlete_gyms_user ON public.athlete_gym_stamps(user_id);
CREATE INDEX IF NOT EXISTS idx_athlete_pro_links_user ON public.athlete_professional_links(user_id);

-- Enable RLS
ALTER TABLE public.athlete_personal_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.athlete_competition_results ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.athlete_gym_stamps ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.athlete_professional_links ENABLE ROW LEVEL SECURITY;

-- Policies for athlete_personal_records
CREATE POLICY "Public read personal records" ON public.athlete_personal_records FOR SELECT USING (true);
CREATE POLICY "Users insert own personal records" ON public.athlete_personal_records FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users update own personal records" ON public.athlete_personal_records FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Users delete own personal records" ON public.athlete_personal_records FOR DELETE USING (auth.uid() = user_id);

-- Policies for athlete_competition_results
CREATE POLICY "Public read competition results" ON public.athlete_competition_results FOR SELECT USING (true);
CREATE POLICY "Users insert own competition results" ON public.athlete_competition_results FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users update own competition results" ON public.athlete_competition_results FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Users delete own competition results" ON public.athlete_competition_results FOR DELETE USING (auth.uid() = user_id);

-- Policies for athlete_gym_stamps
CREATE POLICY "Public read gym stamps" ON public.athlete_gym_stamps FOR SELECT USING (true);
CREATE POLICY "Users insert own gym stamps" ON public.athlete_gym_stamps FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users update own gym stamps" ON public.athlete_gym_stamps FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Users delete own gym stamps" ON public.athlete_gym_stamps FOR DELETE USING (auth.uid() = user_id);

-- Policies for athlete_professional_links
CREATE POLICY "Public read professional links" ON public.athlete_professional_links FOR SELECT USING (true);
CREATE POLICY "Users insert own professional links" ON public.athlete_professional_links FOR INSERT WITH CHECK (auth.uid() = user_id OR auth.uid() = professional_id);
CREATE POLICY "Users update own professional links" ON public.athlete_professional_links FOR UPDATE USING (auth.uid() = user_id OR auth.uid() = professional_id);
CREATE POLICY "Users delete own professional links" ON public.athlete_professional_links FOR DELETE USING (auth.uid() = user_id OR auth.uid() = professional_id);
