-- MOMENTUM guided training starter catalogue
-- Run once in Supabase SQL Editor. Templates are global, active, and read-only to signed-in users.
-- Each template is copied into the selected programme's owned training tables when applied.

INSERT INTO public.training_plan_templates (name, description, template_data, is_active)
VALUES
('Strength · Full Body · 3 Days', 'A balanced three-day full-body foundation with recovery between sessions.', '{
 "style":"strength","structure":"full_body","days_per_week":3,"experience":"beginner","equipment":"gym","session_minutes":45,
 "days":[
  {"name":"Full Body A","day_of_week":1,"session_type":"strength","duration_minutes":45,"exercises":[{"name":"Goblet squat","sets":3,"reps":"8–12","rest_seconds":90},{"name":"Dumbbell bench press","sets":3,"reps":"8–12","rest_seconds":90},{"name":"Lat pulldown","sets":3,"reps":"10–12","rest_seconds":75},{"name":"Romanian deadlift","sets":2,"reps":"10–12","rest_seconds":90},{"name":"Plank","sets":3,"duration_seconds":30,"rest_seconds":45}]},
  {"name":"Full Body B","day_of_week":3,"session_type":"strength","duration_minutes":45,"exercises":[{"name":"Leg press","sets":3,"reps":"10–12","rest_seconds":90},{"name":"Seated cable row","sets":3,"reps":"10–12","rest_seconds":75},{"name":"Dumbbell shoulder press","sets":2,"reps":"8–12","rest_seconds":75},{"name":"Hip thrust","sets":3,"reps":"10–12","rest_seconds":90},{"name":"Dead bug","sets":3,"reps":"10 each side","rest_seconds":45}]},
  {"name":"Full Body C","day_of_week":5,"session_type":"strength","duration_minutes":45,"exercises":[{"name":"Split squat","sets":3,"reps":"8 each side","rest_seconds":90},{"name":"Incline dumbbell press","sets":3,"reps":"8–12","rest_seconds":75},{"name":"Chest-supported row","sets":3,"reps":"10–12","rest_seconds":75},{"name":"Leg curl","sets":2,"reps":"12–15","rest_seconds":60},{"name":"Farmer carry","sets":3,"duration_seconds":30,"rest_seconds":45}]}
 ]}', true),
('Strength · Upper / Lower · 4 Days', 'Four sessions alternating upper- and lower-body strength with recovery days between blocks.', '{
 "style":"strength","structure":"upper_lower","days_per_week":4,"experience":"intermediate","equipment":"gym","session_minutes":60,
 "days":[
  {"name":"Upper A","day_of_week":1,"session_type":"strength","duration_minutes":60,"exercises":[{"name":"Bench press","sets":3,"reps":"6–10","rest_seconds":120},{"name":"Lat pulldown","sets":3,"reps":"8–12","rest_seconds":90},{"name":"Seated dumbbell shoulder press","sets":3,"reps":"8–10","rest_seconds":90},{"name":"Cable row","sets":3,"reps":"10–12","rest_seconds":75},{"name":"Triceps pressdown","sets":2,"reps":"12–15","rest_seconds":60}]},
  {"name":"Lower A","day_of_week":2,"session_type":"strength","duration_minutes":60,"exercises":[{"name":"Squat","sets":3,"reps":"6–10","rest_seconds":120},{"name":"Romanian deadlift","sets":3,"reps":"8–10","rest_seconds":120},{"name":"Leg press","sets":2,"reps":"10–12","rest_seconds":90},{"name":"Leg curl","sets":2,"reps":"12–15","rest_seconds":60},{"name":"Calf raise","sets":3,"reps":"12–15","rest_seconds":60}]},
  {"name":"Upper B","day_of_week":4,"session_type":"strength","duration_minutes":60,"exercises":[{"name":"Incline dumbbell press","sets":3,"reps":"8–12","rest_seconds":90},{"name":"Chest-supported row","sets":3,"reps":"8–12","rest_seconds":90},{"name":"Lateral raise","sets":3,"reps":"12–15","rest_seconds":60},{"name":"Assisted pull-up","sets":2,"reps":"8–10","rest_seconds":90},{"name":"Biceps curl","sets":2,"reps":"10–15","rest_seconds":60}]},
  {"name":"Lower B","day_of_week":5,"session_type":"strength","duration_minutes":60,"exercises":[{"name":"Trap-bar deadlift","sets":3,"reps":"5–8","rest_seconds":120},{"name":"Bulgarian split squat","sets":3,"reps":"8 each side","rest_seconds":90},{"name":"Hip thrust","sets":3,"reps":"8–12","rest_seconds":90},{"name":"Leg extension","sets":2,"reps":"12–15","rest_seconds":60},{"name":"Plank","sets":3,"duration_seconds":40,"rest_seconds":45}]}
 ]}', true),
('Strength · Push / Pull / Legs · 6 Days', 'A higher-frequency split for experienced lifters with planned recovery after each three-session block.', '{
 "style":"strength","structure":"ppl","days_per_week":6,"experience":"advanced","equipment":"gym","session_minutes":60,
 "days":[
  {"name":"Push A","day_of_week":1,"session_type":"strength","duration_minutes":60,"exercises":[{"name":"Bench press","sets":3,"reps":"6–10","rest_seconds":120},{"name":"Overhead press","sets":3,"reps":"8–10","rest_seconds":90},{"name":"Incline dumbbell press","sets":3,"reps":"10–12","rest_seconds":75},{"name":"Lateral raise","sets":3,"reps":"12–15","rest_seconds":60},{"name":"Triceps pressdown","sets":3,"reps":"10–15","rest_seconds":60}]},
  {"name":"Pull A","day_of_week":2,"session_type":"strength","duration_minutes":60,"exercises":[{"name":"Lat pulldown","sets":3,"reps":"8–12","rest_seconds":90},{"name":"Barbell row","sets":3,"reps":"8–10","rest_seconds":90},{"name":"Seated cable row","sets":3,"reps":"10–12","rest_seconds":75},{"name":"Face pull","sets":3,"reps":"12–15","rest_seconds":60},{"name":"Biceps curl","sets":3,"reps":"10–12","rest_seconds":60}]},
  {"name":"Legs A","day_of_week":3,"session_type":"strength","duration_minutes":60,"exercises":[{"name":"Squat","sets":3,"reps":"6–10","rest_seconds":120},{"name":"Romanian deadlift","sets":3,"reps":"8–10","rest_seconds":120},{"name":"Leg press","sets":3,"reps":"10–12","rest_seconds":90},{"name":"Leg curl","sets":3,"reps":"10–15","rest_seconds":60}]},
  {"name":"Push B","day_of_week":5,"session_type":"strength","duration_minutes":60,"exercises":[{"name":"Incline bench press","sets":3,"reps":"8–10","rest_seconds":90},{"name":"Dumbbell shoulder press","sets":3,"reps":"8–12","rest_seconds":75},{"name":"Cable fly","sets":2,"reps":"12–15","rest_seconds":60},{"name":"Lateral raise","sets":3,"reps":"12–15","rest_seconds":60},{"name":"Overhead triceps extension","sets":2,"reps":"10–12","rest_seconds":60}]},
  {"name":"Pull B","day_of_week":6,"session_type":"strength","duration_minutes":60,"exercises":[{"name":"Assisted pull-up","sets":3,"reps":"8–10","rest_seconds":90},{"name":"Chest-supported row","sets":3,"reps":"8–12","rest_seconds":90},{"name":"Single-arm cable row","sets":2,"reps":"10 each side","rest_seconds":60},{"name":"Rear-delt fly","sets":3,"reps":"12–15","rest_seconds":60},{"name":"Hammer curl","sets":3,"reps":"10–12","rest_seconds":60}]},
  {"name":"Legs B","day_of_week":7,"session_type":"strength","duration_minutes":60,"exercises":[{"name":"Deadlift","sets":3,"reps":"5–8","rest_seconds":150},{"name":"Front squat","sets":3,"reps":"8–10","rest_seconds":90},{"name":"Walking lunge","sets":2,"reps":"10 each side","rest_seconds":75},{"name":"Leg extension","sets":2,"reps":"12–15","rest_seconds":60}]}
 ]}', true),
('Strength · Full Body at Home · 3 Days', 'A beginner-friendly full-body plan using bodyweight and dumbbells.', '{
 "style":"strength","structure":"full_body","days_per_week":3,"experience":"beginner","equipment":"dumbbells","session_minutes":35,
 "days":[
  {"name":"Home Strength A","day_of_week":1,"session_type":"strength","duration_minutes":35,"exercises":[{"name":"Chair squat","sets":3,"reps":"10–12","rest_seconds":60},{"name":"Incline push-up","sets":3,"reps":"8–12","rest_seconds":60},{"name":"One-arm dumbbell row","sets":3,"reps":"10 each side","rest_seconds":60},{"name":"Glute bridge","sets":3,"reps":"12–15","rest_seconds":45},{"name":"Bird dog","sets":2,"reps":"10 each side","rest_seconds":45}]},
  {"name":"Home Strength B","day_of_week":3,"session_type":"strength","duration_minutes":35,"exercises":[{"name":"Dumbbell Romanian deadlift","sets":3,"reps":"10–12","rest_seconds":60},{"name":"Dumbbell floor press","sets":3,"reps":"10–12","rest_seconds":60},{"name":"Reverse lunge","sets":2,"reps":"8 each side","rest_seconds":60},{"name":"Dumbbell shoulder press","sets":2,"reps":"10–12","rest_seconds":60},{"name":"Dead bug","sets":2,"reps":"10 each side","rest_seconds":45}]},
  {"name":"Home Strength C","day_of_week":5,"session_type":"strength","duration_minutes":35,"exercises":[{"name":"Step-up","sets":3,"reps":"10 each side","rest_seconds":60},{"name":"Dumbbell row","sets":3,"reps":"10–12","rest_seconds":60},{"name":"Dumbbell squat","sets":3,"reps":"10–12","rest_seconds":60},{"name":"Knee push-up","sets":2,"reps":"8–12","rest_seconds":60},{"name":"Side plank","sets":2,"duration_seconds":20,"rest_seconds":45}]}
 ]}', true),
('HIIT · Low Impact · 3 Days', 'Short low-impact interval sessions with recovery between training days.', '{
 "style":"hiit","structure":"low_impact_intervals","days_per_week":3,"experience":"beginner","equipment":"bodyweight","session_minutes":25,
 "days":[
  {"name":"Low-impact intervals A","day_of_week":1,"session_type":"hiit","duration_minutes":25,"exercises":[{"name":"March in place","sets":4,"duration_seconds":40,"rest_seconds":20},{"name":"Step jacks","sets":4,"duration_seconds":40,"rest_seconds":20},{"name":"Bodyweight squat to chair","sets":3,"duration_seconds":40,"rest_seconds":20},{"name":"Standing knee drive","sets":3,"duration_seconds":40,"rest_seconds":20}]},
  {"name":"Low-impact intervals B","day_of_week":3,"session_type":"hiit","duration_minutes":25,"exercises":[{"name":"Side steps","sets":4,"duration_seconds":40,"rest_seconds":20},{"name":"Wall push-up","sets":3,"duration_seconds":40,"rest_seconds":20},{"name":"Alternating reverse toe tap","sets":3,"duration_seconds":40,"rest_seconds":20},{"name":"Standing cross-body reach","sets":3,"duration_seconds":40,"rest_seconds":20}]},
  {"name":"Low-impact intervals C","day_of_week":5,"session_type":"hiit","duration_minutes":25,"exercises":[{"name":"Brisk march","sets":4,"duration_seconds":40,"rest_seconds":20},{"name":"Supported squat","sets":3,"duration_seconds":40,"rest_seconds":20},{"name":"Standing punches","sets":3,"duration_seconds":40,"rest_seconds":20},{"name":"Calf raise","sets":3,"duration_seconds":40,"rest_seconds":20}]}
 ]}', true),
('HIIT · Strength & Cardio Intervals · 3 Days', 'Moderate interval sessions combining simple strength movements and cardio efforts.', '{
 "style":"hiit","structure":"strength_cardio_intervals","days_per_week":3,"experience":"intermediate","equipment":"home","session_minutes":30,
 "days":[
  {"name":"Intervals A","day_of_week":1,"session_type":"hiit","duration_minutes":30,"exercises":[{"name":"Bodyweight squat","sets":4,"duration_seconds":35,"rest_seconds":25},{"name":"Incline push-up","sets":4,"duration_seconds":35,"rest_seconds":25},{"name":"Fast march","sets":4,"duration_seconds":35,"rest_seconds":25},{"name":"Glute bridge","sets":3,"duration_seconds":35,"rest_seconds":25}]},
  {"name":"Intervals B","day_of_week":3,"session_type":"hiit","duration_minutes":30,"exercises":[{"name":"Reverse lunge","sets":3,"duration_seconds":35,"rest_seconds":25},{"name":"Dumbbell row","sets":3,"duration_seconds":35,"rest_seconds":25},{"name":"Step jacks","sets":4,"duration_seconds":35,"rest_seconds":25},{"name":"Dead bug","sets":3,"duration_seconds":35,"rest_seconds":25}]},
  {"name":"Intervals C","day_of_week":5,"session_type":"hiit","duration_minutes":30,"exercises":[{"name":"Hip hinge","sets":3,"duration_seconds":35,"rest_seconds":25},{"name":"Dumbbell press","sets":3,"duration_seconds":35,"rest_seconds":25},{"name":"Shadow boxing","sets":4,"duration_seconds":35,"rest_seconds":25},{"name":"Bird dog","sets":3,"duration_seconds":35,"rest_seconds":25}]}
 ]}', true),
('Dance Fitness · Cardio Mix · 3 Days', 'Enjoyable dance-cardio sessions with easy and moderate effort options.', '{
 "style":"dance","structure":"dance_cardio","days_per_week":3,"experience":"all","equipment":"any","session_minutes":40,
 "days":[
  {"name":"Dance cardio A","day_of_week":1,"session_type":"dance","duration_minutes":40,"exercises":[{"name":"Warm-up groove","sets":1,"duration_seconds":300},{"name":"Low-impact dance cardio","sets":3,"duration_seconds":480,"rest_seconds":60},{"name":"Moderate dance combo","sets":2,"duration_seconds":360,"rest_seconds":60},{"name":"Cool-down","sets":1,"duration_seconds":300}]},
  {"name":"Dance cardio B","day_of_week":3,"session_type":"dance","duration_minutes":40,"exercises":[{"name":"Warm-up groove","sets":1,"duration_seconds":300},{"name":"Rhythm and footwork","sets":3,"duration_seconds":480,"rest_seconds":60},{"name":"Full-body dance combo","sets":2,"duration_seconds":360,"rest_seconds":60},{"name":"Cool-down","sets":1,"duration_seconds":300}]},
  {"name":"Dance cardio C","day_of_week":5,"session_type":"dance","duration_minutes":40,"exercises":[{"name":"Warm-up groove","sets":1,"duration_seconds":300},{"name":"Dance intervals","sets":4,"duration_seconds":360,"rest_seconds":60},{"name":"Freestyle cardio","sets":2,"duration_seconds":360,"rest_seconds":60},{"name":"Cool-down","sets":1,"duration_seconds":300}]}
 ]}', true),
('Cardio · Walking Base · 5 Days', 'A progressive, mostly easy-paced walking routine with varied session lengths.', '{
 "style":"cardio","structure":"walking","days_per_week":5,"experience":"all","equipment":"any","session_minutes":35,
 "days":[
  {"name":"Easy walk","day_of_week":1,"session_type":"cardio","duration_minutes":30,"exercises":[{"name":"Comfortable brisk walk","sets":1,"duration_seconds":1800}]},
  {"name":"Steady walk","day_of_week":2,"session_type":"cardio","duration_minutes":35,"exercises":[{"name":"Brisk walk","sets":1,"duration_seconds":2100}]},
  {"name":"Recovery walk","day_of_week":3,"session_type":"cardio","duration_minutes":25,"exercises":[{"name":"Easy conversational walk","sets":1,"duration_seconds":1500}]},
  {"name":"Long walk","day_of_week":5,"session_type":"cardio","duration_minutes":45,"exercises":[{"name":"Steady comfortable walk","sets":1,"duration_seconds":2700}]},
  {"name":"Easy walk","day_of_week":6,"session_type":"cardio","duration_minutes":30,"exercises":[{"name":"Comfortable brisk walk","sets":1,"duration_seconds":1800}]}
 ]}', true),
('Cardio · Run / Walk Foundation · 3 Days', 'A gentle run-walk progression with rest or easy walking between sessions.', '{
 "style":"cardio","structure":"run_walk","days_per_week":3,"experience":"beginner","equipment":"any","session_minutes":30,
 "days":[
  {"name":"Run-walk A","day_of_week":1,"session_type":"cardio","duration_minutes":30,"exercises":[{"name":"Warm-up walk","sets":1,"duration_seconds":300},{"name":"Easy jog","sets":6,"duration_seconds":60,"rest_seconds":90,"notes":"Walk during each recovery interval."},{"name":"Cool-down walk","sets":1,"duration_seconds":300}]},
  {"name":"Run-walk B","day_of_week":3,"session_type":"cardio","duration_minutes":30,"exercises":[{"name":"Warm-up walk","sets":1,"duration_seconds":300},{"name":"Easy jog","sets":7,"duration_seconds":60,"rest_seconds":90,"notes":"Keep the effort conversational."},{"name":"Cool-down walk","sets":1,"duration_seconds":300}]},
  {"name":"Run-walk C","day_of_week":5,"session_type":"cardio","duration_minutes":30,"exercises":[{"name":"Warm-up walk","sets":1,"duration_seconds":300},{"name":"Easy jog","sets":6,"duration_seconds":75,"rest_seconds":90},{"name":"Cool-down walk","sets":1,"duration_seconds":300}]}
 ]}', true),
('Yoga & Mobility · Daily Reset · 4 Days', 'Gentle mobility and yoga-inspired sessions focused on range of motion and recovery.', '{
 "style":"mobility","structure":"mobility_flow","days_per_week":4,"experience":"all","equipment":"bodyweight","session_minutes":25,
 "days":[
  {"name":"Hips and spine","day_of_week":1,"session_type":"mobility","duration_minutes":25,"exercises":[{"name":"Cat-cow","sets":2,"reps":"8"},{"name":"World''s greatest stretch","sets":2,"reps":"5 each side"},{"name":"90/90 hip switches","sets":2,"reps":"8"},{"name":"Child''s pose breathing","sets":1,"duration_seconds":120}]},
  {"name":"Shoulders and thoracic spine","day_of_week":2,"session_type":"mobility","duration_minutes":25,"exercises":[{"name":"Thread the needle","sets":2,"reps":"8 each side"},{"name":"Wall slides","sets":2,"reps":"10"},{"name":"Open book rotation","sets":2,"reps":"8 each side"},{"name":"Easy nasal breathing","sets":1,"duration_seconds":180}]},
  {"name":"Full-body flow","day_of_week":4,"session_type":"yoga","duration_minutes":25,"exercises":[{"name":"Mountain to forward fold","sets":2,"reps":"6"},{"name":"Low lunge","sets":2,"duration_seconds":30},{"name":"Downward dog","sets":2,"duration_seconds":30},{"name":"Supine twist","sets":2,"duration_seconds":30}]},
  {"name":"Recovery reset","day_of_week":6,"session_type":"mobility","duration_minutes":20,"exercises":[{"name":"Gentle spinal rotation","sets":2,"reps":"8"},{"name":"Hip flexor stretch","sets":2,"duration_seconds":30},{"name":"Hamstring stretch","sets":2,"duration_seconds":30},{"name":"Relaxed breathing","sets":1,"duration_seconds":180}]}
 ]}', true),
('Mixed Training · Strength & Cardio · 4 Days', 'A balanced weekly mix of strength, aerobic conditioning and recovery.', '{
 "style":"mixed","structure":"strength_cardio","days_per_week":4,"experience":"intermediate","equipment":"gym","session_minutes":45,
 "days":[
  {"name":"Strength A","day_of_week":1,"session_type":"strength","duration_minutes":45,"exercises":[{"name":"Goblet squat","sets":3,"reps":"10"},{"name":"Dumbbell bench press","sets":3,"reps":"10"},{"name":"Cable row","sets":3,"reps":"12"},{"name":"Plank","sets":3,"duration_seconds":30}]},
  {"name":"Cardio intervals","day_of_week":2,"session_type":"cardio","duration_minutes":35,"exercises":[{"name":"Warm-up cycle","sets":1,"duration_seconds":300},{"name":"Moderate cycling","sets":5,"duration_seconds":180,"rest_seconds":90},{"name":"Cool-down cycle","sets":1,"duration_seconds":300}]},
  {"name":"Strength B","day_of_week":4,"session_type":"strength","duration_minutes":45,"exercises":[{"name":"Romanian deadlift","sets":3,"reps":"10"},{"name":"Lat pulldown","sets":3,"reps":"10"},{"name":"Split squat","sets":2,"reps":"8 each side"},{"name":"Dead bug","sets":3,"reps":"10 each side"}]},
  {"name":"Easy aerobic","day_of_week":6,"session_type":"cardio","duration_minutes":40,"exercises":[{"name":"Brisk walk, cycle or swim","sets":1,"duration_seconds":2400,"notes":"Keep a conversational pace."}]}
 ]}', true)
ON CONFLICT DO NOTHING;
